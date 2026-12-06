import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image, 
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
    Minus,
    Menu,
    Pencil,
    Search,
    UserRound,
    X,
} from 'lucide-react-native';

import { collection, doc, getDoc, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
};

type VacinaHistoricoItem = {
    id: string;
    nome: string;
    dataAplicacao: string;
    dataAplicacaoBruta: string;
    dose: string;
    doseBruta: string;
    fabricante: string;
    lote: string;
    loteBruto: string;
    local: string;
    localBruto: string;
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
    if (typeof valor === 'string' && valor.trim()) {
        return valor.trim();
    }
    return 'Não informada';
}

function normalizarDataBruta(valor: any): string {
    if (!valor) return '';
    if (typeof valor.toDate === 'function') {
        const dt = valor.toDate();
        const d = String(dt.getDate()).padStart(2, '0');
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        return `${d}/${m}/${dt.getFullYear()}`;
    }
    if (typeof valor === 'string') return valor.trim();
    return '';
}

function validarDataOpcional(texto: string): boolean {
    const limpa = texto.trim();
    if (!limpa) return true;
    const partes = limpa.split('/');
    if (partes.length !== 3) return false;
    const [dia, mes, ano] = partes.map(Number);
    if (!dia || !mes || !ano || ano < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
        return false;
    }
    const dt = new Date(ano, mes - 1, dia);
    return dt.getFullYear() === ano && dt.getMonth() === mes - 1 && dt.getDate() === dia;
}

