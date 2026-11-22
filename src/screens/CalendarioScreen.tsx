import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Menu } from 'lucide-react-native';

import { BottomBar } from '../components/BottomBar';
import { AgendamentoForm } from '../components/AgendamentoForm';
import { colors } from '../theme/colors';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirHistorico: () => void;
};

type Evento = {
    id: string;
    pessoa: string;
    vacina: string;
    data: Date;
    cor: string;
};

const meses = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
];

const diasSemana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const pessoas = [
    { id: 'usuario', nome: 'Você', cor: '#52B52A' },
    { id: 'ana', nome: 'Ana', cor: '#BD2200' },
    { id: 'jose', nome: 'José', cor: '#FFDD1C' },
];

// compara apenas o dia, o mês e o ano, ignorando o horário.
function mesmoDia(primeira: Date, segunda: Date) {
    return (
        primeira.getFullYear() === segunda.getFullYear()
        && primeira.getMonth() === segunda.getMonth()
        && primeira.getDate() === segunda.getDate()
    );
}

// calcula quantos dias existem entre duas datas.
// evita diferenças causadas por mudanças de horário de verão.
function diferencaEmDias(data: Date, referencia: Date) {
    const destino = Date.UTC(
        data.getFullYear(),
        data.getMonth(),
        data.getDate(),
    );

    const origem = Date.UTC(
        referencia.getFullYear(),
        referencia.getMonth(),
        referencia.getDate(),
    );

    // um dia possui 86.400.000 milissegundos.
    return Math.round((destino - origem) / 86400000);
}

// mostra a data no formato brasileiro: dia/mês/ano.
function formatarData(data: Date) {
    return data.toLocaleDateString('pt-BR');
}

// cria exemplos relativos ao dia em que a tela é aberta.
// estes eventos não são agendamentos reais nem recomendações médicas.
function criarEventosExemplo(hoje: Date): Evento[] {
    function daquiADias(quantidade: number) {
        return new Date(
            hoje.getFullYear(),
            hoje.getMonth(),
            hoje.getDate() + quantidade,
        );
    }

    return [
        {
            id: 'usuario-hepatite',
            pessoa: 'Você',
            vacina: 'Hepatite B',
            data: daquiADias(15),
            cor: '#52B52A',
        },
        {
            id: 'ana-hpv',
            pessoa: 'Ana',
            vacina: 'HPV',
            data: daquiADias(8),
            cor: '#BD2200',
        },
        {
            id: 'jose-dt',
            pessoa: 'José',
            vacina: 'dT',
            data: daquiADias(20),
            cor: '#FFDD1C',
        },
    ];
}

