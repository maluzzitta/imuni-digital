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

import { BottomBar } from '../components/BottomBar';
import { colors } from '../theme/colors';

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

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [vacinas, setVacinas] = useState<VacinaHistorico[]>([]);
    const [busca, setBusca] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [expandidoId, setExpandidoId] = useState<string | null>(null);

    const corPerfilAtivo =
        perfilAtivo?.tipo === 'dependente' && perfilAtivo.cor
            ? perfilAtivo.cor
            : colors.primary;

    useEffect(() => {
        async function carregarHistorico() {
            const user = auth.currentUser;
            if (!user) {
                setCarregando(false);
                return;
            }

            setCarregando(true);
            try {
                // 1. Nome do perfil ativo (dependente ou titular)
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

                // 2. Vacinas registradas no Firestore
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
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <View style={styles.headerCircle}>
                            <Menu size={20} color={colors.ink} />
                        </View>

                        <Text style={styles.title}>Histórico Vacinal</Text>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Abrir perfil"
                            onPress={onAbrirPerfil}
                            style={styles.headerCircle}
                        >
                            <UserRound size={20} color={colors.ink} />
                        </Pressable>
                    </View>

                    <Text style={styles.sectionTitle}>
                        VACINAS REGISTRADAS DE{' '}
                        <Text style={{ color: corPerfilAtivo }}>
                            {nomePerfil.toUpperCase()}
                        </Text>
                    </Text>

                    {/* Barra de filtro */}
                    <View style={styles.searchContainer}>
                        <Search size={18} color={colors.muted} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Buscar vacina, dose, lote ou data..."
                            placeholderTextColor={colors.muted}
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
                                <X size={18} color={colors.muted} />
                            </Pressable>
                        )}
                    </View>

                    {carregando ? (
                        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 32 }} />
                    ) : vacinas.length === 0 ? (
                        <View style={styles.infoCard}>
                            <View style={styles.emptyRow}>
                                <Text style={styles.emptyText}>
                                    Nenhuma vacina registrada ainda.
                                </Text>
                            </View>
                        </View>
                    ) : vacinasFiltradas.length === 0 ? (
                        <View style={styles.infoCard}>
                            <View style={styles.emptyRow}>
                                <Text style={styles.emptyText}>
                                    Nenhuma vacina encontrada para "{busca}".
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <View style={styles.list}>
                            {vacinasFiltradas.map(vacina => {
                                const aberto = expandidoId === vacina.id;

                                return (
                                    <View key={vacina.id} style={styles.infoCard}>
                                        <Pressable
                                            accessibilityRole="button"
                                            accessibilityState={{ expanded: aberto }}
                                            onPress={() => alternarCard(vacina.id)}
                                            style={styles.cardHeader}
                                        >
                                            <View style={styles.cardHeaderText}>
                                                <Text style={styles.vaccineName}>{vacina.nome}</Text>
                                                <Text style={styles.vaccineDate}>
                                                    Aplicada em {vacina.dataAplicacao}
                                                </Text>
                                            </View>

                                            {aberto ? (
                                                <ChevronUp size={20} color={colors.muted} />
                                            ) : (
                                                <ChevronDown size={20} color={colors.muted} />
                                            )}
                                        </Pressable>

                                        {aberto && (
                                            <View>
                                                <View style={styles.row}>
                                                    <Text style={styles.rowLabel}>DATA DE APLICAÇÃO</Text>
                                                    <Text style={styles.rowValue}>{vacina.dataAplicacao}</Text>
                                                </View>

                                                <View style={styles.row}>
                                                    <Text style={styles.rowLabel}>DOSE</Text>
                                                    <Text style={styles.rowValue}>{vacina.dose}</Text>
                                                </View>

                                                <View style={styles.row}>
                                                    <Text style={styles.rowLabel}>LOTE</Text>
                                                    <Text style={styles.rowValue}>{vacina.lote}</Text>
                                                </View>

                                                <View style={styles.row}>
                                                    <Text style={styles.rowLabel}>LOCAL</Text>
                                                    <Text style={styles.rowValue}>{vacina.local}</Text>
                                                </View>

                                                <View style={[styles.row, styles.lastRow]}>
                                                    <Text style={styles.rowLabel}>PRÓXIMA DOSE</Text>
                                                    <Text style={styles.rowValue}>{vacina.proximaDose}</Text>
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
        gap: 12,
        paddingTop: 16,
        paddingBottom: 32,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        flex: 1,
        textAlign: 'center',
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 12,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.inactive,
        borderRadius: 16,
        paddingHorizontal: 14,
        height: 46,
        marginBottom: 16,
    },

    searchInput: {
        flex: 1,
        color: colors.ink,
        fontSize: 14,
    },

    list: {
        gap: 14,
    },

    infoCard: {
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.inactive,
        backgroundColor: '#FFFFFF',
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
        color: colors.ink,
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },

    vaccineDate: {
        color: colors.muted,
        fontSize: 13,
    },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: '#EEF2F0',
        gap: 12,
    },

    lastRow: {
        paddingBottom: 16,
    },

    rowLabel: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '600',
    },

    rowValue: {
        color: colors.ink,
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'right',
        flexShrink: 1,
    },

    emptyRow: {
        padding: 20,
        alignItems: 'center',
    },

    emptyText: {
        color: colors.muted,
        fontSize: 14,
        textAlign: 'center',
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },
});