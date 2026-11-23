import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import { carregarPreferenciasLembretes } from './preferenciasService';

const ANDROID_CHANNEL_ID = 'lembretes-vacinas-v2';

// Configura exibição da notificação mesmo se o app estiver aberto
Notifications.setNotificationHandler({
    handleNotification: async () =>
        ({
            shouldShowAlert: true,
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }) as any,
});

export type StatusPermissaoNotificacao =
    | 'granted'
    | 'denied'
    | 'undetermined'
    | 'indisponivel';

export type LembreteVacina = {
    id: string;
    pacienteId: string;
    pessoa: string;
    corPessoa: string;
    vacina: string;
    dose: string;
    dataHora: Date;
    notificationId?: string | null;
    calendarEventId?: string | null;
    salvoNoGoogleAgenda: boolean;
};

// Isolado em try/catch próprio: se o módulo nativo falhar no Android/Expo Go,
// o agendamento continua funcionando pelo canal padrão do sistema.
async function garantirCanalAndroid(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;

    try {
        const importancia =
            Notifications.AndroidImportance?.MAX ??
            Notifications.AndroidImportance?.HIGH ??
            4;

        await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
            name: 'Lembretes de Vacinas',
            importance: importancia,
        });
        return true;
    } catch (erro) {
        console.warn(
            'Não foi possível criar canal personalizado; usando canal padrão do Android:',
            erro,
        );
        return false;
    }
}

export async function obterStatusPermissaoNotificacao(): Promise<StatusPermissaoNotificacao> {
    if (Platform.OS === 'web') return 'indisponivel';
    try {
        const { status } = await Notifications.getPermissionsAsync();
        if (status === 'granted' || status === 'denied' || status === 'undetermined') {
            return status;
        }
        return 'undetermined';
    } catch {
        return 'indisponivel';
    }
}

export async function solicitarPermissaoNotificacao(): Promise<StatusPermissaoNotificacao> {
    if (Platform.OS === 'web') return 'indisponivel';
    try {
        await garantirCanalAndroid();
        const { status } = await Notifications.requestPermissionsAsync();
        if (status === 'granted' || status === 'denied' || status === 'undetermined') {
            return status;
        }
        return 'undetermined';
    } catch {
        return 'indisponivel';
    }
}

export async function contarNotificacoesAgendadas(): Promise<number> {
    if (Platform.OS === 'web') return 0;
    try {
        const agendadas = await Notifications.getAllScheduledNotificationsAsync();
        return agendadas.length;
    } catch {
        return 0;
    }
}

