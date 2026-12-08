import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Minus, Search } from 'lucide-react-native';

import { BottomBar } from '../components/BottomBar';
import { colors } from '../theme/colors';
import { ORIENTACOES_GERAIS_SUS, VACINAS_SUS_2026, type PublicoSus } from '../data/CalendarioSus2026';
import { AuthTabs } from '../components/AuthTabs';

type Props = {
    onVoltar: () => void;
    onInicio: () => void;
    onAbrirDependentes: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
};

const PUBLICOS_SUS = [
    { id: 'crianca', label: 'Crianças', cor: '#22C3BE' },
    { id: 'adolescente', label: 'Adolescentes', cor: '#930099' },
    { id: 'adulto', label: 'Adultos', cor: '#1C4587' },
    { id: 'idoso', label: 'Idosos', cor: '#FB9102' },
    { id: 'gestante', label: 'Gestantes', cor: '#FC4C92' },
] as const;

const FILTROS_PUBLICO = [
    { id: 'todos', label: 'Todas (21)' },
    ...PUBLICOS_SUS,
] as const;

function IndicadorCard({ aberto }: { aberto: boolean }) {
    return aberto ? (
        <Minus size={20} color={colors.text} />
    ) : (
        <Image
            source={require('../../assets/images/imuni-4.png')}
            resizeMode="contain"
            accessible={false}
            style={styles.iconeExpandir}
        />
    );
}

