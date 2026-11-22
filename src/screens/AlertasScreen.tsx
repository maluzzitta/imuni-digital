import { ArrowLeft, Bell } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/colors';

// Cada item é um lembrete referente a uma vacina agendada.
export type Notificacao = {
    id: string;
    titulo: string;
    pessoa: string;
    vacina: string;
    criadaEm: Date;
    dataVacina: Date;
    local?: string;
};

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
    onAbrirDependentes: () => void;
    notificacoes?: Notificacao[];
};

// Cria uma data relativa para os exemplos do histórico.
function dataRelativa(dias: number, hora = 10) {
    const data = new Date();
    data.setDate(data.getDate() + dias);
    data.setHours(hora, 30, 0, 0);
    return data;
}

// Monta um lembrete de exemplo e agenda a vacina depois de sua criação.
function criarLembreteExemplo(
    id: string,
    titulo: string,
    pessoa: string,
    vacina: string,
    criadoHaDias: number,
    vacinaDiasDepoisDoAviso: number,
    local?: string,
): Notificacao {
    const criadaEm = dataRelativa(-criadoHaDias, criadoHaDias === 0 ? 10 : 9);
    const dataVacina = new Date(criadaEm);
    dataVacina.setDate(dataVacina.getDate() + vacinaDiasDepoisDoAviso);
    dataVacina.setHours(14, 0, 0, 0);

    return { id, titulo, pessoa, vacina, criadaEm, dataVacina, local };
}

// Decide em qual seção do histórico a notificação será exibida.
function grupoDaNotificacao(data: Date) {
    const hoje = new Date();

    const dataDoAviso = new Date(
        data.getFullYear(),
        data.getMonth(),
        data.getDate(),
    );

    const hojeSemHorario = new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate(),
    );

    const diasAtras = Math.floor(
        (
            Date.UTC(
                hojeSemHorario.getFullYear(),
                hojeSemHorario.getMonth(),
                hojeSemHorario.getDate(),
            )
            - Date.UTC(
                dataDoAviso.getFullYear(),
                dataDoAviso.getMonth(),
                dataDoAviso.getDate(),
            )
        ) / 86400000,
    );

    if (diasAtras <= 0) return 'Hoje';
    if (diasAtras === 1) return 'Ontem';

    // A semana começa na segunda-feira.
    const inicioDestaSemana = new Date(hojeSemHorario);
    const diasDesdeSegunda = (hojeSemHorario.getDay() + 6) % 7;

    inicioDestaSemana.setDate(
        inicioDestaSemana.getDate() - diasDesdeSegunda,
    );

    if (dataDoAviso >= inicioDestaSemana) return 'Esta semana';

    const inicioDaSemanaPassada = new Date(inicioDestaSemana);
    inicioDaSemanaPassada.setDate(
        inicioDaSemanaPassada.getDate() - 7,
    );

    if (dataDoAviso >= inicioDaSemanaPassada) {
        return 'Semana passada';
    }

    const inicioDesteMes = new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        1,
    );

    if (dataDoAviso >= inicioDesteMes) return 'Este mês';

    const inicioDoMesPassado = new Date(
        hoje.getFullYear(),
        hoje.getMonth() - 1,
        1,
    );

    if (dataDoAviso >= inicioDoMesPassado) return 'Mês passado';

    // Datas anteriores ao mês passado aparecem como "Outubro de 2026" etc.
    const mesEAno = data.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
    });

    return mesEAno.charAt(0).toUpperCase() + mesEAno.slice(1);
}

// Mostra quando o lembrete entrou no histórico.
function formatarHorario(data: Date) {
    const hoje = new Date();

    const mesmoDia =
        data.getDate() === hoje.getDate()
        && data.getMonth() === hoje.getMonth()
        && data.getFullYear() === hoje.getFullYear();

    if (mesmoDia) {
        return `Hoje, ${data.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
        })}`;
    }

    const diasAtras = Math.floor(
        (
            Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
            - Date.UTC(data.getFullYear(), data.getMonth(), data.getDate())
        ) / 86400000,
    );

    if (diasAtras === 1) return 'Ontem';
    if (diasAtras > 1 && diasAtras < 7) return `Há ${diasAtras} dias`;

    return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
    });
}

// Escreve o lembrete conforme quantos dias faltam para a vacina.
function textoDoLembrete(item: Notificacao) {
    const hoje = new Date();
    const diasAteVacina = Math.round(
        (
            Date.UTC(
                item.dataVacina.getFullYear(),
                item.dataVacina.getMonth(),
                item.dataVacina.getDate(),
            )
            - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
        ) / 86400000,
    );

    const dataFormatada = item.dataVacina.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
    });
    const sujeito = item.pessoa === 'Você'
        ? 'você terá'
        : `${item.pessoa} terá`;

    if (diasAteVacina < 0) {
        return `Lembrete: a vacina ${item.vacina} estava prevista para ${dataFormatada}.`;
    }

    if (diasAteVacina === 0) {
        return `Hoje ${sujeito} a vacina ${item.vacina}.`;
    }

    if (diasAteVacina === 1) {
        return `Amanhã ${sujeito} a vacina ${item.vacina}.`;
    }

    if (diasAteVacina === 7) {
        return `Daqui a uma semana, dia ${dataFormatada}, ${sujeito} a vacina ${item.vacina}.`;
    }

    return `Daqui a ${diasAteVacina} dias, dia ${dataFormatada}, ${sujeito} a vacina ${item.vacina}.`;
}