export default function HistoricoScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirVacinas,
}: Props) {
    const { perfilAtivo } = usePerfilAtivo();
    const { palette, fs, modalAnimationType, abrirAcessibilidade } = useAcessibilidade();

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [vacinas, setVacinas] = useState<VacinaHistoricoItem[]>([]);
    const [busca, setBusca] = useState('');
    const [carregando, setCarregando] = useState(true);
    const [expandidoId, setExpandidoId] = useState<string | null>(null);

    // Estado de edição de um registro existente
    const [editando, setEditando] = useState<VacinaHistoricoItem | null>(null);
    const [editNome, setEditNome] = useState('');
    const [editData, setEditData] = useState('');
    const [editDose, setEditDose] = useState('');
    const [editFabricante, setEditFabricante] = useState('');
    const [editLote, setEditLote] = useState('');
    const [editLocal, setEditLocal] = useState('');
    const [salvandoEdicao, setSalvandoEdicao] = useState(false);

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

                const formatadas: VacinaHistoricoItem[] = filtradas.map(v => {
                    const dataBruta = normalizarDataBruta(v.dataAplicacao || v.data);
                    const doseBruta = v.dose ? String(v.dose).trim() : '';
                    const loteBruto = v.lote ? String(v.lote).trim() : '';
                    const localBruto = v.local || v.unidade ? String(v.local || v.unidade).trim() : '';

                    return {
                        id: v.id,
                        nome: v.nome || v.vacina || 'Vacina sem nome',
                        dataAplicacao: formatarData(v.dataAplicacao || v.data),
                        dataAplicacaoBruta: dataBruta,
                        dose: doseBruta || 'Não informada',
                        doseBruta,
                        fabricante: v.fabricante ? String(v.fabricante).trim() : '',
                        lote: loteBruto || 'Não informado',
                        loteBruto,
                        local: localBruto || 'Não informado',
                        localBruto,
                        proximaDose: v.proximaDose ? formatarData(v.proximaDose) : 'Não agendada',
                    };
                });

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

    function abrirEdicao(vacina: VacinaHistoricoItem) {
        setEditando(vacina);
        setEditNome(vacina.nome);
        setEditData(vacina.dataAplicacaoBruta);
        setEditDose(vacina.doseBruta);
        setEditFabricante(vacina.fabricante);
        setEditLote(vacina.loteBruto);
        setEditLocal(vacina.localBruto);
    }

    function formatarDataInput(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 8);
        const formatada = numeros
            .replace(/^(\d{2})(\d)/, '$1/$2')
            .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
        setEditData(formatada);
    }

    async function salvarEdicao() {
        const userId = auth.currentUser?.uid;
        if (!userId || !editando) return;

        const nomeLimpo = editNome.trim();
        const dataLimpa = editData.trim();
        const doseLimpa = editDose.trim();
        const fabLimpo = editFabricante.trim();
        const loteLimpo = editLote.trim();
        const localLimpo = editLocal.trim();

        if (!nomeLimpo) {
            Alert.alert('Atenção', 'Informe o nome da vacina.');
            return;
        }

        if (!validarDataOpcional(dataLimpa)) {
            Alert.alert('Atenção', 'Informe uma data válida no formato DD/MM/AAAA (ou deixe em branco).');
            return;
        }

        setSalvandoEdicao(true);
        try {
            await updateDoc(doc(db, 'usuarios', userId, 'vacinas', editando.id), {
                nome: nomeLimpo,
                dataAplicacao: dataLimpa,
                dose: doseLimpa,
                fabricante: fabLimpo,
                lote: loteLimpo,
                local: localLimpo,
            });

            setVacinas(prev =>
                prev.map(item =>
                    item.id === editando.id
                        ? {
                              ...item,
                              nome: nomeLimpo,
                              dataAplicacao: dataLimpa || 'Não informada',
                              dataAplicacaoBruta: dataLimpa,
                              dose: doseLimpa || 'Não informada',
                              doseBruta: doseLimpa,
                              fabricante: fabLimpo,
                              lote: loteLimpo || 'Não informado',
                              loteBruto: loteLimpo,
                              local: localLimpo || 'Não informado',
                              localBruto: localLimpo,
                          }
                        : item,
                ),
            );

            setEditando(null);
            Alert.alert('Atualizado!', 'Os dados da vacina foram salvos com sucesso.');
        } catch (erro) {
            console.error('Erro ao atualizar registro vacinal:', erro);
            Alert.alert('Erro', 'Não foi possível salvar as alterações.');
        } finally {
            setSalvandoEdicao(false);
        }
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
                                                borderColor: palette.isHighContrast ? palette.border : palette.primary,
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
                                                    {vacina.dataAplicacaoBruta
                                                        ? `Aplicada em ${vacina.dataAplicacao}`
                                                        : `${vacina.dose} • Data não informada`}
                                                </Text>
                                            </View>

                                            {aberto ? (
                                                <Minus size={20} color={palette.text} />
                                            ) : (
                                                <Image
                                                    source={require('../../assets/images/imuni-4.png')}
                                                    resizeMode="contain"
                                                    accessible={false}
                                                    style={{ width: 20, height: 20 }}
                                                />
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

                                                <View
                                                    style={[
                                                        styles.editActionRow,
                                                        { borderTopColor: palette.divider },
                                                    ]}
                                                >
                                                    <Pressable
                                                        onPress={() => abrirEdicao(vacina)}
                                                        accessibilityRole="button"
                                                        accessibilityLabel={`Editar ${vacina.nome}`}
                                                        style={[
                                                            styles.editButton,
                                                            {
                                                                backgroundColor: palette.mint,
                                                                borderColor: palette.primarySolid,
                                                            },
                                                        ]}
                                                    >
                                                        <Pencil size={15} color={palette.text} />
                                                        <Text
                                                            style={[
                                                                styles.editButtonText,
                                                                { color: palette.text, fontSize: fs(13) },
                                                            ]}
                                                        >
                                                            Editar registro
                                                        </Text>
                                                    </Pressable>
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

                {/* MODAL DE EDIÇÃO DO REGISTRO VACINAL */}
                <Modal
                    visible={editando !== null}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setEditando(null)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={[styles.overlay, { backgroundColor: palette.overlay }]}
                    >
                        <Pressable
                            style={styles.backdrop}
                            onPress={() => setEditando(null)}
                        />
                        <View
                            style={[
                                styles.sheet,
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
                                        styles.sheetTitle,
                                        { color: palette.ink, fontSize: fs(19) },
                                    ]}
                                >
                                    Editar registro vacinal
                                </Text>

                                <AuthField
                                    label="NOME DA VACINA"
                                    value={editNome}
                                    onChangeText={setEditNome}
                                    autoCapitalize="sentences"
                                    editable={!salvandoEdicao}
                                />

                                <AuthField
                                    label="DATA DE APLICAÇÃO"
                                    placeholder="DD/MM/AAAA"
                                    keyboardType="number-pad"
                                    maxLength={10}
                                    value={editData}
                                    onChangeText={formatarDataInput}
                                    editable={!salvandoEdicao}
                                />

                                <AuthField
                                    label="DOSE"
                                    placeholder="Ex: 1ª dose, Dose única, Reforço"
                                    value={editDose}
                                    onChangeText={setEditDose}
                                    editable={!salvandoEdicao}
                                />

                                <AuthField
                                    label="FABRICANTE"
                                    value={editFabricante}
                                    onChangeText={setEditFabricante}
                                    autoCapitalize="words"
                                    editable={!salvandoEdicao}
                                />

                                <AuthField
                                    label="LOTE"
                                    value={editLote}
                                    onChangeText={setEditLote}
                                    autoCapitalize="characters"
                                    autoCorrect={false}
                                    editable={!salvandoEdicao}
                                />

                                <AuthField
                                    label="LOCAL DE APLICAÇÃO"
                                    placeholder="Ex: UBS Central"
                                    value={editLocal}
                                    onChangeText={setEditLocal}
                                    autoCapitalize="words"
                                    editable={!salvandoEdicao}
                                />

                                <PrimaryButton
                                    label={salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
                                    onPress={salvandoEdicao ? undefined : salvarEdicao}
                                    style={{ marginTop: 12 }}
                                />

                                <Pressable
                                    onPress={() => setEditando(null)}
                                    disabled={salvandoEdicao}
                                    style={styles.cancelButton}
                                >
                                    <Text
                                        style={[
                                            styles.cancelText,
                                            { color: palette.muted, fontSize: fs(15) },
                                        ]}
                                    >
                                        Cancelar
                                    </Text>
                                </Pressable>
                            </ScrollView>
                        </View>
                    </KeyboardAvoidingView>
                </Modal>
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
    rowLabel: {
        fontWeight: '600',
    },
    rowValue: {
        fontWeight: '600',
        textAlign: 'right',
        flexShrink: 1,
    },
    editActionRow: {
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderTopWidth: 1,
    },
    editButton: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 12,
        borderWidth: 1,
    },
    editButtonText: {
        fontWeight: '700',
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
    overlay: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
    },
    backdrop: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    sheet: {
        width: '100%',
        maxWidth: 460,
        maxHeight: '85%',
        alignSelf: 'center',
        padding: 22,
        borderRadius: 24,
    },
    sheetTitle: {
        fontWeight: '700',
        marginBottom: 14,
    },
    cancelButton: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    cancelText: {
        fontWeight: '600',
    },
});