import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
    Bell,
    BookOpen,
    CalendarPlus,
    Check,
    ChevronLeft,
    ChevronRight,
    Menu,
    Trash2,
    UserRound,
} from 'lucide-react-native';

import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';
import {
    calcularProximasVacinas,
    type SugestaoVacina,
    type VacinaHistorico,
} from '../services/motorVacinas';
import {
    criarLembreteVacina,
    removerLembreteVacina,
    type LembreteVacina,
} from '../services/lembretesService';
import { abrirNoGoogleAgenda } from '../services/googleAgendaService';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import CalendarioSusScreen from './CalendarioSusScreen';

export type AbaCalendario = 'calendario' | 'recomendadas' | 'lembretes';

type Props = {
    abaInicial?: AbaCalendario;
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
};

type EventoCalendario = {
    id: string;
    pessoa: string;
    vacina: string;
    detalhe?: string;
    data: Date;
    cor: string;
    status: 'prevista' | 'tomada';
    origem: 'lembretes' | 'vacinas';
};

type VacinaPerfilDoc = VacinaHistorico & {
    id: string;
    dataObj: Date | null;
};

type RecomendacaoExibicao = SugestaoVacina & {
    idUnico: string;
    pacienteId: string;
    pessoa: string;
    corPessoa: string;
    dataAlvo: Date | null;
};

type DadosPerfilCalendario = {
    alvoId: string;
    nome: string;
    dataNascimento: string;
    sexo: string;
    gestante: boolean;
    cor: string;
};

const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const diasSemana = [
    { sigla: 'D', nome: 'Domingo' },
    { sigla: 'S', nome: 'Segunda-feira' },
    { sigla: 'T', nome: 'Terça-feira' },
    { sigla: 'Q', nome: 'Quarta-feira' },
    { sigla: 'Q', nome: 'Quinta-feira' },
    { sigla: 'S', nome: 'Sexta-feira' },
    { sigla: 'S', nome: 'Sábado' },
];

function gerarSemanasDoMes(ano: number, mes: number): Date[][] {
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const quantidadeDias = new Date(ano, mes + 1, 0).getDate();
    const totalSemanas = Math.ceil((primeiroDiaSemana + quantidadeDias) / 7);

    const semanas: Date[][] = [];
    for (let semana = 0; semana < totalSemanas; semana++) {
        const linha: Date[] = [];
        for (let diaSemana = 0; diaSemana < 7; diaSemana++) {
            const indice = semana * 7 + diaSemana;
            const diaDoMes = indice - primeiroDiaSemana + 1;
            linha.push(new Date(ano, mes, diaDoMes));
        }
        semanas.push(linha);
    }

    return semanas;
}

function chaveData(data: Date): string {
    return `${data.getFullYear()}-${data.getMonth()}-${data.getDate()}`;
}

function mesmoDia(primeira: Date, segunda: Date) {
    return (
        primeira.getFullYear() === segunda.getFullYear() &&
        primeira.getMonth() === segunda.getMonth() &&
        primeira.getDate() === segunda.getDate()
    );
}

