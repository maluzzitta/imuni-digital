import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react-native';

import { colors } from '../theme/colors';
import { AgendamentoForm } from '../components/AgendamentoForm';

// Identifica qual dependente estamos visualizando.
export type DependenteSelecionado = {
    id: string;
    nome: string;
    cor: string;
};

type Props = {
    dependente: DependenteSelecionado;
    onVoltar: () => void;
    onInicio: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
    onAbrirPerfil: () => void;
    onRegistrarVacinas?: (dependenteId: string) => void;
    totalVacinas?: number;
};

const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril',
    'Maio', 'Junho', 'Julho', 'Agosto',
    'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const diasSemana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

// Compara datas sem considerar o horário.
function mesmoDia(a: Date, b: Date) {
    return (
        a.getDate() === b.getDate()
        && a.getMonth() === b.getMonth()
        && a.getFullYear() === b.getFullYear()
    );
}

export default function PerfilDependenteScreen({
    dependente,
    onVoltar,
    onInicio,
    onAbrirCalendario,
    onAbrirVacinas,
    onAbrirPerfil,
    onRegistrarVacinas,
    totalVacinas,
}: Props) {
    const [hoje] = useState(() => new Date());

    const [mesVisivel, setMesVisivel] = useState(
        () => new Date(hoje.getFullYear(), hoje.getMonth(), 1),
    );

    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);

    // BANCO (Carol): carregar os agendamentos deste dependente; os itens atuais são exemplos.
    const [eventosExemplo, setEventosExemplo] = useState(() => [
        {
            id: 'exemplo-ana',
            dependenteId: 'ana',
            vacina: 'Vacina de exemplo',
            data: new Date(
                hoje.getFullYear(),
                hoje.getMonth(),
                hoje.getDate() + 8,
            ),
        },
        {
            id: 'exemplo-jose',
            dependenteId: 'jose',
            vacina: 'Vacina de exemplo',
            data: new Date(
                hoje.getFullYear(),
                hoje.getMonth(),
                hoje.getDate() + 20,
            ),
        },
    ]);

    // O ID impede misturar pessoas que tenham o mesmo nome.
    const eventos = eventosExemplo.filter(
        evento => evento.dependenteId === dependente.id,
    );

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();

    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const quantidadeDias = new Date(ano, mes + 1, 0).getDate();

    const quantidadeCelulas = Math.ceil(
        (primeiroDiaSemana + quantidadeDias) / 7,
    ) * 7;

    // Completa as semanas com dias dos meses vizinhos.
    const dias = Array.from(
        { length: quantidadeCelulas },
        (_, indice) => new Date(
            ano,
            mes,
            indice - primeiroDiaSemana + 1,
        ),
    );

    const eventosDoDia = diaSelecionado
        ? eventos.filter(evento => mesmoDia(evento.data, diaSelecionado))
        : [];

    // As setas também permitem passar de dezembro para janeiro.
    function mudarMes(direcao: number) {
        setMesVisivel(new Date(ano, mes + direcao, 1));
        setDiaSelecionado(null);
    }

    // Ao tocar em um dia do mês vizinho, acompanha a mudança.
    function selecionarDia(data: Date) {
        setDiaSelecionado(data);
        setMesVisivel(
            new Date(data.getFullYear(), data.getMonth(), 1),
        );
    }

    return (
        <View style={styles.container}>
            {/* A aura usa a cor do dependente com transparência. */}
            <View
                pointerEvents="none"
                style={[
                    styles.background,
                    {
                        backgroundImage:
                            `radial-gradient(ellipse at 50% 100%, ` +
                            `${dependente.cor}70 0%, ` +
                            `${dependente.cor}50 50%, ` +
                            `${dependente.cor}00 95%)`,
                    },
                ]}
            />

            <SafeAreaView
                style={styles.body}
                edges={['top', 'left', 'right']}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <Pressable
                        onPress={onVoltar}
                        accessibilityRole="button"
                        accessibilityLabel="Voltar para dependentes"
                        style={styles.backButton}
                    >
                        <ArrowLeft size={22} color={colors.ink} />
                    </Pressable>

                    {/* Apresentação da pessoa selecionada. */}
                    <View style={styles.presentation}>
                        <View style={styles.presentationText}>
                            <Text style={styles.subtitle}>
                                Você está acompanhando
                            </Text>

                            <Text style={styles.name}>
                                {dependente.nome}
                            </Text>

                            <Text style={styles.slogan}>
                                Vacina em dia, saúde tranquila.
                            </Text>
                        </View>

                        <Image
                            source={require('../../assets/images/imuni-4.png')}
                            style={styles.logo}
                            resizeMode="contain"
                            accessible={false}
                        />
                    </View>

                    {/* O callback recebe o ID de quem terá o registro. */}
                    <Pressable
                        onPress={() => onRegistrarVacinas?.(dependente.id)}
                        disabled={!onRegistrarVacinas}
                        accessibilityRole="button"
                        accessibilityState={{
                            disabled: !onRegistrarVacinas,
                        }}
                        style={styles.registerCard}
                    >
                        <View style={styles.registerText}>
                            <Text style={styles.registerTitle}>
                                Adicione os registros
                            </Text>

                            <Text style={styles.registerDescription}>
                                Registre as vacinas de {dependente.nome}.
                            </Text>
                        </View>

                        <View style={styles.registerArrow}>
                            <ArrowRight size={24} color="#c03d3d" />
                        </View>
                    </Pressable>

                    <Text style={styles.sectionTitle}>
                        CALENDÁRIO DE VACINAS
                    </Text>

                    

                    <View style={styles.calendar}>
                        <View style={styles.monthHeader}>
                            <Pressable
                                onPress={() => mudarMes(-1)}
                                style={styles.monthArrow}
                                accessibilityRole="button"
                                accessibilityLabel="Mês anterior"
                            >
                                <ChevronLeft size={22} color={colors.ink} />
                            </Pressable>

                            <Text style={styles.monthTitle}>
                                {meses[mes]} {ano}
                            </Text>

                            <Pressable
                                onPress={() => mudarMes(1)}
                                style={styles.monthArrow}
                                accessibilityRole="button"
                                accessibilityLabel="Próximo mês"
                            >
                                <ChevronRight size={22} color={colors.ink} />
                            </Pressable>
                        </View>

                        <View style={styles.week}>
                            {diasSemana.map((dia, indice) => (
                                <Text key={indice} style={styles.weekDay}>
                                    {dia}
                                </Text>
                            ))}
                        </View>

                        <View style={styles.grid}>
                            {dias.map(data => {
                                const selecionado = diaSelecionado !== null
                                    && mesmoDia(data, diaSelecionado);

                                const temVacina = eventos.some(
                                    evento => mesmoDia(evento.data, data),
                                );

                                return (
                                    <Pressable
                                        key={data.getTime()}
                                        onPress={() => selecionarDia(data)}
                                        style={styles.day}
                                        accessibilityRole="button"
                                        accessibilityState={{
                                            selected: selecionado,
                                        }}
                                        accessibilityLabel={
                                            data.toLocaleDateString('pt-BR')
                                            + (temVacina ? '. Há vacina prevista' : '')
                                        }
                                    >
                                        <View
                                            style={[
                                                styles.dayCircle,
                                                selecionado && {
                                                    backgroundColor:
                                                        `${dependente.cor}30`,
                                                    borderColor: dependente.cor,
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.dayNumber,
                                                    data.getMonth() !== mes
                                                        && styles.outsideDay,
                                                ]}
                                            >
                                                {data.getDate()}
                                            </Text>
                                        </View>

                                        <View
                                            style={[
                                                styles.indicator,
                                                {
                                                    backgroundColor: temVacina
                                                        ? dependente.cor
                                                        : 'transparent',
                                                },
                                            ]}
                                        />
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>

                    {/* Exibe somente os eventos do dia escolhido. */}
                    {diaSelecionado && (
                        <View style={styles.details}>
                            <Text style={styles.monthTitle}>
                                {diaSelecionado.toLocaleDateString('pt-BR')}
                            </Text>

                            {eventosDoDia.length === 0 ? (
                                <Text style={styles.subtitle}>
                                    Nenhuma vacina prevista para este dia.
                                </Text>
                            ) : (
                                eventosDoDia.map(evento => (
                                    <View
                                        key={evento.id}
                                        style={[
                                            styles.event,
                                            { borderLeftColor: dependente.cor },
                                        ]}
                                    >
                                        <Text style={styles.monthTitle}>
                                            {evento.vacina}
                                        </Text>

                                        <Text style={styles.subtitle}>
                                            {dependente.nome}
                                        </Text>
                                    </View>
                                ))
                            )}

                            <AgendamentoForm
                                key={`${dependente.id}-${diaSelecionado.getTime()}`}
                                data={diaSelecionado}
                                pessoas={[dependente]}
                                onAdicionar={(pessoa, vacina) => {
                                    // Vincula o agendamento ao ID deste dependente.
                                    setEventosExemplo(anteriores => [
                                        ...anteriores,
                                        {
                                            id: `agendamento-${Date.now()}-${Math.random()}`,
                                            dependenteId: pessoa.id,
                                            vacina,
                                            data: new Date(diaSelecionado.getTime()),
                                        },
                                    ]);
                                }}
                            />
                        </View>
                    )}

                    {/* Total de vacinas registradas para este dependente. */}
                    <View style={styles.totalCard}>
                        <View
                            style={[
                                styles.totalBadge,
                                { backgroundColor: `${dependente.cor}25` },
                            ]}
                        >
                            <Text style={styles.totalNumber}>
                                {totalVacinas ?? '—'}
                            </Text>
                        </View>

                        <View style={styles.totalInformation}>
                            <Text style={styles.totalTitle}>
                                Vacinas registradas
                            </Text>

                            <Text style={styles.subtitle}>
                                {totalVacinas === undefined
                                    ? 'Quantidade ainda não carregada.'
                                    : `No histórico de ${dependente.nome}.`}
                            </Text>
                        </View>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f0f5eb',
    },

    body: {
        flex: 1,
    },

    background: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        left: 0,
        height: '40%',
    },

    content: {
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: 24,
    },

    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.back,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },

    presentation: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 28,
    },

    presentationText: {
        flex: 1,
    },

    subtitle: {
        color: colors.muted,
        fontSize: 14,
        lineHeight: 21,
    },

    name: {
        color: colors.ink,
        fontSize: 30,
        fontWeight: '800',
        marginTop: 6,
        marginBottom: 10,
    },

    slogan: {
        color: colors.ink,
        fontSize: 13,
        lineHeight: 20,
    },

    logo: {
        width: 76,
        height: 76,
    },

    registerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        padding: 20,
        borderRadius: 24,
        backgroundColor: '#FBE8E5',
        borderWidth: 1,
        borderColor: '#E9B9B4',
        marginBottom: 28,
    },

    registerText: {
        flex: 1,
    },

    registerTitle: {
        color: '#8C3535',
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 6,
    },

    registerDescription: {
        color: '#755E5B',
        fontSize: 14,
        lineHeight: 21,
    },

    registerArrow: {
        width: 44,
        height: 44,
        borderRadius: 16,
        backgroundColor: '#FFFFFF99',
        alignItems: 'center',
        justifyContent: 'center',
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 14,
    },

    calendar: {
        padding: 14,
        borderRadius: 24,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
    },

    monthHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },

    monthArrow: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },

    monthTitle: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
    },

    week: {
        flexDirection: 'row',
        marginBottom: 8,
    },

    weekDay: {
        width: '14.285714%',
        textAlign: 'center',
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
    },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },

    day: {
        width: '14.285714%',
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },

    dayCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },

    dayNumber: {
        color: colors.ink,
        fontSize: 13,
        fontWeight: '600',
    },

    outsideDay: {
        color: colors.muted,
        opacity: 0.45,
    },

    indicator: {
        width: 16,
        height: 3,
        borderRadius: 2,
        marginTop: 3,
    },

    details: {
        marginTop: 18,
        gap: 12,
    },

    event: {
        backgroundColor: colors.back,
        borderRadius: 12,
        borderLeftWidth: 4,
        padding: 16,
        gap: 6,
    },

    exampleNote: {
        color: colors.muted,
        fontSize: 14,
        lineHeight: 21,
        marginBottom: 10,
        marginTop:3,
        marginLeft:5,
    },

    totalCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginTop: 16,
        padding: 18,
        borderRadius: 20,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
    },

    totalBadge: {
        minWidth: 56,
        minHeight: 40,
        padding: 10,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },

    totalNumber: {
        color: colors.ink,
        fontSize: 26,
        fontWeight: '700',
    },

    totalInformation: {
        flex: 1,
    },

    totalTitle: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
});