function formatarDataGoogleCalendar(data: Date): string {
    return data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

async function abrirEventoNoGoogleAgenda(
    titulo: string,
    notas: string,
    dataInicio: Date,
): Promise<boolean> {
    try {
        const dataFim = new Date(dataInicio.getTime() + 30 * 60 * 1000);
        const inicio = formatarDataGoogleCalendar(dataInicio);
        const fim = formatarDataGoogleCalendar(dataFim);

        const url =
            `https://calendar.google.com/calendar/render?action=TEMPLATE` +
            `&text=${encodeURIComponent(titulo)}` +
            `&details=${encodeURIComponent(notas)}` +
            `&dates=${inicio}/${fim}`;

        await Linking.openURL(url);
        return true;
    } catch (erro) {
        console.error('Erro ao abrir Google Agenda:', erro);
        return false;
    }
}

async function agendarNotificacaoLocal(
    titulo: string,
    corpo: string,
    dataHora: Date,
): Promise<{ id: string | null; erro: string | null }> {
    if (Platform.OS === 'web') {
        return { id: null, erro: 'Notificações locais não funcionam na versão web.' };
    }

    try {
        const { status: statusAtual } = await Notifications.getPermissionsAsync();
        let statusFinal = statusAtual;

        if (statusAtual !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            statusFinal = status;
        }

        if (statusFinal !== 'granted') {
            return {
                id: null,
                erro: 'Permissão de notificações negada no aparelho. Ative nas configurações do celular.',
            };
        }

        const canalCriado = await garantirCanalAndroid();
        const segundos = Math.max(5, Math.ceil((dataHora.getTime() - Date.now()) / 1000));

        const typeTimeInterval =
            Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL ?? 'timeInterval';
        const typeDate =
            Notifications.SchedulableTriggerInputTypes?.DATE ?? 'date';

        const tentativasTrigger: any[] = [];

        if (segundos <= 86400) {
            if (canalCriado) {
                tentativasTrigger.push({
                    type: typeTimeInterval,
                    seconds: segundos,
                    repeats: false,
                    channelId: ANDROID_CHANNEL_ID,
                });
            }
            tentativasTrigger.push({
                type: typeTimeInterval,
                seconds: segundos,
                repeats: false,
            });
            tentativasTrigger.push({
                type: typeDate,
                date: dataHora,
            });
            tentativasTrigger.push({
                seconds: segundos,
            });
        } else {
            if (canalCriado) {
                tentativasTrigger.push({
                    type: typeDate,
                    date: dataHora,
                    channelId: ANDROID_CHANNEL_ID,
                });
            }
            tentativasTrigger.push({
                type: typeDate,
                date: dataHora,
            });
            tentativasTrigger.push({
                type: typeTimeInterval,
                seconds: segundos,
                repeats: false,
            });
        }

        let ultimoErro: unknown = null;

        for (const trigger of tentativasTrigger) {
            try {
                const id = await Notifications.scheduleNotificationAsync({
                    content: {
                        title: titulo,
                        body: corpo,
                        sound: true,
                    },
                    trigger,
                });
                return { id, erro: null };
            } catch (erro) {
                ultimoErro = erro;
            }
        }

        const mensagem =
            ultimoErro instanceof Error
                ? ultimoErro.message
                : 'Não foi possível agendar a notificação neste aparelho.';
        console.warn('Falha ao agendar notificação local:', ultimoErro);
        return { id: null, erro: mensagem };
    } catch (erro) {
        const mensagem =
            erro instanceof Error ? erro.message : 'Erro inesperado ao agendar notificação.';
        console.warn('Erro ao agendar notificação local:', erro);
        return { id: null, erro: mensagem };
    }
}

export async function enviarNotificacaoTeste(): Promise<{
    sucesso: boolean;
    mensagem: string;
}> {
    const dataTeste = new Date(Date.now() + 5000);
    const resultado = await agendarNotificacaoLocal(
        'Teste de notificação — ImuniDigital',
        'Tudo certo! Seus lembretes de vacinas estão funcionando neste aparelho.',
        dataTeste,
    );

    if (resultado.id) {
        return {
            sucesso: true,
            mensagem:
                'Notificação de teste agendada para daqui a 5 segundos. Mantenha o modo Não Perturbe desligado para ver o aviso.',
        };
    }

    return {
        sucesso: false,
        mensagem:
            resultado.erro ||
            'Não foi possível agendar a notificação de teste. Verifique as permissões do app no Android.',
    };
}

export async function criarLembreteVacina(params: {
    userId: string;
    pacienteId: string;
    pessoa: string;
    corPessoa: string;
    vacina: string;
    dose: string;
    dataHora: Date;
    salvarNoGoogleAgenda: boolean;
}): Promise<{
    lembrete: LembreteVacina;
    notificacaoAgendada: boolean;
    notificacoesDesativadas: boolean;
    erroNotificacao: string | null;
    googleAgendaSalvo: boolean;
}> {
    const titulo = `Vacina: ${params.vacina}`;
    const corpo = `${params.pessoa} — ${params.dose || 'Dose recomendada'}. Confira a carteirinha no ImuniDigital.`;

    const preferencias = await carregarPreferenciasLembretes();
    let notificationId: string | null = null;
    let erroNotificacao: string | null = null;

    if (preferencias.notificacoesAtivas) {
        const resNotif = await agendarNotificacaoLocal(titulo, corpo, params.dataHora);
        notificationId = resNotif.id;
        erroNotificacao = resNotif.erro;
    }

    let googleAgendaSalvo = false;
    if (params.salvarNoGoogleAgenda) {
        googleAgendaSalvo = await abrirEventoNoGoogleAgenda(titulo, corpo, params.dataHora);
    }

    const docRef = await addDoc(collection(db, 'usuarios', params.userId, 'lembretes'), {
        pacienteId: params.pacienteId,
        pessoa: params.pessoa,
        corPessoa: params.corPessoa,
        vacina: params.vacina,
        dose: params.dose,
        dataHora: params.dataHora,
        notificationId: notificationId || null,
        calendarEventId: null,
        salvoNoGoogleAgenda: googleAgendaSalvo,
        criadoEm: new Date(),
    });

    return {
        lembrete: {
            id: docRef.id,
            pacienteId: params.pacienteId,
            pessoa: params.pessoa,
            corPessoa: params.corPessoa,
            vacina: params.vacina,
            dose: params.dose,
            dataHora: params.dataHora,
            notificationId,
            calendarEventId: null,
            salvoNoGoogleAgenda: googleAgendaSalvo,
        },
        notificacaoAgendada: Boolean(notificationId),
        notificacoesDesativadas: !preferencias.notificacoesAtivas,
        erroNotificacao,
        googleAgendaSalvo,
    };
}

export async function listarLembretesUsuario(userId: string): Promise<LembreteVacina[]> {
    const q = query(
        collection(db, 'usuarios', userId, 'lembretes'),
        orderBy('dataHora', 'asc'),
    );
    const snap = await getDocs(q);

    return snap.docs.map(docSnap => {
        const d = docSnap.data();
        const dataHora =
            d.dataHora && typeof d.dataHora.toDate === 'function'
                ? d.dataHora.toDate()
                : new Date(d.dataHora);

        return {
            id: docSnap.id,
            pacienteId: d.pacienteId || userId,
            pessoa: d.pessoa || 'Você',
            corPessoa: d.corPessoa || '#1E5F46',
            vacina: d.vacina || 'Vacina',
            dose: d.dose || '',
            dataHora: isNaN(dataHora.getTime()) ? new Date() : dataHora,
            notificationId: d.notificationId || null,
            calendarEventId: d.calendarEventId || null,
            salvoNoGoogleAgenda: Boolean(d.salvoNoGoogleAgenda),
        };
    });
}

export async function removerLembreteVacina(userId: string, lembrete: LembreteVacina) {
    if (lembrete.notificationId) {
        try {
            await Notifications.cancelScheduledNotificationAsync(lembrete.notificationId);
        } catch (erro) {
            console.warn('Não foi possível cancelar a notificação:', erro);
        }
    }

    await deleteDoc(doc(db, 'usuarios', userId, 'lembretes', lembrete.id));
}