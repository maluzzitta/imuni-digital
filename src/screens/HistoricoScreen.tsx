import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronUp, Menu, Search, UserRound, X } from 'lucide-react-native';

import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

import { BottomBar } from '../components/BottomBar';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
};

type VacinaHistorico = {
    id: string;
    nome: string;
    dataAplicacao: string;
    dose: string;
    lote: string;
    local: string;
    proximaDose: string;
};

function formatarData(valor: any): string {
    if (!valor) return 'Não informada';
    if (typeof valor.toDate === 'function') {
        return valor.toDate().toLocaleDateString('pt-BR');
    }
    if (valor instanceof Date) {
        return valor.toLocaleDateString('pt-BR');
    }
    if (typeof valor === 'string') {
        return valor;
    }
    return 'Não informada';
}

export default function HistoricoScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirVacinas,
}: Props) {
    const { perfilAtivo } = usePerfilAtivo();
    const { palette, fs, abrirAcessibilidade } = useAcessibilidade();

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [vacinas, setVacinas] = useState<VacinaHistorico[]>([]);
    const [busca, setBusca] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [expandidoId, setExpandidoId] = useState<string | null>(null);

    const corPerfilAtivo =
        perfilAtivo?.tipo === 'dependente' && perfilAtivo.cor
            ? perfilAtivo.cor
            : palette.primarySolid;

    useEffect(() => {
        async function carregarHistorico() {
            const user = auth.currentUser;
            if (!user) {
                setCarregando(false);
                return;
            }

            setCarregando(true);
            try {
                if (perfilAtivo?.tipo === 'dependente') {
                    setNomePerfil(perfilAtivo.nome.split(' ')[0]);
                } else {
                    const userSnap = await getDoc(doc(db, 'usuarios', user.uid));
                    if (userSnap.exists()) {
                        const dados = userSnap.data();
                        if (dados.nome) {
                            setNomePerfil(dados.nome.split(' ')[0]);
                        }
                    }
                }

                const snap = await getDocs(collection(db, 'usuarios', user.uid, 'vacinas'));
                const todas = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data(),
                })) as any[];

                const filtradas = todas.filter(v =>
                    perfilAtivo?.tipo === 'dependente'
                        ? v.pacienteId === perfilAtivo.id
                        : !v.pacienteId || v.pacienteId === user.uid,
                );

                const formatadas: VacinaHistorico[] = filtradas.map(v => ({
                    id: v.id,
                    nome: v.nome || v.vacina || 'Vacina sem nome',
                    dataAplicacao: formatarData(v.dataAplicacao || v.data),
                    dose: v.dose || 'Não informada',
                    lote: v.lote || 'Não informado',
                    local: v.local || v.unidade || 'Não informado',
                    proximaDose: v.proximaDose ? formatarData(v.proximaDose) : 'Não agendada',
                }));

                setVacinas(formatadas);
            } catch (error) {
                console.error('Erro ao carregar histórico vacinal:', error);
            } finally {
                setCarregando(false);
            }
        }

        carregarHistorico();
    }, [perfilAtivo]);

    function alternarCard(id: string) {
        setExpandidoId(atual => (atual === id ? null : id));
    }

    const termo = busca.trim().toLowerCase();
    const vacinasFiltradas = termo
        ? vacinas.filter(
              v =>
                  v.nome.toLowerCase().includes(termo) ||
                  v.dose.toLowerCase().includes(termo) ||
                  v.lote.toLowerCase().includes(termo) ||
                  v.local.toLowerCase().includes(termo) ||
                  v.dataAplicacao.toLowerCase().includes(termo),
          )
        : vacinas;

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
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Abrir configurações de acessibilidade"
                            onPress={abrirAcessibilidade}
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

                        <Text style={[styles.title, { color: palette.ink, fontSize: fs(18) }]}>
                            Histórico Vacinal
                        </Text>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Abrir opções da conta"
                            onPress={onAbrirPerfil}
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
                            styles.sectionTitle,
                            { color: palette.muted, fontSize: fs(12) },
                        ]}
                    >
                        VACINAS REGISTRADAS DE{' '}
                        <Text style={{ color: corPerfilAtivo }}>
                            {nomePerfil.toUpperCase()}
                        </Text>
                    </Text>

                    {/* Barra de filtro */}
                    <View
                        style={[
                            styles.searchContainer,
                            {
                                backgroundColor: palette.cardBg,
                                borderColor: palette.isHighContrast
                                    ? palette.border
                                    : palette.inactive,
                                borderWidth: palette.borderWidth,
                            },
                        ]}
                    >
                        <Search size={18} color={palette.muted} />
                        <TextInput
                            style={[
                                styles.searchInput,
                                { color: palette.ink, fontSize: fs(14) },
                            ]}
                            placeholder="Buscar vacina, dose, lote ou data..."
                            placeholderTextColor={palette.muted}
                            value={busca}
                            onChangeText={setBusca}
                            returnKeyType="search"
                        />
                        {busca.length > 0 && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Limpar busca"
                                onPress={() => setBusca('')}
                                hitSlop={8}
                            >
                                <X size={18} color={palette.muted} />
                            </Pressable>
                        )}
                    </View>

                    {carregando ? (
                        <ActivityIndicator
                            size="large"
                            color={palette.primarySolid}
                            style={{ marginVertical: 32 }}
                        />
                    ) : vacinas.length === 0 ? (
                        <View
                            style={[
                                styles.infoCard,
                                {
                                    backgroundColor: palette.cardBg,
                                    borderColor: palette.isHighContrast
                                        ? palette.border
                                        : palette.inactive,
                                    borderWidth: palette.borderWidth,
                                },
                            ]}
                        >
                            <View style={styles.emptyRow}>
                                <Text
                                    style={[
                                        styles.emptyText,
                                        { color: palette.muted, fontSize: fs(14) },
                                    ]}
                                >
                                    Nenhuma vacina registrada ainda.
                                </Text>
                            </View>
                        </View>
                    ) : vacinasFiltradas.length === 0 ? (
                        <View
                            style={[
                                styles.infoCard,
                                {
                                    backgroundColor: palette.cardBg,
                                    borderColor: palette.isHighContrast
                                        ? palette.border
                                        : palette.inactive,
                                    borderWidth: palette.borderWidth,
                                },
                            ]}
                        >
                            <View style={styles.emptyRow}>
                                <Text
                                    style={[
                                        styles.emptyText,
                                        { color: palette.muted, fontSize: fs(14) },
                                    ]}
                                >
                                    Nenhuma vacina encontrada para "{busca}".
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.list}>
                            {vacinasFiltradas.map(vacina => {
                                const aberto = expandidoId === vacina.id;

                                return (
                                    <View
                                        key={vacina.id}
                                        style={[
                                            styles.infoCard,
                                            {
                                                backgroundColor: palette.cardBg,
                                                borderColor: palette.isHighContrast
                                                    ? palette.border
                                                    : palette.inactive,
                                                borderWidth: palette.borderWidth,
                                            },
                                        ]}
                                    >
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityState={{ expanded: aberto }}
                                            onPress={() => alternarCard(vacina.id)}
                                            style={styles.cardHeader}
                                        >
                                            <View style={styles.cardHeaderText}>
                                                <Text
                                                    style={[
                                                        styles.vaccineName,
                                                        { color: palette.ink, fontSize: fs(15) },
                                                    ]}
                                                >
                                                    {vacina.nome}
                                                </Text>
                                                <Text
                                                    style={[
                                                        styles.vaccineDate,
                                                        { color: palette.muted, fontSize: fs(13) },
                                                    ]}
                                                >
                                                    Aplicada em {vacina.dataAplicacao}
                                                </Text>
                                            </View>

                                            {aberto ? (
                                                <ChevronUp size={20} color={palette.muted} />
                                            ) : (
                                                <ChevronDown size={20} color={palette.muted} />
                                            )}
                                        </Pressable>

                                        {aberto && (
                                            <View>
                                                <View
                                                    style={[
                                                        styles.row,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.rowLabel,
                                                            { color: palette.muted, fontSize: fs(12) },
                                                        ]}
                                                    >
                                                        DATA DE APLICAÇÃO
                                                    </Text>
                                                    <Text
                                                        style={[
                                                            styles.rowValue,
                                                            { color: palette.ink, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {vacina.dataAplicacao}
                                                    </Text>
                                                </View>

                                                <View
                                                    style={[
                                                        styles.row,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.rowLabel,
                                                            { color: palette.muted, fontSize: fs(12) },
                                                        ]}
                                                    >
                                                        DOSE
                                                    </Text>
                                                    <Text
                                                        style={[
                                                            styles.rowValue,
                                                            { color: palette.ink, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {vacina.dose}
                                                    </Text>
                                                </View>

                                                <View
                                                    style={[
                                                        styles.row,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.rowLabel,
                                                            { color: palette.muted, fontSize: fs(12) },
                                                        ]}
                                                    >
                                                        LOTE
                                                    </Text>
                                                    <Text
                                                        style={[
                                                            styles.rowValue,
                                                            { color: palette.ink, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {vacina.lote}
                                                    </Text>
                                                </View>

                                                <View
                                                    style={[
                                                        styles.row,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.rowLabel,
                                                            { color: palette.muted, fontSize: fs(12) },
                                                        ]}
                                                    >
                                                        LOCAL
                                                    </Text>
                                                    <Text
                                                        style={[
                                                            styles.rowValue,
                                                            { color: palette.ink, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {vacina.local}
                                                    </Text>
                                                </View>

                                                <View
                                                    style={[
                                                        styles.row,
                                                        styles.lastRow,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.rowLabel,
                                                            { color: palette.muted, fontSize: fs(12) },
                                                        ]}
                                                    >
                                                        PRÓXIMA DOSE
                                                    </Text>
                                                    <Text
                                                        style={[
                                                            styles.rowValue,
                                                            { color: palette.ink, fontSize: fs(14) },
                                                        ]}
                                                    >
                                                        {vacina.proximaDose}
                                                    </Text>
                                                </View>
                                            </View>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                    <BottomBar
                        activeTab="historico"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'calendario') onAbrirCalendario();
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
    },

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
        gap: 12,
        paddingTop: 16,
        paddingBottom: 32,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        flex: 1,
        textAlign: 'center',
        fontWeight: '700',
    },

    sectionTitle: {
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 12,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: 16,
        paddingHorizontal: 14,
        minHeight: 46,
        marginBottom: 16,
    },

    searchInput: {
        flex: 1,
    },

    list: {
        gap: 14,
    },

    infoCard: {
        borderRadius: 18,
        overflow: 'hidden',
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 16,
        gap: 12,
    },

    cardHeaderText: {
        flex: 1,
    },

    vaccineName: {
        fontWeight: '700',
        marginBottom: 4,
    },

    vaccineDate: {},

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderTopWidth: 1,
        gap: 12,
    },

    lastRow: {
        paddingBottom: 16,
    },

    rowLabel: {
        fontWeight: '600',
    },

    rowValue: {
        fontWeight: '600',
        textAlign: 'right',
        flexShrink: 1,
    },

    emptyRow: {
        padding: 20,
        alignItems: 'center',
    },

    emptyText: {
        textAlign: 'center',
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },
});