export default function CalendarioSusScreen({
    onVoltar,
    onInicio,
    onAbrirDependentes,
    onAbrirVacinas,
    onAbrirHistorico,
}: Props) {
    const [aba, setAba] = useState<'vacinas' | 'orientacoes'>('vacinas');
    const [publico, setPublico] = useState<'todos' | PublicoSus>('todos');
    const [busca, setBusca] = useState('');
    const [expandidoId, setExpandidoId] = useState<string | null>(null);

    const vacinasFiltradas = useMemo(() => {
        const termo = busca
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');

        return VACINAS_SUS_2026.filter(vacina => {
            const batePublico = publico === 'todos' || vacina.publicos.includes(publico);
            if (!batePublico) return false;
            if (!termo) return true;

            const textoBusca = `${vacina.nome} ${vacina.sigla} ${vacina.previne} ${vacina.faixaEtaria}`
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
            return textoBusca.includes(termo);
        });
    }, [publico, busca]);

    function alternarCard(id: string) {
        setExpandidoId(atual => (atual === id ? null : id));
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <Pressable
                            onPress={onVoltar}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar ao calendário"
                            style={styles.headerCircle}
                        >
                            <ArrowLeft size={20} color={colors.ink} />
                        </Pressable>

                        <Text style={styles.pageTitle}>Calendário do SUS 2026</Text>

                        <View style={{ width: 44 }} />
                    </View>

                    <View style={styles.banner}>
                        <Text style={styles.bannerTitle}>
                            Instrução Normativa — Ministério da Saúde
                        </Text>
                        <Text style={styles.bannerText}>
                            Consulte todas as 21 vacinas gratuitas oferecidas nas salas de vacina do SUS, esquemas recomendados e cuidados importantes.
                        </Text>
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <AuthTabs
                            value={aba === 'vacinas' ? 'login' : 'cadastro'}
                            onChange={modo => setAba(modo === 'login' ? 'vacinas' : 'orientacoes')}
                            labels={{
                                login: 'Vacinas do SUS',
                                cadastro: 'Orientações gerais',
                            }}
                        />
                    </View>

                    {aba === 'vacinas' ? (
                        <>
                            <View style={styles.searchBox}>
                                <Search size={18} color={colors.muted} />
                                <TextInput
                                    value={busca}
                                    onChangeText={setBusca}
                                    placeholder="Buscar vacina ou doença (ex: HPV, gripe, tétano)..."
                                    placeholderTextColor={colors.muted}
                                    style={styles.searchInput}
                                />
                            </View>

                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.filterRow}
                            >
                                {FILTROS_PUBLICO.map(item => (
                                    <Pressable
                                        key={item.id}
                                        onPress={() => setPublico(item.id)}
                                        style={[
                                            styles.filterChip,
                                            publico === item.id && styles.filterChipActive,
                                        ]}
                                    >
                                        {'cor' in item && (
                                            <View style={[styles.filtroPonto, { backgroundColor: item.cor }]} />
                                        )}
                                        <Text
                                            style={[
                                                styles.filterText,
                                                publico === item.id && styles.filterTextActive,
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>

                            <Text style={styles.resultCount}>
                                {vacinasFiltradas.length}{' '}
                                {vacinasFiltradas.length === 1
                                    ? 'vacina encontrada'
                                    : 'vacinas encontradas'}
                            </Text>

                            {vacinasFiltradas.length === 0 ? (
                                <Text style={styles.emptyText}>
                                    Nenhuma vacina encontrada para esse filtro.
                                </Text>
                            ) : (
                                vacinasFiltradas.map(vacina => {
                                    const aberto = expandidoId === vacina.id;
                                    const grupos = PUBLICOS_SUS.filter(grupo =>
                                        vacina.publicos.includes(grupo.id)
                                    );
                                    const corBase = grupos[0]?.cor ?? '#BBCFC5';
                                    const paradas = grupos.length > 1
                                        ? grupos.map(grupo => `${grupo.cor}A6`)
                                        : [`${corBase}A6`, `${corBase}33`];

                                    const degrade = `linear-gradient(to right, ${paradas.join(', ')})`;
                                    return (
                                        <View key={vacina.id} style={[styles.cardMoldura, { backgroundImage: degrade }]}>
                                            <View style={styles.card}>
                                            <Pressable
                                                onPress={() => alternarCard(vacina.id)}
                                                accessibilityRole="button"
                                                accessibilityState={{ expanded: aberto }}
                                                style={styles.cardTop}
                                            >
                                                <View style={styles.cardText}>
                                                    <Text style={styles.cardTitle}>{vacina.nome}</Text>
                                                    <Text style={styles.cardSummary}>{vacina.previne}</Text>

                                                    {/* <View style={styles.etiquetas}>
                                                        {PUBLICOS_SUS.filter(grupo => vacina.publicos.includes(grupo.id)).map(grupo => (
                                                            <View
                                                                key={grupo.id}
                                                                style={[styles.etiqueta, { backgroundColor: `${grupo.cor}26` }]}
                                                            >
                                                                <Text style={styles.etiquetaTexto}>{grupo.label}</Text>
                                                            </View>
                                                        ))}
                                                    </View>*/}
                                                </View>

                                                <IndicadorCard aberto={aberto} />
                                            </Pressable>

                                            {aberto && (
                                                <View style={styles.detailsBox}>
                                                    <Text style={styles.detailLabel}>Sigla e faixa etária</Text>
                                                    <Text style={styles.detailValue}>
                                                        {vacina.sigla} · {vacina.faixaEtaria}
                                                    </Text>
                                                    <Text style={styles.detailLabel}>Protege contra</Text>
                                                    <Text style={styles.detailValue}>{vacina.previne}</Text>
                                                    <Text style={styles.detailLabel}>
                                                        ESQUEMA RECOMENDADO
                                                    </Text>
                                                    <Text style={styles.detailValue}>
                                                        {vacina.esquema}
                                                    </Text>

                                                    <Text style={styles.detailLabel}>
                                                        VIA DE ADMINISTRAÇÃO
                                                    </Text>
                                                    <Text style={styles.detailValue}>
                                                        {vacina.via}
                                                    </Text>

                                                    <Text style={styles.detailLabel}>
                                                        PRECAUÇÕES E ORIENTAÇÕES
                                                    </Text>
                                                    <Text style={styles.detailValue}>
                                                        {vacina.precaucoes}
                                                    </Text>

                                                    <View style={styles.contraBox}>
                                                        <View style={styles.contraHeader}>
                                                            <Text style={styles.contraTitle}>
                                                                CONTRAINDICAÇÕES
                                                            </Text>
                                                        </View>
                                                        <Text style={styles.contraText}>
                                                            {vacina.contraindicacoes}
                                                        </Text>
                                                    </View>
                                                </View>
                                            )}
                                        </View>
                                        </View>
                                    );
                                })
                            )}
                        </>
                    ) : (
                        <View style={styles.orientacoesList}>
                            {ORIENTACOES_GERAIS_SUS.map(item => {
                                const id = `orientacao-${item.id}`;
                                const aberto = expandidoId === id;

                                return (
                                    <View key={id} style={styles.orientacaoCard}>
                                        <Pressable
                                            onPress={() => alternarCard(id)}
                                            accessibilityRole="button"
                                            accessibilityState={{ expanded: aberto }}
                                            style={styles.cardTop}
                                        >
                                            <Text style={[styles.orientacaoTitle, styles.cardText]}>
                                                {item.titulo}
                                            </Text>
                                            <IndicadorCard aberto={aberto} />
                                        </Pressable>

                                        {aberto && (
                                            <View style={styles.detailsBox}>
                                                <Text style={styles.orientacaoResumo}>{item.resumo}</Text>
                                                {item.detalhes.map((linha, indice) => (
                                                    <Text key={indice} style={styles.bulletItem}>• {linha}</Text>
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                );
                            })}

                            <Text style={styles.footnote}>
                                Fonte: Instrução Normativa do Calendário Nacional de Vacinação 2026 — Ministério da Saúde (PNI/SVSA). Em casos de condições clínicas especiais, procure orientação na UBS ou CRIE.
                            </Text>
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
                            if (tab === 'calendario') onVoltar();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: '#FFFFFF' 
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
        paddingBottom: 18,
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

    banner: {
        padding: 16,
        borderRadius: 18,
        backgroundColor: colors.back2,
        borderWidth: 1,
        borderColor: colors.primary,
        marginBottom: 16,
        gap: 6,
    },

    bannerTitle: {
        color: colors.ink,
        fontSize: 14,
        fontWeight: '700',
    },

    bannerText: {
        color: colors.text,
        fontSize: 12,
        lineHeight: 18,
    },

    tabRow: {
        flexDirection: 'row',
        backgroundColor: colors.back,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 4,
        marginBottom: 14,
        gap: 6,
    },

    tabBtn: {
        flex: 1,
        minHeight: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },

    tabBtnActive: {
        backgroundColor: colors.primary,
    },

    tabText: {
        color: colors.muted,
        fontSize: 13,
        fontWeight: '700',
    },

    tabTextActive: {
        color: colors.ink,
    },

    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        paddingHorizontal: 14,
        minHeight: 46,
        marginBottom: 12,
    },

    searchInput: {
        flex: 1,
        color: colors.ink,
        fontSize: 14,
    },

    filterRow: {
        gap: 8,
        paddingBottom: 12,
    },

    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.back,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    filterChipActive: {
        backgroundColor: colors.mint,
        borderColor: colors.primary,
    },

    filterText: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '600',
    },

    filterTextActive: {
        color: colors.ink,
        fontWeight: '700',
    },

    filtroPonto: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },

    resultCount: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 10,
    },

    emptyText: {
        color: colors.muted,
        fontSize: 14,
        textAlign: 'center',
        marginTop: 24,
    },

    cardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 44,
    },

    cardText: {
        flex: 1,
        minWidth: 0,
    },

    etiquetas: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 6,
    },

    etiqueta: {
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },

    etiquetaTexto: {
        color: colors.ink,
        fontSize: 12,
        fontWeight: '600',
    },

    iconeExpandir: {
        width: 20,
        height: 20,
    },

    siglaBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: colors.mint,
        borderWidth: 1,
        borderColor: colors.primary,
    },

    siglaText: {
        color: colors.ink,
        fontSize: 12,
        fontWeight: '700',
    },

    cardTitle: {
        color: colors.ink,
        fontSize: 15,
        fontWeight: '700',
    },

    cardSubtitle: {
        color: colors.muted,
        fontSize: 12,
        marginTop: 2,
    },

    cardSummary: {
        color: colors.text,
        fontSize: 13,
        lineHeight: 19,
    },

    detailsBox: {
        marginTop: 4,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: 6,
    },

    detailLabel: {
        color: colors.muted,
        fontSize: 11,
        fontWeight: '700',
        marginTop: 4,
    },

    detailValue: {
        color: colors.ink,
        fontSize: 13,
        lineHeight: 19,
    },

    contraBox: {
        marginTop: 8,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#FBE8E5',
        borderWidth: 1,
        borderColor: '#E9B9B4',
        gap: 4,
    },

    contraHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    contraTitle: {
        color: '#8C3535',
        fontSize: 11,
        fontWeight: '700',
    },

    contraText: {
        color: '#785653',
        fontSize: 12,
        lineHeight: 18,
    },

    orientacoesList: {
        gap: 12,
    },

    orientacaoCard: {
        backgroundColor: colors.back,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        gap: 8,
    },

    orientacaoTitle: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
    },

    orientacaoResumo: {
        color: colors.text,
        fontSize: 13,
        lineHeight: 19,
        fontWeight: '600',
    },

    bulletList: {
        gap: 6,
        marginTop: 4,
    },

    bulletItem: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 19,
    },

    footnote: {
        color: colors.muted,
        fontSize: 11,
        lineHeight: 17,
        textAlign: 'center',
        marginTop: 8,
    },

    cardMoldura: {
        borderRadius: 18,
        padding: 1.5,
        marginBottom: 12,
        backgroundColor: '#E4EEE8',
    },

    card: {
        backgroundColor: colors.white,
        borderRadius: 16.5,
        padding: 16,
        gap: 10,
    },
});