export default function CalendarioScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirHistorico,
}: Props) {
    const [hoje] = useState(() => {
        const agora = new Date();

        return new Date(
            agora.getFullYear(),
            agora.getMonth(),
            agora.getDate(),
        );
    });

    const [mesVisivel, setMesVisivel] = useState(
        () => new Date(hoje.getFullYear(), hoje.getMonth(), 1),
    );

    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [anosAbertos, setAnosAbertos] = useState(false);
    const [inicioAnos, setInicioAnos] = useState(hoje.getFullYear() - 5);
    // BANCO (Carol): carregar agendamentos salvos; por enquanto são dados de exemplo locais.
    const [eventos, setEventos] = useState(
        () => criarEventosExemplo(hoje),
    );

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();

    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const quantidadeDias = new Date(ano, mes + 1, 0).getDate();

    const quantidadeCelulas = Math.ceil(
        (primeiroDiaSemana + quantidadeDias) / 7,
    ) * 7;

    const dias = Array.from(
        { length: quantidadeCelulas },
        (_, indice) => new Date(ano, mes, indice - primeiroDiaSemana + 1),
    );

    const eventosDoDia = diaSelecionado
        ? eventos.filter(evento => mesmoDia(evento.data, diaSelecionado))
        : [];

    const proximoEvento = [...eventos]
        .filter(evento => diferencaEmDias(evento.data, hoje) >= 0)
        .sort((a, b) => a.data.getTime() - b.data.getTime())[0];

    const diasRestantes = proximoEvento
        ? diferencaEmDias(proximoEvento.data, hoje)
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
                        <View style={styles.headerCircle}>
                            <Menu size={20} color={colors.ink} />
                        </View>
                        <Text style={styles.pageTitle}>Calendário</Text>
                        <View style={{ width: 44 }} />
                    </View>

                    

                    <View style={styles.calendar}>
                        <View style={styles.monthHeader}>
                            <Pressable
                                onPress={() => mudarMes(-1)}
                                accessibilityRole="button"
                                accessibilityLabel="Mês anterior"
                                style={styles.arrowButton}
                            >
                                <ChevronLeft size={22} color={colors.ink} />
                            </Pressable>

                            <Pressable
                                onPress={abrirAnos}
                                accessibilityRole="button"
                                accessibilityLabel={`${meses[mes]} de ${ano}. Escolher ano`}
                                style={styles.monthButton}
                            >
                                <Text style={styles.monthTitle}>
                                    {meses[mes]} {ano}
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => mudarMes(1)}
                                accessibilityRole="button"
                                accessibilityLabel="Próximo mês"
                                style={styles.arrowButton}
                            >
                                <ChevronRight size={22} color={colors.ink} />
                            </Pressable>
                        </View>

                        <View style={styles.week}>
                            {diasSemana.map((dia, indice) => (
                                <Text key={indice} style={styles.weekLabel}>
                                    {dia}
                                </Text>
                            ))}
                        </View>

                        <View style={styles.grid}>
                            {dias.map(data => {
                                const selecionado = diaSelecionado !== null
                                    && mesmoDia(data, diaSelecionado);

                                const atual = mesmoDia(data, hoje);
                                const foraDoMes = data.getMonth() !== mes;

                                const eventosDaData = eventos.filter(
                                    evento => mesmoDia(evento.data, data),
                                );

                                // evita repetir o indicador da mesma cor no dia.
                                const colors = [
                                    ...new Set(
                                        eventosDaData.map(evento => evento.cor),
                                    ),
                                ];

                                return (
                                    <Pressable
                                        key={data.getTime()}
                                        onPress={() => selecionarDia(data)}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: selecionado }}
                                        accessibilityLabel={
                                            `${formatarData(data)}. ` +
                                            `${eventosDaData.length} eventos`
                                        }
                                        style={styles.dayCell}
                                    >
                                        <View
                                            style={[
                                                styles.dayCircle,
                                                atual && styles.today,
                                                selecionado && styles.selectedDay,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.dayText,
                                                    foraDoMes && styles.outsideDay,
                                                    selecionado && styles.selectedText,
                                                ]}
                                            >
                                                {data.getDate()}
                                            </Text>
                                        </View>

                                        <View style={styles.indicators}>
                                            {colors.map(cor => (
                                                <View
                                                    key={cor}
                                                    style={[
                                                        styles.indicator,
                                                        { backgroundColor: cor },
                                                    ]}
                                                />
                                            ))}
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    <View style={styles.legend}>
                        {pessoas.map(pessoa => (
                            <View key={pessoa.nome} style={styles.legendItem}>
                                <View
                                    style={[
                                        styles.indicator,
                                        { backgroundColor: pessoa.cor },
                                    ]}
                                />
                                <Text style={styles.secondaryText}>
                                    {pessoa.nome}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {diaSelecionado && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>
                                {formatarData(diaSelecionado)}
                            </Text>

                            {eventosDoDia.length === 0 ? (
                                <Text style={styles.emptyText}>
                                    Nenhuma vacina prevista para este dia.
                                </Text>
                            ) : (
                                eventosDoDia.map(evento => (
                                    <View
                                        key={evento.id}
                                        style={[
                                            styles.eventCard,
                                            { borderLeftColor: evento.cor },
                                        ]}
                                    >
                                        <Text style={styles.person}>
                                            {evento.pessoa}
                                        </Text>
                                        <Text style={styles.vaccineName}>
                                            {evento.vacina}
                                        </Text>
                                        <Text style={styles.secondaryText}>
                                            {formatarData(evento.data)}
                                        </Text>
                                    </View>
                                ))
                            )}

                            <AgendamentoForm
                                key={diaSelecionado.getTime()}
                                data={diaSelecionado}
                                pessoas={pessoas}
                                onAdicionar={(pessoa, vacina) => {
                                    // BANCO (Carol): salvar este agendamento; hoje ele existe só no estado local.
                                    setEventos(anteriores => [
                                        ...anteriores,
                                        {
                                            id: `agendamento-${Date.now()}-${Math.random()}`,
                                            pessoa: pessoa.nome,
                                            vacina,
                                            data: new Date(diaSelecionado.getTime()),
                                            cor: pessoa.cor,
                                        },
                                    ]);
                                }}
                            />
                        </View>
                    )}

                    <View style={styles.nextCard}>
                        <Text style={styles.sectionTitle}>PRÓXIMA VACINA</Text>

                        {proximoEvento ? (
                            <>
                                <Text style={styles.person}>
                                    {proximoEvento.pessoa}
                                </Text>

                                <Text style={styles.vaccineName}>
                                    {proximoEvento.vacina}
                                </Text>

                                <Text style={styles.secondaryText}>
                                    {formatarData(proximoEvento.data)}
                                    {' • '}
                                    {diasRestantes === 0
                                        ? 'Hoje'
                                        : `Em ${diasRestantes} ${
                                            diasRestantes === 1 ? 'dia' : 'dias'
                                        }`}
                                </Text>
                            </>
                        ) : (
                            <Text style={styles.emptyText}>
                                Nenhuma próxima vacina cadastrada.
                            </Text>
                        )}
                    </View>

                    <Text style={styles.explanationText}>
                        Nesta página estão localizadas suas vacinas e de seus dependentes.
                    </Text>
                </ScrollView>

                <SafeAreaView edges={['bottom']}>
                    <BottomBar
                        activeTab="calendario"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'perfil') onAbrirPerfil();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'historico') onAbrirHistorico();
                        }}
                    />
                </SafeAreaView>

                <Modal visible={anosAbertos} transparent
                    animationType="fade"
                    onRequestClose={() => setAnosAbertos(false)}
                >
                    <View style={styles.overlay}>
                        <Pressable style={styles.modalBackdrop}
                            onPress={() => setAnosAbertos(false)}
                            accessibilityRole="button"
                            accessibilityLabel="Fechar seleção de ano"
                        />

                        <View style={styles.yearSheet} accessibilityViewIsModal>
                            <Text style={styles.pageTitle}>Escolher ano</Text>

                            <View style={styles.monthHeader}>
                                <Pressable
                                    onPress={() => setInicioAnos(inicioAnos - 12)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Anos anteriores"
                                    style={styles.arrowButton}
                                >
                                    <ChevronLeft size={22} color={colors.ink} />
                                </Pressable>

                                <Text style={styles.person}>
                                    {inicioAnos}–{inicioAnos + 11}
                                </Text>

                                <Pressable onPress={() => setInicioAnos(inicioAnos + 12)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Próximos anos"
                                    style={styles.arrowButton}
                                >
                                    <ChevronRight size={22} color={colors.ink} />
                                </Pressable>
                            </View>

                            <View style={styles.grid}>
                                {Array.from({ length: 12 }, (_, i) => {
                                    const opcao = inicioAnos + i;

                                    return (
                                        <Pressable key={opcao}
                                            onPress={() => escolherAno(opcao)}
                                            accessibilityRole="button"
                                            accessibilityState={{
                                                selected: opcao === ano,
                                            }}
                                            style={[
                                                styles.yearOption,
                                                opcao === ano && styles.selectedDay,
                                            ]}
                                        >
                                            <Text style={styles.person}>{opcao}</Text>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <Pressable onPress={() => setAnosAbertos(false)}
                                accessibilityRole="button"
                                style={styles.closeButton} 
                            >
                                <Text style={styles.person}>Fechar</Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    background: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: '#FFFFFF',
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
        paddingHorizontal: 24,
        paddingBottom: 24,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16,
        paddingBottom: 24,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },

    pageTitle: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
    },

    calendar: {
        padding: 12,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.back,
    },

    monthHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginVertical: 12,
    },

    arrowButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
    },

    monthButton: {
        flex: 1,
        minHeight: 44,
        justifyContent: 'center',
    },

    monthTitle: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
        textAlign: 'center',
    },

    week: {
        flexDirection: 'row',
        marginBottom: 8,
    },

    weekLabel: {
        width: '14.285714%',
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
        textAlign: 'center',
    },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },

    dayCell: {
        width: '14.285714%',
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

    today: {
        borderColor: colors.text,
    },

    selectedDay: {
        backgroundColor: colors.primary,
    },

    dayText: {
        color: colors.ink,
        fontSize: 13,
        fontWeight: '600',
    },

    outsideDay: {
        color: colors.border,
    },

    selectedText: {
        color: colors.ink,
        fontWeight: '700',
    },

    indicators: {
        minHeight: 8,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 2,
    },

    indicator: {
        width: 17,
        height: 4,
        borderRadius: 2,
    },

    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        marginTop: 14,
    },

    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    section: {
        marginTop: 24,
    },

    sectionTitle: {
        color: colors.text,
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 12,
    },

    eventCard: {
        backgroundColor: colors.back,
        borderRadius: 16,
        borderLeftWidth: 5,
        padding: 16,
        marginBottom: 10,
        gap: 5,
    },

    person: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
    },

    vaccineName: {
        color: colors.ink,
        fontSize: 17,
        fontWeight: '700',
    },

    secondaryText: {
        color: colors.muted,
        fontSize: 12,
        lineHeight: 18,
    },

    nextCard: {
        marginTop: 24,
        padding: 18,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.back,
        gap: 6,
    },

    emptyText: {
        color: colors.muted,
        fontSize: 14,
        lineHeight: 21,
        marginBottom: 10,
        marginTop:3,
        marginLeft:5,
    },

    exampleNote: {
        color: colors.muted,
        fontSize: 11,
        marginTop: 12,
        textAlign: 'center',
    },

    overlay: {
        flex: 1,
        backgroundColor: '#00000055',
        justifyContent: 'center',
        padding: 24,
    },

    modalBackdrop: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },

    yearSheet: {
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
        backgroundColor: colors.back,
        padding: 20,
        borderRadius: 24,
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
        marginTop: 12,
    },

    explanationText: {
        color: colors.muted,
        fontSize: 13,
        marginTop:25,
        textAlign: 'center',
    },
});