function diferencaEmDias(data: Date, referencia: Date) {
    const destino = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
    const origem = Date.UTC(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    return Math.round((destino - origem) / 86400000);
}

function formatarData(data: Date) {
    return data.toLocaleDateString('pt-BR');
}

function formatarHora(data: Date) {
    const h = String(data.getHours()).padStart(2, '0');
    const m = String(data.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
}

function converterParaDate(valor: any): Date | null {
    if (!valor) return null;
    if (typeof valor.toDate === 'function') return valor.toDate();
    if (valor instanceof Date) return valor;
    if (typeof valor === 'string' && valor.includes('/')) {
        const [dia, mes, ano] = valor.split('/').map(Number);
        if (dia && mes && ano) {
            const dt = new Date(ano, mes - 1, dia);
            if (dt.getFullYear() === ano && dt.getMonth() === mes - 1 && dt.getDate() === dia) {
                return dt;
            }
        }
        return null;
    }
    const data = new Date(valor);
    return isNaN(data.getTime()) ? null : data;
}

function formatarDataParaMotor(valor: any): string {
    const data = converterParaDate(valor);
    if (!data) return '';
    const d = String(data.getDate()).padStart(2, '0');
    const m = String(data.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${data.getFullYear()}`;
}

function parseDataHoraBR(dataStr: string, horaStr: string): Date | null {
    const partesData = dataStr.split('/');
    const partesHora = horaStr.split(':');
    if (partesData.length !== 3 || partesHora.length !== 2) return null;

    const [dia, mes, ano] = partesData.map(Number);
    const [hora, minuto] = partesHora.map(Number);

    if (
        !dia ||
        !mes ||
        !ano ||
        ano < 2024 ||
        mes < 1 ||
        mes > 12 ||
        dia < 1 ||
        dia > 31 ||
        isNaN(hora) ||
        isNaN(minuto) ||
        hora < 0 ||
        hora > 23 ||
        minuto < 0 ||
        minuto > 59
    ) {
        return null;
    }

    const dt = new Date(ano, mes - 1, dia, hora, minuto, 0, 0);
    if (dt.getFullYear() !== ano || dt.getMonth() !== mes - 1 || dt.getDate() !== dia) {
        return null;
    }
    return dt;
}

export default function CalendarScreen({
    abaInicial = 'calendario',
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirVacinas,
    onAbrirHistorico,
}: Props) {
    const { perfilAtivo } = usePerfilAtivo();
    const {
        palette,
        fs,
        reduzirAnimacoes,
        modalAnimationType,
        abrirAcessibilidade,
        preferenciasLembretes,
    } = useAcessibilidade();

    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const jaRolouParaSecaoInicial = useRef(false);

    const [hoje] = useState(() => {
        const agora = new Date();
        return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    });

    const [userId, setUserId] = useState<string | null>(auth.currentUser?.uid || null);
    const [mostrarCalendarioSus, setMostrarCalendarioSus] = useState(false);
    const [abaAtiva, setAbaAtiva] = useState<AbaCalendario>(abaInicial);
    const [posicaoAbasY, setPosicaoAbasY] = useState<number | null>(null);

    const [mesVisivel, setMesVisivel] = useState(() => new Date(hoje.getFullYear(), hoje.getMonth(), 1));
    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [anosAbertos, setAnosAbertos] = useState(false);
    const [inicioAnos, setInicioAnos] = useState(hoje.getFullYear() - 5);

    const [perfilDados, setPerfilDados] = useState<DadosPerfilCalendario | null>(null);
    const [vacinasPerfil, setVacinasPerfil] = useState<VacinaPerfilDoc[]>([]);
    const [lembretes, setLembretes] = useState<LembreteVacina[]>([]);

    const [carregandoPerfil, setCarregandoPerfil] = useState(true);
    const [carregandoVacinas, setCarregandoVacinas] = useState(true);
    const [carregandoLembretes, setCarregandoLembretes] = useState(true);

    // Modal de criação de lembrete
    const [modalLembreteAberto, setModalLembreteAberto] = useState(false);
    const [lembreteAlvo, setLembreteAlvo] = useState<{
        pacienteId: string;
        pessoa: string;
        corPessoa: string;
        vacina: string;
        dose: string;
        dataSugerida: Date | null;
    } | null>(null);
    const [vacinaManual, setVacinaManual] = useState('');
    const [dataLembreteTexto, setDataLembreteTexto] = useState('');
    const [horaLembreteTexto, setHoraLembreteTexto] = useState<string>(
        preferenciasLembretes.horarioPadrao,
    );
    const [adicionarGoogleAgenda, setAdicionarGoogleAgenda] = useState(false);
    const [salvandoLembrete, setSalvandoLembrete] = useState(false);

    const ehDependente = perfilAtivo?.tipo === 'dependente';
    const alvoAtualId = ehDependente ? perfilAtivo?.id || null : userId;
    const corPerfilAtivo =
        ehDependente && perfilAtivo?.cor ? perfilAtivo.cor : palette.primarySolid;

    const corPrevista = palette.isDark ? '#F87171' : '#BD2200';
    const corTomada = palette.isDark ? '#34D399' : '#1E5F46';
    const textoEmPrimary = palette.isHighContrast
        ? palette.isDark
            ? '#000000'
            : '#FFFFFF'
        : palette.isDark
          ? '#0B1412'
          : palette.ink;

    const legendaCalendario = useMemo(
        () => [
            { nome: 'Prevista', cor: corPrevista },
            { nome: 'Tomada', cor: corTomada },
        ],
        [corPrevista, corTomada],
    );

    // Sincroniza a aba inicial quando a tela é aberta diretamente em "lembretes"
    useEffect(() => {
        setAbaAtiva(abaInicial);
        setMostrarCalendarioSus(false);
        jaRolouParaSecaoInicial.current = false;
    }, [abaInicial]);

    // 1. Mantém o UID sincronizado com o Firebase Auth
    useEffect(() => {
        const unsubAuth = onAuthStateChanged(auth, user => {
            setUserId(user?.uid || null);
        });
        return () => unsubAuth();
    }, []);

    // 2. Escuta em tempo real exclusivamente o perfil ativo (titular ou dependente)
    useEffect(() => {
        setDiaSelecionado(null);

        if (!userId || !alvoAtualId) {
            setPerfilDados(null);
            setCarregandoPerfil(false);
            return;
        }

        setCarregandoPerfil(true);
        const ref = ehDependente
            ? doc(db, 'dependentes', alvoAtualId)
            : doc(db, 'usuarios', userId);

        const unsubPerfil = onSnapshot(
            ref,
            snap => {
                if (snap.exists()) {
                    const d = snap.data();
                    if (ehDependente && d.responsavelUID && d.responsavelUID !== userId) {
                        setPerfilDados(null);
                        setCarregandoPerfil(false);
                        return;
                    }

                    const primeiroNome = d.nome
                        ? String(d.nome).trim().split(' ')[0]
                        : ehDependente
                          ? 'Dependente'
                          : 'Você';

                    setPerfilDados({
                        alvoId: alvoAtualId,
                        nome: primeiroNome,
                        dataNascimento: formatarDataParaMotor(d.dataNascimento || d.nascimento),
                        sexo: d.sexo || '',
                        gestante: Boolean(d.gestante),
                        cor: ehDependente ? d.cor || corPerfilAtivo : palette.primarySolid,
                    });
                } else {
                    setPerfilDados(null);
                }
                setCarregandoPerfil(false);
            },
            erro => {
                console.error('Erro ao escutar perfil no calendário:', erro);
                setPerfilDados(null);
                setCarregandoPerfil(false);
            },
        );

        return () => unsubPerfil();
    }, [userId, alvoAtualId, ehDependente, corPerfilAtivo, palette.primarySolid]);

    // 3. Escuta em tempo real exclusivamente as vacinas TOMADAS do perfil ativo
    useEffect(() => {
        if (!userId || !alvoAtualId) {
            setVacinasPerfil([]);
            setCarregandoVacinas(false);
            return;
        }

        setCarregandoVacinas(true);
        const vacinasRef = collection(db, 'usuarios', userId, 'vacinas');

        const unsubVacinas = onSnapshot(
            vacinasRef,
            snapshot => {
                const lista: VacinaPerfilDoc[] = [];

                snapshot.forEach(docSnap => {
                    const d = docSnap.data();
                    const pertenceAoPerfil = ehDependente
                        ? d.pacienteId === alvoAtualId
                        : !d.pacienteId || d.pacienteId === userId;

                    if (!pertenceAoPerfil) return;

                    const dataObj = converterParaDate(d.dataAplicacao || d.data);
                    lista.push({
                        id: docSnap.id,
                        nome: d.nome || d.vacina || 'Vacina',
                        dataAplicacao: formatarDataParaMotor(d.dataAplicacao || d.data),
                        criadoEm: formatarDataParaMotor(d.criadoEm),
                        dose: d.dose || '',
                        vacinaOficialSus:
                            typeof d.vacinaOficialSus === 'boolean'
                                ? d.vacinaOficialSus
                                : null,
                        codigoSus: d.codigoSus || null,
                        dataObj,
                    });
                });

                setVacinasPerfil(lista);
                setCarregandoVacinas(false);
            },
            erro => {
                console.error('Erro ao escutar vacinas no calendário:', erro);
                setVacinasPerfil([]);
                setCarregandoVacinas(false);
            },
        );

        return () => unsubVacinas();
    }, [userId, alvoAtualId, ehDependente]);

    // 4. Escuta em tempo real exclusivamente os LEMBRETES (vacinas PREVISTAS) do perfil ativo
    useEffect(() => {
        if (!userId || !alvoAtualId) {
            setLembretes([]);
            setCarregandoLembretes(false);
            return;
        }

        setCarregandoLembretes(true);
        const lembretesRef = collection(db, 'usuarios', userId, 'lembretes');

        const unsubLembretes = onSnapshot(
            lembretesRef,
            snapshot => {
                const lista: LembreteVacina[] = [];

                snapshot.forEach(docSnap => {
                    const d = docSnap.data();
                    const pertenceAoPerfil = ehDependente
                        ? d.pacienteId === alvoAtualId
                        : !d.pacienteId || d.pacienteId === userId;

                    if (!pertenceAoPerfil) return;

                    const dataHora = converterParaDate(d.dataHora);
                    if (!dataHora) return;

                    lista.push({
                        id: docSnap.id,
                        pacienteId: d.pacienteId || userId,
                        pessoa:
                            d.pessoa ||
                            (ehDependente
                                ? perfilAtivo?.nome.split(' ')[0] || 'Dependente'
                                : 'Você'),
                        corPessoa: d.corPessoa || corPerfilAtivo,
                        vacina: d.vacina || 'Vacina',
                        dose: d.dose || '',
                        dataHora,
                        notificationId: d.notificationId || null,
                    });
                });

                lista.sort((a, b) => a.dataHora.getTime() - b.dataHora.getTime());
                setLembretes(lista);
                setCarregandoLembretes(false);
            },
            erro => {
                console.error('Erro ao escutar lembretes no calendário:', erro);
                setLembretes([]);
                setCarregandoLembretes(false);
            },
        );

        return () => unsubLembretes();
    }, [userId, alvoAtualId, ehDependente, perfilAtivo, corPerfilAtivo]);

    const carregando = carregandoPerfil || carregandoVacinas || carregandoLembretes;

    // Rola diretamente para a área de lembretes ao chegar via botão "Alertas e lembretes"
    useEffect(() => {
        if (
            abaInicial === 'lembretes' &&
            abaAtiva === 'lembretes' &&
            !carregando &&
            posicaoAbasY !== null &&
            !jaRolouParaSecaoInicial.current
        ) {
            jaRolouParaSecaoInicial.current = true;
            requestAnimationFrame(() => {
                scrollRef.current?.scrollTo({
                    y: Math.max(0, posicaoAbasY - 12),
                    animated: !reduzirAnimacoes,
                });
            });
        }
    }, [abaInicial, abaAtiva, carregando, posicaoAbasY, reduzirAnimacoes]);

    const nomePerfil =
        perfilDados?.nome ||
        (ehDependente && perfilAtivo ? perfilAtivo.nome.split(' ')[0] : 'usuário');

    // Eventos exibidos no calendário: exclusivamente TOMADA (vacinas aplicadas) e PREVISTA (lembretes agendados)
    const eventos = useMemo<EventoCalendario[]>(() => {
        const lista: EventoCalendario[] = [];

        vacinasPerfil.forEach(vacina => {
            if (!vacina.dataObj) return;

            lista.push({
                id: `tomada-${vacina.id}`,
                pessoa: nomePerfil,
                vacina: vacina.nome,
                detalhe: vacina.dose ? `Dose aplicada: ${vacina.dose}` : 'Vacina aplicada',
                data: vacina.dataObj,
                cor: corTomada,
                status: 'tomada',
                origem: 'vacinas',
            });
        });

        lembretes.forEach(lemb => {
            lista.push({
                id: `prevista-${lemb.id}`,
                pessoa: nomePerfil,
                vacina: lemb.vacina,
                detalhe: `${lemb.dose ? `${lemb.dose} • ` : ''}Lembrete às ${formatarHora(lemb.dataHora)}`,
                data: lemb.dataHora,
                cor: corPrevista,
                status: 'prevista',
                origem: 'lembretes',
            });
        });

        return lista;
    }, [vacinasPerfil, lembretes, nomePerfil, corTomada, corPrevista]);

    // Recomendações do motor exclusivamente para o perfil ativo
    const recomendacoes = useMemo<RecomendacaoExibicao[]>(() => {
        if (!perfilDados || !perfilDados.dataNascimento || perfilDados.alvoId !== alvoAtualId) {
            return [];
        }

        const calculo = calcularProximasVacinas(
            {
                dataNascimento: perfilDados.dataNascimento,
                sexo: perfilDados.sexo,
                gestante: perfilDados.gestante,
            },
            vacinasPerfil,
        );

        const lista = [...calculo.pendentes, ...calculo.futuras].map((sug, idx) => ({
            ...sug,
            idUnico: `${perfilDados.alvoId}-${sug.codigo}-${sug.doseRecomendada}-${idx}`,
            pacienteId: perfilDados.alvoId,
            pessoa: perfilDados.nome,
            corPessoa: corPerfilAtivo,
            dataAlvo: converterParaDate(sug.dataPrevista),
        }));

        const pesoStatus = { atrasada: 0, pendente: 1, proxima: 2 };
        lista.sort((a, b) => {
            if (pesoStatus[a.status] !== pesoStatus[b.status]) {
                return pesoStatus[a.status] - pesoStatus[b.status];
            }
            const tA = a.dataAlvo ? a.dataAlvo.getTime() : Number.MAX_SAFE_INTEGER;
            const tB = b.dataAlvo ? b.dataAlvo.getTime() : Number.MAX_SAFE_INTEGER;
            if (tA !== tB) return tA - tB;
            return a.prioridade - b.prioridade;
        });

        return lista;
    }, [perfilDados, alvoAtualId, vacinasPerfil, corPerfilAtivo]);

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();
    const semanas = useMemo(() => gerarSemanasDoMes(ano, mes), [ano, mes]);

    if (mostrarCalendarioSus) {
        return (
            <CalendarioSusScreen
                onVoltar={() => setMostrarCalendarioSus(false)}
                onInicio={onInicio}
                onAbrirDependentes={onAbrirDependentes}
                onAbrirVacinas={onAbrirVacinas}
                onAbrirHistorico={onAbrirHistorico}
            />
        );
    }

    const eventosDoDia = diaSelecionado
        ? eventos.filter(evento => mesmoDia(evento.data, diaSelecionado))
        : [];

    const principalSugestao = recomendacoes[0] || null;
    const diasRestantesPrincipal = principalSugestao?.dataAlvo
        ? diferencaEmDias(principalSugestao.dataAlvo, hoje)
        : null;

    function mudarMes(direcao: number) {
        setMesVisivel(new Date(ano, mes + direcao, 1));
        setDiaSelecionado(null);
    }

    function abrirAnos() {
        setInicioAnos(ano - 5);
        setAnosAbertos(true);
    }

    function escolherAno(novoAno: number) {
        setMesVisivel(new Date(novoAno, mes, 1));
        setDiaSelecionado(null);
        setAnosAbertos(false);
    }

    function selecionarDia(data: Date) {
        setDiaSelecionado(data);
        setMesVisivel(new Date(data.getFullYear(), data.getMonth(), 1));
    }

    function formatarInputData(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 8);
        const formatada = numeros
            .replace(/^(\d{2})(\d)/, '$1/$2')
            .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
        setDataLembreteTexto(formatada);
    }

    function formatarInputHora(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 4);
        const formatada = numeros.replace(/^(\d{2})(\d)/, '$1:$2');
        setHoraLembreteTexto(formatada);
    }

    function aplicarAtalhoData(diasAFrente: number) {
        const dt = new Date();
        dt.setDate(dt.getDate() + diasAFrente);
        setDataLembreteTexto(formatarDataParaMotor(dt));
        setHoraLembreteTexto(preferenciasLembretes.horarioPadrao);
    }

    function abrirModalLembreteParaRecomendacao(item: RecomendacaoExibicao) {
        const dataPadrao =
            item.status === 'proxima' && item.dataAlvo && item.dataAlvo.getTime() > Date.now()
                ? item.dataAlvo
                : new Date(Date.now() + 24 * 60 * 60 * 1000);

        setLembreteAlvo({
            pacienteId: item.pacienteId,
            pessoa: item.pessoa,
            corPessoa: item.corPessoa,
            vacina: item.nome,
            dose: item.doseRecomendada,
            dataSugerida: item.dataAlvo,
        });
        setVacinaManual(item.nome);
        setDataLembreteTexto(formatarDataParaMotor(dataPadrao));
        setHoraLembreteTexto(preferenciasLembretes.horarioPadrao);
        setAdicionarGoogleAgenda(false);
        setModalLembreteAberto(true);
    }

    function abrirModalLembreteLivre() {
        if (!alvoAtualId) return;
        const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000);

        setLembreteAlvo({
            pacienteId: alvoAtualId,
            pessoa: nomePerfil,
            corPessoa: corPerfilAtivo,
            vacina: '',
            dose: 'Dose agendada',
            dataSugerida: null,
        });
        setVacinaManual('');
        setDataLembreteTexto(formatarDataParaMotor(amanha));
        setHoraLembreteTexto(preferenciasLembretes.horarioPadrao);
        setAdicionarGoogleAgenda(false);
        setModalLembreteAberto(true);
    }

    async function handleAbrirGoogleAgenda(params: {
        vacina: string;
        pessoa: string;
        dose?: string;
        dataHora: Date;
    }) {
        const titulo = `Vacina: ${params.vacina} (${params.pessoa})`;
        const descricao = [
            'Lembrete criado pelo ImuniDigital.',
            params.dose ? `Dose: ${params.dose}` : '',
            `Perfil: ${params.pessoa}`,
        ]
            .filter(Boolean)
            .join('\n');

        const abriu = await abrirNoGoogleAgenda({
            titulo,
            data: params.dataHora,
            descricao,
        });

        if (!abriu) {
            Alert.alert(
                'Erro',
                'Não foi possível abrir o Google Agenda neste aparelho.',
            );
        }
    }

    async function handleSalvarLembrete() {
        if (!userId || !lembreteAlvo) return;

        const nomeVacina = (lembreteAlvo.vacina || vacinaManual).trim();
        if (!nomeVacina) {
            Alert.alert('Atenção', 'Informe o nome da vacina para o lembrete.');
            return;
        }

        const dataHora = parseDataHoraBR(dataLembreteTexto, horaLembreteTexto);
        if (!dataHora) {
            Alert.alert('Atenção', 'Informe uma data (DD/MM/AAAA) e hora (HH:MM) válidas.');
            return;
        }

        if (dataHora.getTime() <= Date.now()) {
            Alert.alert('Atenção', 'Escolha uma data e horário no futuro.');
            return;
        }

        const deveAbrirGoogleAgenda = adicionarGoogleAgenda;
        setSalvandoLembrete(true);
        try {
            const res = await criarLembreteVacina({
                userId,
                pacienteId: lembreteAlvo.pacienteId,
                pessoa: lembreteAlvo.pessoa,
                corPessoa: lembreteAlvo.corPessoa,
                vacina: nomeVacina,
                dose: lembreteAlvo.dose,
                dataHora,
            });

            setModalLembreteAberto(false);

            const detalhes: string[] = ['Lembrete salvo como vacina prevista no calendário.'];
            if (res.notificacoesDesativadas) {
                detalhes.push('Notificações locais desativadas nas Configurações.');
            } else if (res.notificacaoAgendada) {
                detalhes.push('Notificação agendada no celular.');
            } else if (res.erroNotificacao) {
                detalhes.push(res.erroNotificacao);
            }

            if (deveAbrirGoogleAgenda) {
                await handleAbrirGoogleAgenda({
                    vacina: nomeVacina,
                    pessoa: lembreteAlvo.pessoa,
                    dose: lembreteAlvo.dose,
                    dataHora,
                });
                Alert.alert('Lembrete criado!', detalhes.join('\n'));
            } else if (Platform.OS === 'web') {
                Alert.alert('Lembrete criado!', detalhes.join('\n'));
            } else {
                Alert.alert('Lembrete criado!', detalhes.join('\n'), [
                    { text: 'OK', style: 'cancel' },
                    {
                        text: 'Abrir no Google Agenda',
                        onPress: () =>
                            handleAbrirGoogleAgenda({
                                vacina: nomeVacina,
                                pessoa: lembreteAlvo.pessoa,
                                dose: lembreteAlvo.dose,
                                dataHora,
                            }),
                    },
                ]);
            }
        } catch (erro) {
            console.error('Erro ao criar lembrete:', erro);
            Alert.alert('Erro', 'Não foi possível salvar o lembrete.');
        } finally {
            setSalvandoLembrete(false);
        }
    }

    function confirmarExclusaoLembrete(lembrete: LembreteVacina) {
        if (!userId) return;

        Alert.alert(
            'Remover lembrete',
            `Deseja cancelar o lembrete de "${lembrete.vacina}" em ${formatarData(lembrete.dataHora)}?`,
            [
                { text: 'Voltar', style: 'cancel' },
                {
                    text: 'Remover',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removerLembreteVacina(userId, lembrete);
                        } catch (erro) {
                            console.error('Erro ao remover lembrete:', erro);
                            Alert.alert('Erro', 'Não foi possível remover o lembrete.');
                        }
                    },
                },
            ],
        );
    }

    function textoPrazoSugestao(item: RecomendacaoExibicao, diasRestantes: number | null) {
        if (item.status === 'atrasada') {
            return `Em atraso • ${item.idadeRecomendadaTexto}`;
        }
        if (item.status === 'pendente') {
            return `Disponível agora • ${item.idadeRecomendadaTexto}`;
        }
        if (item.dataAlvo && diasRestantes !== null) {
            const contagem =
                diasRestantes <= 0
                    ? 'Hoje'
                    : `Daqui a ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`;
            return `Prevista para ${formatarData(item.dataAlvo)} (${contagem})`;
        }
        return item.idadeRecomendadaTexto;
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={[styles.container, { backgroundColor: palette.pageBg }]}
                edges={['top', 'left', 'right']}
            >
                <View
                    pointerEvents="none"
                    style={[
                        styles.background,
                        {
                            backgroundColor: palette.pageBg,
                            backgroundImage: palette.pageGradient,
                        },
                    ]}
                />

                <ScrollView
                    ref={scrollRef}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Pressable
                            onPress={abrirAcessibilidade}
                            accessibilityRole="button"
                            accessibilityLabel="Abrir menu"
                            style={[
                                styles.headerCircle,
                                {
                                    backgroundColor: palette.white,
                                    borderColor: palette.border,
                                    borderWidth: palette.isHighContrast ? 2 : 0,
                                },
                            ]}
                        >
                            <Menu size={20} color={palette.ink} />
                        </Pressable>

                        <Text style={[styles.pageTitle, { color: palette.ink, fontSize: fs(18) }]}>
                            Calendário Inteligente
                        </Text>

                        <Pressable
                            onPress={onAbrirPerfil}
                            accessibilityRole="button"
                            accessibilityLabel="Abrir opções da conta"
                            style={[
                                styles.headerCircle,
                                {
                                    backgroundColor: palette.white,
                                    borderColor: palette.border,
                                    borderWidth: palette.isHighContrast ? 2 : 0,
                                },
                            ]}
                        >
                            <UserRound size={20} color={palette.ink} />
                        </Pressable>
                    </View>

                    <Text
                        style={[
                            styles.contextTitle,
                            { color: palette.muted, fontSize: fs(12) },
                        ]}
                    >
                        CALENDÁRIO DE{' '}
                        <Text style={{ color: corPerfilAtivo }}>
                            {nomePerfil.toUpperCase()}
                        </Text>
                    </Text>

                    {/* Atalho para a página oficial do Calendário do SUS 2026 */}
                    <Pressable
                        onPress={() => setMostrarCalendarioSus(true)}
                        style={({ pressed }) => [
                            styles.susCard,
                            {
                                backgroundColor: palette.mint,
                                borderColor: palette.isHighContrast
                                    ? palette.border
                                    : palette.primary,
                                borderWidth: palette.borderWidth,
                            },
                            pressed && { opacity: 0.85 },
                        ]}
                    >
                        <View
                            style={[
                                styles.susIconBox,
                                {
                                    backgroundColor: palette.isDark
                                        ? palette.white
                                        : '#FFFFFFB0',
                                },
                            ]}
                        >
                            <BookOpen size={20} color={palette.ink} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text
                                style={[
                                    styles.susTitle,
                                    { color: palette.ink, fontSize: fs(14) },
                                ]}
                            >
                                Calendário Nacional do SUS 2026
                            </Text>
                            <Text
                                style={[
                                    styles.susSubtitle,
                                    {
                                        color: palette.text,
                                        fontSize: fs(12),
                                        lineHeight: fs(17),
                                    },
                                ]}
                            >
                                Veja as 21 vacinas gratuitas, esquemas e orientações oficiais
                            </Text>
                        </View>
                        <ChevronRight size={20} color={palette.ink} />
                    </Pressable>

                    {/* Abas internas */}
                    <View
                        onLayout={event => setPosicaoAbasY(event.nativeEvent.layout.y)}
                        style={[
                            styles.tabsContainer,
                            {
                                backgroundColor: palette.back,
                                borderColor: palette.border,
                                borderWidth: palette.borderWidth,
                            },
                        ]}
                    >
                        <Pressable
                            onPress={() => setAbaAtiva('calendario')}
                            style={[
                                styles.tabPill,
                                abaAtiva === 'calendario' && {
                                    backgroundColor: palette.primary,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.tabPillText,
                                    {
                                        color:
                                            abaAtiva === 'calendario'
                                                ? textoEmPrimary
                                                : palette.muted,
                                        fontSize: fs(12),
                                    },
                                ]}
                            >
                                Calendário
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => setAbaAtiva('recomendadas')}
                            style={[
                                styles.tabPill,
                                abaAtiva === 'recomendadas' && {
                                    backgroundColor: palette.primary,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.tabPillText,
                                    {
                                        color:
                                            abaAtiva === 'recomendadas'
                                                ? textoEmPrimary
                                                : palette.muted,
                                        fontSize: fs(12),
                                    },
                                ]}
                            >
                                Recomendadas ({recomendacoes.length})
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => setAbaAtiva('lembretes')}
                            style={[
                                styles.tabPill,
                                abaAtiva === 'lembretes' && {
                                    backgroundColor: palette.primary,
                                },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.tabPillText,
                                    {
                                        color:
                                            abaAtiva === 'lembretes'
                                                ? textoEmPrimary
                                                : palette.muted,
                                        fontSize: fs(12),
                                    },
                                ]}
                            >
                                Lembretes ({lembretes.length})
                            </Text>
                        </Pressable>
                    </View>

                    {carregando ? (
                        <ActivityIndicator
                            size="large"
                            color={palette.primarySolid}
                            style={{ marginTop: 40 }}
                        />
                    ) : abaAtiva === 'calendario' ? (
                        <>
                            <View
                                style={[
                                    styles.calendar,
                                    {
                                        borderColor: palette.border,
                                        borderWidth: palette.borderWidth,
                                        backgroundColor: palette.back,
                                    },
                                ]}
                            >
                                <View style={styles.monthHeader}>
                                    <Pressable
                                        onPress={() => mudarMes(-1)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Mês anterior"
                                        style={[
                                            styles.arrowButton,
                                            {
                                                backgroundColor: palette.mint,
                                                borderColor: palette.border,
                                                borderWidth: palette.isHighContrast ? 1.5 : 0,
                                            },
                                        ]}
                                    >
                                        <ChevronLeft size={22} color={palette.ink} />
                                    </Pressable>
                                    <Pressable onPress={abrirAnos} style={styles.monthButton}>
                                        <Text
                                            style={[
                                                styles.monthTitle,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {meses[mes]} {ano}
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => mudarMes(1)}
                                        accessibilityRole="button"
                                        accessibilityLabel="Próximo mês"
                                        style={[
                                            styles.arrowButton,
                                            {
                                                backgroundColor: palette.mint,
                                                borderColor: palette.border,
                                                borderWidth: palette.isHighContrast ? 1.5 : 0,
                                            },
                                        ]}
                                    >
                                        <ChevronRight size={22} color={palette.ink} />
                                    </Pressable>
                                </View>

                                {/* Cabeçalho fixo com 7 colunas (Domingo a Sábado) */}
                                <View style={styles.week}>
                                    {diasSemana.map((dia, indice) => (
                                        <Text
                                            key={indice}
                                            accessibilityLabel={dia.nome}
                                            style={[
                                                styles.weekLabel,
                                                { color: palette.muted, fontSize: fs(12) },
                                            ]}
                                        >
                                            {dia.sigla}
                                        </Text>
                                    ))}
                                </View>

                                {/* Grade renderizada por semana (4, 5 ou 6 linhas com 7 colunas exatas) */}
                                <View style={styles.weeksContainer}>
                                    {semanas.map((semana, indiceSemana) => (
                                        <View
                                            key={`semana-${ano}-${mes}-${indiceSemana}`}
                                            style={styles.weekRow}
                                        >
                                            {semana.map(data => {
                                                const selecionado =
                                                    diaSelecionado !== null &&
                                                    mesmoDia(data, diaSelecionado);
                                                const atual = mesmoDia(data, hoje);
                                                const foraDoMes = data.getMonth() !== mes;
                                                const eventosDaData = eventos.filter(evento =>
                                                    mesmoDia(evento.data, data),
                                                );
                                                const temPrevista = eventosDaData.some(
                                                    e => e.status === 'prevista',
                                                );
                                                const temTomada = eventosDaData.some(
                                                    e => e.status === 'tomada',
                                                );

                                                return (
                                                    <Pressable
                                                        key={chaveData(data)}
                                                        onPress={() => selecionarDia(data)}
                                                        style={styles.dayCell}
                                                    >
                                                        <View
                                                            style={[
                                                                styles.dayCircle,
                                                                atual && {
                                                                    borderColor: palette.text,
                                                                    borderWidth: palette.isHighContrast ? 2 : 1,
                                                                },
                                                                selecionado && {
                                                                    backgroundColor: palette.primary,
                                                                },
                                                            ]}
                                                        >
                                                            <Text
                                                                style={[
                                                                    styles.dayText,
                                                                    {
                                                                        color: palette.ink,
                                                                        fontSize: fs(13),
                                                                    },
                                                                    foraDoMes && {
                                                                        color: palette.border,
                                                                        opacity: palette.isHighContrast ? 0.65 : 1,
                                                                    },
                                                                    selecionado && {
                                                                        color: textoEmPrimary,
                                                                        fontWeight: '700',
                                                                    },
                                                                ]}
                                                            >
                                                                {data.getDate()}
                                                            </Text>
                                                        </View>
                                                        <View style={styles.indicators}>
                                                            {temPrevista && (
                                                                <View
                                                                    style={[
                                                                        styles.indicator,
                                                                        { backgroundColor: corPrevista },
                                                                    ]}
                                                                />
                                                            )}
                                                            {temTomada && (
                                                                <View
                                                                    style={[
                                                                        styles.indicator,
                                                                        { backgroundColor: corTomada },
                                                                    ]}
                                                                />
                                                            )}
                                                        </View>
                                                    </Pressable>
                                                );
                                            })}
                                        </View>
                                    ))}
                                </View>
                            </View>

                            {/* Legenda estritamente com 2 estados: Prevista e Tomada */}
                            <View style={styles.legend}>
                                {legendaCalendario.map(item => (
                                    <View key={item.nome} style={styles.legendItem}>
                                        <View style={[styles.indicator, { backgroundColor: item.cor }]} />
                                        <Text
                                            style={[
                                                styles.secondaryText,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(12),
                                                    lineHeight: fs(18),
                                                },
                                            ]}
                                        >
                                            {item.nome}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            {diaSelecionado && (
                                <View style={styles.section}>
                                    <Text
                                        style={[
                                            styles.sectionTitle,
                                            { color: palette.text, fontSize: fs(13) },
                                        ]}
                                    >
                                        REGISTROS DE {formatarData(diaSelecionado)}
                                    </Text>
                                    {eventosDoDia.length === 0 ? (
                                        <Text
                                            style={[
                                                styles.emptyText,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(14),
                                                    lineHeight: fs(21),
                                                },
                                            ]}
                                        >
                                            Nenhuma vacina prevista ou tomada neste dia.
                                        </Text>
                                    ) : (
                                        eventosDoDia.map(evento => (
                                            <View
                                                key={evento.id}
                                                style={[
                                                    styles.eventCard,
                                                    {
                                                        backgroundColor: palette.back,
                                                        borderLeftColor: evento.cor,
                                                        borderColor: palette.border,
                                                        borderWidth: palette.isHighContrast ? 1.5 : 0,
                                                        borderLeftWidth: 5,
                                                    },
                                                ]}
                                            >
                                                <View style={styles.recHeader}>
                                                    <Text
                                                        style={[
                                                            styles.person,
                                                            { color: palette.text, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {evento.pessoa}
                                                    </Text>
                                                    <View
                                                        style={[
                                                            styles.badge,
                                                            {
                                                                backgroundColor:
                                                                    evento.status === 'tomada'
                                                                        ? palette.mint
                                                                        : palette.dangerBg,
                                                            },
                                                        ]}
                                                    >
                                                        <Text
                                                            style={[
                                                                styles.badgeText,
                                                                {
                                                                    color:
                                                                        evento.status === 'tomada'
                                                                            ? corTomada
                                                                            : corPrevista,
                                                                    fontSize: fs(11),
                                                                },
                                                            ]}
                                                        >
                                                            {evento.status === 'tomada'
                                                                ? 'Tomada'
                                                                : 'Prevista'}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <Text
                                                    style={[
                                                        styles.vaccineName,
                                                        { color: palette.ink, fontSize: fs(16) },
                                                    ]}
                                                >
                                                    {evento.vacina}
                                                </Text>
                                                <Text
                                                    style={[
                                                        styles.secondaryText,
                                                        {
                                                            color: palette.muted,
                                                            fontSize: fs(12),
                                                            lineHeight: fs(18),
                                                        },
                                                    ]}
                                                >
                                                    {evento.detalhe ? `${evento.detalhe} • ` : ''}
                                                    {formatarData(evento.data)}
                                                </Text>
                                            </View>
                                        ))
                                    )}
                                </View>
                            )}

                            <View
                                style={[
                                    styles.nextCard,
                                    {
                                        borderColor: palette.border,
                                        borderWidth: palette.borderWidth,
                                        backgroundColor: palette.back,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.sectionTitle,
                                        { color: palette.text, fontSize: fs(13) },
                                    ]}
                                >
                                    SUGESTÃO DA INTELIGÊNCIA IMUNI
                                </Text>
                                {principalSugestao ? (
                                    <>
                                        <Text
                                            style={[
                                                styles.person,
                                                {
                                                    color: principalSugestao.corPessoa,
                                                    fontSize: fs(14),
                                                },
                                            ]}
                                        >
                                            {principalSugestao.pessoa}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.vaccineName,
                                                { color: corPrevista, fontSize: fs(16) },
                                            ]}
                                        >
                                            {principalSugestao.nome} ({principalSugestao.doseRecomendada})
                                        </Text>
                                        <Text
                                            style={[
                                                styles.secondaryText,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(12),
                                                    lineHeight: fs(18),
                                                },
                                            ]}
                                        >
                                            {textoPrazoSugestao(
                                                principalSugestao,
                                                diasRestantesPrincipal,
                                            )}
                                            {'\n'}
                                            {principalSugestao.motivo}
                                        </Text>

                                        <Pressable
                                            onPress={() =>
                                                abrirModalLembreteParaRecomendacao(principalSugestao)
                                            }
                                            style={[
                                                styles.remindButton,
                                                {
                                                    backgroundColor: palette.mint,
                                                    borderColor: palette.primarySolid,
                                                    borderWidth: palette.borderWidth,
                                                },
                                            ]}
                                        >
                                            <Bell size={16} color={palette.ink} />
                                            <Text
                                                style={[
                                                    styles.remindButtonText,
                                                    { color: palette.ink, fontSize: fs(13) },
                                                ]}
                                            >
                                                Definir lembrete desta vacina
                                            </Text>
                                        </Pressable>
                                    </>
                                ) : (
                                    <Text
                                        style={[
                                            styles.emptyText,
                                            {
                                                color: palette.muted,
                                                fontSize: fs(14),
                                                lineHeight: fs(21),
                                            },
                                        ]}
                                    >
                                        {!perfilDados?.dataNascimento
                                            ? 'Complete a data de nascimento do perfil para ver sugestões personalizadas.'
                                            : 'Carteirinha em dia! Nenhuma vacina pendente para este perfil segundo o Calendário Nacional de Vacinação.'}
                                    </Text>
                                )}
                            </View>
                        </>
                    ) : abaAtiva === 'recomendadas' ? (
                        <View style={styles.sectionCompact}>
                            {recomendacoes.length === 0 ? (
                                <View
                                    style={[
                                        styles.nextCard,
                                        {
                                            borderColor: palette.border,
                                            borderWidth: palette.borderWidth,
                                            backgroundColor: palette.back,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.emptyText,
                                            {
                                                color: palette.muted,
                                                fontSize: fs(14),
                                                lineHeight: fs(21),
                                            },
                                        ]}
                                    >
                                        {!perfilDados?.dataNascimento
                                            ? 'Cadastre a data de nascimento deste perfil para ver as recomendações.'
                                            : 'Nenhuma vacina pendente no momento para este perfil.'}
                                    </Text>
                                </View>
                            ) : (
                                recomendacoes.map(item => {
                                    const badgeBg =
                                        item.status === 'atrasada'
                                            ? palette.dangerBg
                                            : item.status === 'pendente'
                                              ? palette.isDark
                                                  ? '#422006'
                                                  : '#FEF3C7'
                                              : palette.isDark
                                                ? '#0C4A6E'
                                                : '#E0F2FE';
                                    const badgeColor =
                                        item.status === 'atrasada'
                                            ? corPrevista
                                            : item.status === 'pendente'
                                              ? palette.isDark
                                                  ? '#FDE68A'
                                                  : palette.ink
                                              : palette.isDark
                                                ? '#BAE6FD'
                                                : palette.ink;
                                    const badgeTexto =
                                        item.status === 'atrasada'
                                            ? 'Atrasada'
                                            : item.status === 'pendente'
                                              ? 'Disponível agora'
                                              : 'Próxima';

                                    return (
                                        <View
                                            key={item.idUnico}
                                            style={[
                                                styles.eventCard,
                                                {
                                                    backgroundColor: palette.back,
                                                    borderColor: palette.border,
                                                    borderWidth: palette.isHighContrast ? 1.5 : 0,
                                                    borderLeftWidth: 5,
                                                    borderLeftColor: item.corPessoa,
                                                },
                                            ]}
                                        >
                                            <View style={styles.recHeader}>
                                                <Text
                                                    style={[
                                                        styles.person,
                                                        {
                                                            color: item.corPessoa,
                                                            fontSize: fs(14),
                                                        },
                                                    ]}
                                                >
                                                    {item.pessoa}
                                                </Text>
                                                <View
                                                    style={[
                                                        styles.badge,
                                                        { backgroundColor: badgeBg },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.badgeText,
                                                            { color: badgeColor, fontSize: fs(11) },
                                                        ]}
                                                    >
                                                        {badgeTexto}
                                                    </Text>
                                                </View>
                                            </View>

                                            <Text
                                                style={[
                                                    styles.vaccineName,
                                                    { color: palette.ink, fontSize: fs(16) },
                                                ]}
                                            >
                                                {item.nome} — {item.doseRecomendada}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.secondaryText,
                                                    {
                                                        color: palette.muted,
                                                        fontSize: fs(12),
                                                        lineHeight: fs(18),
                                                    },
                                                ]}
                                            >
                                                {item.dataPrevista
                                                    ? `Previsão: ${item.dataPrevista} • `
                                                    : ''}
                                                {item.idadeRecomendadaTexto}
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.secondaryText,
                                                    {
                                                        color: palette.muted,
                                                        fontSize: fs(12),
                                                        lineHeight: fs(18),
                                                    },
                                                ]}
                                            >
                                                {item.motivo}
                                            </Text>

                                            <Pressable
                                                onPress={() => abrirModalLembreteParaRecomendacao(item)}
                                                style={[
                                                    styles.remindButton,
                                                    {
                                                        backgroundColor: palette.mint,
                                                        borderColor: palette.primarySolid,
                                                        borderWidth: palette.borderWidth,
                                                    },
                                                ]}
                                            >
                                                <Bell size={15} color={palette.ink} />
                                                <Text
                                                    style={[
                                                        styles.remindButtonText,
                                                        { color: palette.ink, fontSize: fs(13) },
                                                    ]}
                                                >
                                                    Lembrar-me
                                                </Text>
                                            </Pressable>
                                        </View>
                                    );
                                })
                            )}
                        </View>
                    ) : (
                        <View style={styles.sectionCompact}>
                            <PrimaryButton
                                label="Novo lembrete personalizado"
                                onPress={abrirModalLembreteLivre}
                                style={{ marginBottom: 16 }}
                            />

                            {lembretes.length === 0 ? (
                                <View
                                    style={[
                                        styles.nextCard,
                                        {
                                            borderColor: palette.border,
                                            borderWidth: palette.borderWidth,
                                            backgroundColor: palette.back,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.emptyText,
                                            {
                                                color: palette.muted,
                                                fontSize: fs(14),
                                                lineHeight: fs(21),
                                            },
                                        ]}
                                    >
                                        Nenhum lembrete agendado para {nomePerfil}. Toque em "Lembrar-me" em uma vacina recomendada para marcá-la como Prevista no calendário.
                                    </Text>
                                </View>
                            ) : (
                                lembretes.map(lemb => (
                                    <View
                                        key={lemb.id}
                                        style={[
                                            styles.eventCard,
                                            {
                                                backgroundColor: palette.back,
                                                borderColor: palette.border,
                                                borderWidth: palette.isHighContrast ? 1.5 : 0,
                                                borderLeftWidth: 5,
                                                borderLeftColor: corPrevista,
                                            },
                                        ]}
                                    >
                                        <View style={styles.recHeader}>
                                            <View
                                                style={[
                                                    styles.badge,
                                                    { backgroundColor: palette.dangerBg },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.badgeText,
                                                        { color: corPrevista, fontSize: fs(11) },
                                                    ]}
                                                >
                                                    Prevista
                                                </Text>
                                            </View>
                                            <Pressable
                                                onPress={() => confirmarExclusaoLembrete(lemb)}
                                                accessibilityLabel="Remover lembrete"
                                                style={[
                                                    styles.deleteBtn,
                                                    { backgroundColor: palette.dangerBg },
                                                ]}
                                            >
                                                <Trash2 size={17} color={corPrevista} />
                                            </Pressable>
                                        </View>

                                        <Text
                                            style={[
                                                styles.vaccineName,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {lemb.vacina}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.secondaryText,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(12),
                                                    lineHeight: fs(18),
                                                },
                                            ]}
                                        >
                                            {formatarData(lemb.dataHora)} às {formatarHora(lemb.dataHora)}
                                            {lemb.dose ? ` • ${lemb.dose}` : ''}
                                        </Text>

                                        <Pressable
                                            onPress={() =>
                                                handleAbrirGoogleAgenda({
                                                    vacina: lemb.vacina,
                                                    pessoa: lemb.pessoa,
                                                    dose: lemb.dose,
                                                    dataHora: lemb.dataHora,
                                                })
                                            }
                                            accessibilityRole="button"
                                            accessibilityLabel={`Adicionar ${lemb.vacina} ao Google Agenda`}
                                            style={[
                                                styles.remindButton,
                                                {
                                                    backgroundColor: palette.mint,
                                                    borderColor: palette.primarySolid,
                                                    borderWidth: palette.borderWidth,
                                                },
                                            ]}
                                        >
                                            <CalendarPlus size={15} color={palette.ink} />
                                            <Text
                                                style={[
                                                    styles.remindButtonText,
                                                    { color: palette.ink, fontSize: fs(13) },
                                                ]}
                                            >
                                                Adicionar ao Google Agenda
                                            </Text>
                                        </Pressable>
                                    </View>
                                ))
                            )}
                        </View>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']}>
                    <BottomBar
                        activeTab="calendario"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'historico') onAbrirHistorico?.();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>

                {/* MODAL DE AGENDAMENTO DE LEMBRETE */}
                <Modal
                    visible={modalLembreteAberto}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setModalLembreteAberto(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={[styles.overlay, { backgroundColor: palette.overlay }]}
                    >
                        <Pressable
                            style={styles.modalBackdrop}
                            onPress={() => setModalLembreteAberto(false)}
                        />
                        <View
                            style={[
                                styles.yearSheet,
                                {
                                    backgroundColor: palette.back,
                                    borderColor: palette.border,
                                    borderWidth: palette.borderWidth,
                                },
                            ]}
                            accessibilityViewIsModal
                        >
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="handled"
                            >
                                <Text
                                    style={[
                                        styles.modalTitle,
                                        { color: palette.ink, fontSize: fs(19) },
                                    ]}
                                >
                                    Agendar Lembrete
                                </Text>

                                {lembreteAlvo?.vacina ? (
                                    <View
                                        style={[
                                            styles.alvoBox,
                                            {
                                                backgroundColor: palette.cardBg,
                                                borderColor: palette.border,
                                                borderWidth: palette.borderWidth,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.person,
                                                { color: palette.text, fontSize: fs(14) },
                                            ]}
                                        >
                                            {lembreteAlvo.pessoa}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.vaccineName,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {lembreteAlvo.vacina}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.secondaryText,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(12),
                                                    lineHeight: fs(18),
                                                },
                                            ]}
                                        >
                                            {lembreteAlvo.dose}
                                        </Text>
                                    </View>
                                ) : (
                                    <AuthField
                                        label="VACINA"
                                        placeholder="Ex: Influenza, Febre Amarela"
                                        value={vacinaManual}
                                        onChangeText={setVacinaManual}
                                        autoCapitalize="words"
                                    />
                                )}

                                <Text
                                    style={[
                                        styles.quickLabel,
                                        { color: palette.muted, fontSize: fs(11) },
                                    ]}
                                >
                                    ATALHOS RÁPIDOS
                                </Text>
                                <View style={styles.quickRow}>
                                    <Pressable
                                        onPress={() => aplicarAtalhoData(1)}
                                        style={[
                                            styles.quickChip,
                                            {
                                                backgroundColor: palette.mint,
                                                borderColor: palette.primarySolid,
                                                borderWidth: palette.borderWidth,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.quickChipText,
                                                { color: palette.ink, fontSize: fs(12) },
                                            ]}
                                        >
                                            Amanhã {preferenciasLembretes.horarioPadrao}
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => aplicarAtalhoData(7)}
                                        style={[
                                            styles.quickChip,
                                            {
                                                backgroundColor: palette.mint,
                                                borderColor: palette.primarySolid,
                                                borderWidth: palette.borderWidth,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.quickChipText,
                                                { color: palette.ink, fontSize: fs(12) },
                                            ]}
                                        >
                                            Em 7 dias
                                        </Text>
                                    </Pressable>
                                    {lembreteAlvo?.dataSugerida &&
                                        lembreteAlvo.dataSugerida.getTime() > Date.now() && (
                                            <Pressable
                                                onPress={() => {
                                                    setDataLembreteTexto(
                                                        formatarDataParaMotor(lembreteAlvo.dataSugerida),
                                                    );
                                                    setHoraLembreteTexto(
                                                        preferenciasLembretes.horarioPadrao,
                                                    );
                                                }}
                                                style={[
                                                    styles.quickChip,
                                                    {
                                                        backgroundColor: palette.mint,
                                                        borderColor: palette.primarySolid,
                                                        borderWidth: palette.borderWidth,
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.quickChipText,
                                                        { color: palette.ink, fontSize: fs(12) },
                                                    ]}
                                                >
                                                    Data prevista
                                                </Text>
                                            </Pressable>
                                        )}
                                </View>

                                <View style={styles.dateTimeRow}>
                                    <View style={{ flex: 1.3 }}>
                                        <AuthField
                                            label="DATA"
                                            placeholder="DD/MM/AAAA"
                                            keyboardType="number-pad"
                                            maxLength={10}
                                            value={dataLembreteTexto}
                                            onChangeText={formatarInputData}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <AuthField
                                            label="HORA"
                                            placeholder={preferenciasLembretes.horarioPadrao}
                                            keyboardType="number-pad"
                                            maxLength={5}
                                            value={horaLembreteTexto}
                                            onChangeText={formatarInputHora}
                                        />
                                    </View>
                                </View>

                                <Pressable
                                    onPress={() => setAdicionarGoogleAgenda(atual => !atual)}
                                    disabled={salvandoLembrete}
                                    accessibilityRole="checkbox"
                                    accessibilityState={{ checked: adicionarGoogleAgenda }}
                                    accessibilityLabel="Adicionar ao Google Agenda"
                                    style={({ pressed }) => [
                                        styles.googleAgendaOption,
                                        {
                                            backgroundColor: adicionarGoogleAgenda
                                                ? palette.mint
                                                : palette.cardBg,
                                            borderColor: adicionarGoogleAgenda
                                                ? palette.primarySolid
                                                : palette.border,
                                            borderWidth: palette.isHighContrast ? 2 : 1.5,
                                        },
                                        pressed && { opacity: 0.85 },
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.googleAgendaIconBox,
                                            {
                                                backgroundColor: adicionarGoogleAgenda
                                                    ? palette.primary
                                                    : palette.back,
                                                borderColor: palette.border,
                                                borderWidth: palette.isHighContrast ? 1.5 : 0,
                                            },
                                        ]}
                                    >
                                        <CalendarPlus
                                            size={18}
                                            color={
                                                adicionarGoogleAgenda
                                                    ? textoEmPrimary
                                                    : palette.ink
                                            }
                                        />
                                    </View>

                                    <View style={{ flex: 1 }}>
                                        <Text
                                            style={[
                                                styles.googleAgendaTitle,
                                                { color: palette.ink, fontSize: fs(13) },
                                            ]}
                                        >
                                            Adicionar ao Google Agenda
                                        </Text>
                                        <Text
                                            style={[
                                                styles.googleAgendaSubtitle,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(11),
                                                    lineHeight: fs(16),
                                                },
                                            ]}
                                        >
                                            Abre o evento preenchido na agenda ao salvar
                                        </Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.googleAgendaCheck,
                                            {
                                                backgroundColor: adicionarGoogleAgenda
                                                    ? palette.primary
                                                    : 'transparent',
                                                borderColor: adicionarGoogleAgenda
                                                    ? palette.primary
                                                    : palette.muted,
                                            },
                                        ]}
                                    >
                                        {adicionarGoogleAgenda && (
                                            <Check
                                                size={14}
                                                color={textoEmPrimary}
                                                strokeWidth={3}
                                            />
                                        )}
                                    </View>
                                </Pressable>

                                <PrimaryButton
                                    label={salvandoLembrete ? 'Agendando...' : 'Salvar Lembrete'}
                                    onPress={salvandoLembrete ? undefined : handleSalvarLembrete}
                                    style={{ marginTop: 16 }}
                                />

                                <Pressable
                                    onPress={() => setModalLembreteAberto(false)}
                                    disabled={salvandoLembrete}
                                    style={styles.closeButton}
                                >
                                    <Text
                                        style={[
                                            styles.person,
                                            { color: palette.text, fontSize: fs(14) },
                                        ]}
                                    >
                                        Cancelar
                                    </Text>
                                </Pressable>
                            </ScrollView>
                        </View>
                    </KeyboardAvoidingView>
                </Modal>

                {/* MODAL DE ANOS */}
                <Modal
                    visible={anosAbertos}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setAnosAbertos(false)}
                >
                    <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
                        <Pressable
                            style={styles.modalBackdrop}
                            onPress={() => setAnosAbertos(false)}
                        />
                        <View
                            style={[
                                styles.yearSheet,
                                {
                                    backgroundColor: palette.back,
                                    borderColor: palette.border,
                                    borderWidth: palette.borderWidth,
                                },
                            ]}
                            accessibilityViewIsModal
                        >
                            <Text
                                style={[
                                    styles.pageTitle,
                                    { color: palette.ink, fontSize: fs(18) },
                                ]}
                            >
                                Escolher ano
                            </Text>
                            <View style={styles.monthHeader}>
                                <Pressable
                                    onPress={() => setInicioAnos(inicioAnos - 12)}
                                    style={[
                                        styles.arrowButton,
                                        {
                                            backgroundColor: palette.mint,
                                            borderColor: palette.border,
                                            borderWidth: palette.isHighContrast ? 1.5 : 0,
                                        },
                                    ]}
                                >
                                    <ChevronLeft size={22} color={palette.ink} />
                                </Pressable>
                                <Text
                                    style={[
                                        styles.person,
                                        { color: palette.text, fontSize: fs(14) },
                                    ]}
                                >
                                    {inicioAnos}–{inicioAnos + 11}
                                </Text>
                                <Pressable
                                    onPress={() => setInicioAnos(inicioAnos + 12)}
                                    style={[
                                        styles.arrowButton,
                                        {
                                            backgroundColor: palette.mint,
                                            borderColor: palette.border,
                                            borderWidth: palette.isHighContrast ? 1.5 : 0,
                                        },
                                    ]}
                                >
                                    <ChevronRight size={22} color={palette.ink} />
                                </Pressable>
                            </View>
                            <View style={styles.yearGrid}>
                                {Array.from({ length: 12 }, (_, i) => {
                                    const opcao = inicioAnos + i;
                                    const ehAnoAtual = opcao === ano;
                                    return (
                                        <Pressable
                                            key={opcao}
                                            onPress={() => escolherAno(opcao)}
                                            style={[
                                                styles.yearOption,
                                                ehAnoAtual && {
                                                    backgroundColor: palette.primary,
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.person,
                                                    {
                                                        color: ehAnoAtual
                                                            ? textoEmPrimary
                                                            : palette.text,
                                                        fontSize: fs(14),
                                                    },
                                                ]}
                                            >
                                                {opcao}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                            <Pressable
                                onPress={() => setAnosAbertos(false)}
                                style={styles.closeButton}
                            >
                                <Text
                                    style={[
                                        styles.person,
                                        { color: palette.text, fontSize: fs(14) },
                                    ]}
                                >
                                    Fechar
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    background: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 24,
        paddingBottom: 24,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16,
        paddingBottom: 18,
    },
    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pageTitle: { fontWeight: '700', textAlign: 'center' },
    contextTitle: {
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 12,
    },
    susCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 18,
        marginBottom: 14,
    },
    susIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    susTitle: { fontWeight: '700' },
    susSubtitle: { marginTop: 2 },
    tabsContainer: {
        flexDirection: 'row',
        borderRadius: 16,
        padding: 4,
        marginBottom: 16,
        gap: 4,
    },
    tabPill: {
        flex: 1,
        minHeight: 38,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    tabPillText: { fontWeight: '700', textAlign: 'center' },
    calendar: {
        padding: 12,
        borderRadius: 24,
    },
    monthHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginVertical: 10,
    },
    arrowButton: {
        width: 42,
        height: 42,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    monthButton: { flex: 1, minHeight: 42, justifyContent: 'center' },
    monthTitle: { fontWeight: '700', textAlign: 'center' },
    week: { flexDirection: 'row', marginBottom: 8 },
    weekLabel: {
        flex: 1,
        fontWeight: '700',
        textAlign: 'center',
    },
    weeksContainer: {
        width: '100%',
    },
    weekRow: {
        flexDirection: 'row',
        width: '100%',
    },
    dayCell: {
        flex: 1,
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayCircle: {
        minWidth: 32,
        minHeight: 32,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayText: { fontWeight: '600' },
    indicators: { minHeight: 8, flexDirection: 'row', justifyContent: 'center', gap: 3 },
    indicator: { width: 8, height: 4, borderRadius: 2 },
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 14 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    section: { marginTop: 20 },
    sectionCompact: { marginTop: 4 },
    sectionTitle: { fontWeight: '700', marginBottom: 10 },
    eventCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        gap: 6,
    },
    recHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeText: { fontWeight: '700' },
    person: { fontWeight: '600' },
    vaccineName: { fontWeight: '700' },
    secondaryText: {},
    nextCard: {
        marginTop: 20,
        padding: 18,
        borderRadius: 18,
        gap: 6,
    },
    emptyText: {},
    remindButton: {
        marginTop: 8,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 12,
    },
    remindButtonText: { fontWeight: '700' },
    deleteBtn: {
        padding: 6,
        borderRadius: 10,
    },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
    },
    modalBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    yearSheet: {
        width: '100%',
        maxWidth: 420,
        maxHeight: '85%',
        alignSelf: 'center',
        padding: 20,
        borderRadius: 24,
    },
    modalTitle: {
        fontWeight: '700',
        marginBottom: 14,
    },
    alvoBox: {
        borderRadius: 14,
        padding: 12,
        marginBottom: 14,
        gap: 3,
    },
    quickLabel: {
        fontWeight: '700',
        marginBottom: 8,
    },
    quickRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    quickChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 14,
    },
    quickChipText: {
        fontWeight: '700',
    },
    dateTimeRow: {
        flexDirection: 'row',
        gap: 10,
    },
    googleAgendaOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 16,
        marginTop: 12,
    },
    googleAgendaIconBox: {
        width: 38,
        height: 38,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    googleAgendaTitle: {
        fontWeight: '700',
    },
    googleAgendaSubtitle: {
        marginTop: 2,
    },
    googleAgendaCheck: {
        width: 22,
        height: 22,
        borderRadius: 7,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    yearGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    yearOption: {
        width: '33.333333%',
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
    closeButton: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
});