// BANCO (Carol): substituir estes exemplos pelo histórico de lembretes do usuário.
const notificacoesExemplo: Notificacao[] = [
    criarLembreteExemplo('bcg-hoje', 'Dose Única: BCG', 'Você', 'BCG', 0, 1, 'Disponível na UBS Estrada das Lágrimas'),
    criarLembreteExemplo('hepatite-ontem', 'Hepatite B: 1ª Dose', 'Você', 'Hepatite B', 1, 8),
    criarLembreteExemplo('hpv-semana', 'Próxima dose: HPV', 'Ana', 'HPV', 4, 12),
    criarLembreteExemplo('dt-semana-passada', 'Reforço: dT', 'José', 'dT', 10, 20),
    criarLembreteExemplo('gripe-mes-passado', 'Vacina da Influenza', 'Você', 'Influenza', 40, 50),
    criarLembreteExemplo('febre-amarela-antigo', 'Vacina: Febre Amarela', 'Ana', 'Febre Amarela', 75, 90),
];

// Apresenta apenas lembretes de vacina, sem comprovantes ou confirmações.
function CartaoNotificacao({ item }: { item: Notificacao }) {
    return (
        <View style={styles.notificationCard}>
            <View style={styles.notificationIcon}>
                <Bell size={21} color="#48B78C" />
            </View>

            <View style={styles.notificationContent}>
                <View style={styles.titleLine}>
                    <Text style={styles.notificationTitle}>
                        {item.titulo}
                    </Text>

                    <Text style={styles.time}>
                        {formatarHorario(item.criadaEm)}
                    </Text>
                </View>

                <Text style={styles.message}>
                    {textoDoLembrete(item)}
                </Text>

                {item.local && (
                    <View style={styles.locationTag}>
                        <Text style={styles.locationText}>
                            {item.local}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

export default function AlertasScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirCalendario,
    onAbrirVacinas,
    onAbrirDependentes,
    notificacoes = notificacoesExemplo,
}: Props) {
    // Ordena do aviso mais recente para o mais antigo e monta as seções.
    const grupos = [...notificacoes]
        .sort(
            (a, b) => b.criadaEm.getTime() - a.criadaEm.getTime(),
        )
        .reduce<Record<string, Notificacao[]>>((resultado, item) => {
            const nomeDoGrupo = grupoDaNotificacao(item.criadaEm);

            if (!resultado[nomeDoGrupo]) {
                resultado[nomeDoGrupo] = [];
            }

            resultado[nomeDoGrupo].push(item);
            return resultado;
        }, {});

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={styles.container}
                edges={['top', 'left', 'right']}
            >
                <View pointerEvents="none" style={styles.background} />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Pressable
                            onPress={onInicio}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar para o início"
                            style={styles.headerCircle}
                        >
                            <ArrowLeft size={20} color={colors.ink} />
                        </Pressable>

                        <Text style={styles.pageTitle}>
                            Alertas & Lembretes
                        </Text>

                        {/* Mantém o título centralizado sem ícone de perfil no topo. */}
                        <View style={styles.headerSpacer} />
                    </View>

                    {notificacoes.length === 0 ? (
                        <View style={styles.emptyCard}>
                            <Bell size={24} color={colors.muted} />

                            <Text style={styles.emptyTitle}>
                                Nenhuma notificação ainda
                            </Text>

                            <Text style={styles.emptyMessage}>
                                Seus avisos sobre vacinas aparecerão aqui.
                            </Text>
                        </View>
                    ) : (
                        Object.entries(grupos).map(([nomeDoGrupo, itens]) => (
                            <View key={nomeDoGrupo} style={styles.group}>
                                <Text style={styles.groupTitle}>
                                    {nomeDoGrupo}
                                </Text>

                                {itens.map(item => (
                                    <CartaoNotificacao
                                        key={item.id}
                                        item={item}
                                    />
                                ))}
                            </View>
                        ))
                    )}

                    <Text style={styles.exampleNote}>
                        Histórico de notificações.
                    </Text>
                </ScrollView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F3F8F6',
    },

    background: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: '#F3F8F6',
        backgroundImage: [
            'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
            'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
        ].join(', '),
    },

    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 24,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        paddingBottom: 24,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.back,
        alignItems: 'center',
        justifyContent: 'center',
    },

    pageTitle: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    headerSpacer: {
        width: 44,
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 14,
    },

    notificationCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 14,
        marginBottom: 12,
        borderRadius: 16,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: '#DFE7E4',
    },

    notificationIcon: {
        width: 40,
        height: 40,
        borderRadius: 13,
        backgroundColor: '#E6F5F0',
        alignItems: 'center',
        justifyContent: 'center',
    },

    notificationContent: {
        flex: 1,
        gap: 6,
    },

    titleLine: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 8,
    },

    notificationTitle: {
        flex: 1,
        color: colors.ink,
        fontSize: 14,
        lineHeight: 19,
        fontWeight: '700',
    },

    time: {
        color: colors.muted,
        fontSize: 11,
        lineHeight: 18,
    },

    message: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 17,
    },

    locationTag: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 7,
        backgroundColor: '#E6F5F0',
    },

    locationText: {
        color: colors.text,
        fontSize: 11,
        fontWeight: '600',
    },

    emptyCard: {
        alignItems: 'center',
        padding: 24,
        gap: 10,
        borderRadius: 14,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: '#DFE7E4',
    },

    emptyTitle: {
        color: colors.ink,
        fontSize: 15,
        fontWeight: '700',
    },

    emptyMessage: {
        color: colors.muted,
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },

    group: {
        marginBottom: 8,
    },

    groupTitle: {
        color: colors.muted,
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 10,
    },

    exampleNote: {
        color: colors.muted,
        fontSize: 11,
        lineHeight: 16,
        textAlign: 'center',
        marginTop: 8,
        marginBottom: 12,
    },
});
