import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, Menu, UserRound } from 'lucide-react-native';

import {
    addDoc,
    collection,
    doc,
    getDocs,
    query,
    updateDoc,
    where,
} from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
};

type Dependente = {
    id: string;
    nome: string;
    iniciais: string;
    parentesco: string;
    dataNascimento: Date;
    idade: number;
    sexo: string;
    gestante: boolean;
    cor: string;
    responsavelUID: string;
};

const coresDisponiveis = [
    '#EB1515', // vermelho
    '#F7550A', // laranja 1
    '#FB9102', // laranja 2
    '#F6DB00', // amarelo
    '#7BD10C', // verde
    '#22C3BE', // azul 1
    '#1C4587', // azul 2
    '#F9A2AB', // rosa 1
    '#FC4C92', // rosa 2
    '#930099', // roxo
];
const opcoesSexo = ['masculino', 'feminino'];

function converterParaDate(valor: any): Date {
    if (valor && typeof valor.toDate === 'function') {
        return valor.toDate();
    }
    if (valor instanceof Date) {
        return valor;
    }
    if (typeof valor === 'string' && valor.includes('/')) {
        const [dia, mes, ano] = valor.split('/').map(Number);
        return new Date(ano, mes - 1, dia);
    }
    return new Date(valor);
}

function formatarDateParaBR(data: Date): string {
    if (isNaN(data.getTime())) return '';
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    return `${dia}/${mes}/${ano}`;
}

function calcularIdade(dataNascimento: Date): number {
    if (isNaN(dataNascimento.getTime())) return 0;
    const hoje = new Date();
    let idade = hoje.getFullYear() - dataNascimento.getFullYear();
    const diferencaMes = hoje.getMonth() - dataNascimento.getMonth();

    if (
        diferencaMes < 0 ||
        (diferencaMes === 0 && hoje.getDate() < dataNascimento.getDate())
    ) {
        idade--;
    }

    return Math.max(0, idade);
}

function parseDataBR(texto: string): Date | null {
    const partes = texto.split('/');
    if (partes.length !== 3) return null;

    const [dia, mes, ano] = partes.map(Number);
    if (!dia || !mes || !ano || ano < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
        return null;
    }

    const data = new Date(ano, mes - 1, dia);
    if (
        data.getFullYear() !== ano ||
        data.getMonth() !== mes - 1 ||
        data.getDate() !== dia
    ) {
        return null;
    }

    return data;
}

export default function DependentesScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirCalendario,
    onAbrirVacinas,
    onAbrirHistorico,
}: Props) {
    const { selecionarPerfil } = usePerfilAtivo();
    const { palette, fs, modalAnimationType, abrirAcessibilidade } = useAcessibilidade();

    const [dependentes, setDependentes] = useState<Dependente[]>([]);
    const [carregando, setCarregando] = useState(true);

    // Modal de opções ao clicar no card do dependente
    const [dependenteSelecionado, setDependenteSelecionado] = useState<Dependente | null>(null);

    // Modal de cadastro / edição
    const [modalFormularioAberto, setModalFormularioAberto] = useState(false);
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [nome, setNome] = useState('');
    const [parentesco, setParentesco] = useState('');
    const [dataNascimentoTexto, setDataNascimentoTexto] = useState('');
    const [sexo, setSexo] = useState('masculino');
    const [gestante, setGestante] = useState(false);
    const [corSelecionada, setCorSelecionada] = useState(coresDisponiveis[0]);
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        carregarDependentes();
    }, []);

    function formatarData(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 8);
        const dataFormatada = numeros
            .replace(/^(\d{2})(\d)/, '$1/$2')
            .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
        setDataNascimentoTexto(dataFormatada);
    }

    function selecionarSexo(opcao: string) {
        setSexo(opcao);
        if (opcao.toLowerCase() !== 'feminino') {
            setGestante(false);
        }
    }

    function abrirModalCadastro() {
        setEditandoId(null);
        setNome('');
        setParentesco('');
        setDataNascimentoTexto('');
        setSexo('masculino');
        setGestante(false);
        setCorSelecionada(coresDisponiveis[0]);
        setModalFormularioAberto(true);
    }

    function abrirModalEdicao(dep: Dependente) {
        setDependenteSelecionado(null);
        setEditandoId(dep.id);
        setNome(dep.nome);
        setParentesco(dep.parentesco);
        setDataNascimentoTexto(formatarDateParaBR(dep.dataNascimento));
        const sexoNormalizado = (dep.sexo || 'masculino').toLowerCase();
        setSexo(sexoNormalizado);
        setGestante(sexoNormalizado === 'feminino' ? Boolean(dep.gestante) : false);
        setCorSelecionada(dep.cor || coresDisponiveis[0]);
        setModalFormularioAberto(true);
    }

    function seguirParaDashboard(dep: Dependente) {
        setDependenteSelecionado(null);
        selecionarPerfil({
            tipo: 'dependente',
            id: dep.id,
            nome: dep.nome,
            dataNascimento: dep.dataNascimento,
            sexo: dep.sexo,
            cor: dep.cor,
        });
        onInicio();
    }

    async function carregarDependentes() {
        const userId = auth.currentUser?.uid;
        if (!userId) {
            setCarregando(false);
            return;
        }

        try {
            const q = query(
                collection(db, 'dependentes'),
                where('responsavelUID', '==', userId),
            );
            const snapshot = await getDocs(q);

            const lista: Dependente[] = snapshot.docs.map(docSnap => {
                const dados = docSnap.data();
                const nomeDependente = dados.nome || '';
                const dataNasc = converterParaDate(dados.dataNascimento);

                return {
                    id: docSnap.id,
                    nome: nomeDependente,
                    iniciais: nomeDependente ? nomeDependente[0].toUpperCase() : '?',
                    parentesco: dados.parentesco || '',
                    dataNascimento: dataNasc,
                    idade: calcularIdade(dataNasc),
                    sexo: dados.sexo || '',
                    gestante: Boolean(dados.gestante),
                    cor: dados.cor || coresDisponiveis[0],
                    responsavelUID: dados.responsavelUID || userId,
                };
            });

            setDependentes(lista);
        } catch (error) {
            console.error('Erro ao carregar dependentes:', error);
            Alert.alert('Erro', 'Não foi possível carregar seus dependentes.');
        } finally {
            setCarregando(false);
        }
    }

    async function salvarDependente() {
        const nomeLimpo = nome.trim();
        const parentescoLimpo = parentesco.trim().toLowerCase();
        const dataNasc = parseDataBR(dataNascimentoTexto);

        if (!nomeLimpo || !parentescoLimpo || !dataNasc || !sexo) {
            Alert.alert(
                'Atenção',
                'Preencha nome, parentesco, sexo e uma data de nascimento válida (DD/MM/AAAA).',
            );
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!userId) {
            Alert.alert('Erro', 'Usuário não autenticado.');
            return;
        }

        const gestanteFinal = sexo.toLowerCase() === 'feminino' ? gestante : false;

        setSalvando(true);
        try {
            if (editandoId) {
                await updateDoc(doc(db, 'dependentes', editandoId), {
                    cor: corSelecionada,
                    dataNascimento: dataNasc,
                    nome: nomeLimpo,
                    parentesco: parentescoLimpo,
                    sexo,
                    gestante: gestanteFinal,
                });

                setDependentes(prev =>
                    prev.map(item =>
                        item.id === editandoId
                            ? {
                                  ...item,
                                  nome: nomeLimpo,
                                  iniciais: nomeLimpo[0].toUpperCase(),
                                  parentesco: parentescoLimpo,
                                  dataNascimento: dataNasc,
                                  idade: calcularIdade(dataNasc),
                                  sexo,
                                  gestante: gestanteFinal,
                                  cor: corSelecionada,
                              }
                            : item,
                    ),
                );
            } else {
                const novoDoc = await addDoc(collection(db, 'dependentes'), {
                    cor: corSelecionada,
                    criadoEm: new Date(),
                    dataNascimento: dataNasc,
                    nome: nomeLimpo,
                    parentesco: parentescoLimpo,
                    responsavelUID: userId,
                    sexo,
                    gestante: gestanteFinal,
                });

                setDependentes(prev => [
                    ...prev,
                    {
                        id: novoDoc.id,
                        nome: nomeLimpo,
                        iniciais: nomeLimpo[0].toUpperCase(),
                        parentesco: parentescoLimpo,
                        dataNascimento: dataNasc,
                        idade: calcularIdade(dataNasc),
                        sexo,
                        gestante: gestanteFinal,
                        cor: corSelecionada,
                        responsavelUID: userId,
                    },
                ]);
            }

            setModalFormularioAberto(false);
            setEditandoId(null);
        } catch (error) {
            console.error('Erro ao salvar dependente:', error);
            Alert.alert('Erro', 'Não foi possível salvar o dependente.');
        } finally {
            setSalvando(false);
        }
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
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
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
                            Dependentes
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
                        SEUS DEPENDENTES
                    </Text>

                    {carregando ? (
                        <ActivityIndicator
                            size="large"
                            color={palette.primarySolid}
                            style={{ marginVertical: 24 }}
                        />
                    ) : dependentes.length === 0 ? (
                        <Text
                            style={[
                                styles.description,
                                {
                                    color: palette.muted,
                                    fontSize: fs(13),
                                    lineHeight: fs(19),
                                },
                            ]}
                        >
                            Nenhum dependente cadastrado.
                        </Text>
                    ) : (
                        <View style={styles.list}>
                            {dependentes.map(dependente => (
                                <Pressable
                                    key={dependente.id}
                                    accessibilityRole="button"
                                    onPress={() => setDependenteSelecionado(dependente)}
                                    accessibilityLabel={
                                        `${dependente.nome}, ${dependente.parentesco}, ` +
                                        `${dependente.idade} ${
                                            dependente.idade === 1 ? 'ano' : 'anos'
                                        }`
                                    }
                                    style={[
                                        styles.card,
                                        {
                                            borderColor: dependente.cor,
                                            borderWidth: palette.isHighContrast ? 2.5 : 1.5,
                                            backgroundColor: palette.back,
                                        },
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.avatar,
                                            { backgroundColor: `${dependente.cor}22` },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.initials,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {dependente.iniciais}
                                        </Text>
                                    </View>

                                    <View style={styles.information}>
                                        <Text
                                            style={[
                                                styles.name,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {dependente.nome}
                                        </Text>

                                        <Text
                                            style={[
                                                styles.description,
                                                {
                                                    color: palette.muted,
                                                    fontSize: fs(13),
                                                    lineHeight: fs(19),
                                                },
                                            ]}
                                        >
                                            {dependente.parentesco} • {dependente.idade}{' '}
                                            {dependente.idade === 1 ? 'ano' : 'anos'}
                                            {dependente.gestante ? ' • Gestante' : ''}
                                        </Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.colorMark,
                                            { backgroundColor: dependente.cor },
                                        ]}
                                    />

                                    <ChevronRight size={20} color={palette.muted} />
                                </Pressable>
                            ))}
                        </View>
                    )}

                    <PrimaryButton
                        label="Adicionar Dependente"
                        onPress={abrirModalCadastro}
                        style={[styles.addButton, { backgroundColor: palette.primary }]}
                    />
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                    <BottomBar
                        activeTab="dependentes"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'historico') onAbrirHistorico?.();
                            if (tab === 'calendario') onAbrirCalendario();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>

                {/* MODAL DE OPÇÕES AO CLICAR NO DEPENDENTE */}
                <Modal
                    visible={dependenteSelecionado !== null}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setDependenteSelecionado(null)}
                >
                    <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
                        <Pressable
                            style={styles.backdrop}
                            onPress={() => setDependenteSelecionado(null)}
                        />

                        {dependenteSelecionado && (
                            <View
                                style={[
                                    styles.sheet,
                                    {
                                        backgroundColor: palette.back,
                                        borderColor: palette.border,
                                        borderWidth: palette.borderWidth,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.sheetTitle,
                                        { color: palette.ink, fontSize: fs(20) },
                                    ]}
                                >
                                    {dependenteSelecionado.nome}
                                </Text>

                                <PrimaryButton
                                    label={`Seguir para o dashboard como ${dependenteSelecionado.nome.split(' ')[0]}`}
                                    onPress={() => seguirParaDashboard(dependenteSelecionado)}
                                />

                                <Pressable
                                    onPress={() => abrirModalEdicao(dependenteSelecionado)}
                                    style={[
                                        styles.secondaryActionButton,
                                        { borderColor: palette.primarySolid },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.secondaryActionText,
                                            { color: palette.ink, fontSize: fs(15) },
                                        ]}
                                    >
                                        Editar dependente
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => setDependenteSelecionado(null)}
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
                            </View>
                        )}
                    </View>
                </Modal>

                {/* MODAL DE CADASTRO E EDIÇÃO */}
                <Modal
                    visible={modalFormularioAberto}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setModalFormularioAberto(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={[styles.overlay, { backgroundColor: palette.overlay }]}
                    >
                        <Pressable
                            style={styles.backdrop}
                            onPress={() => setModalFormularioAberto(false)}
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
                        >
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="handled"
                            >
                                <Text
                                    style={[
                                        styles.sheetTitle,
                                        { color: palette.ink, fontSize: fs(20) },
                                    ]}
                                >
                                    {editandoId ? 'Editar Dependente' : 'Novo Dependente'}
                                </Text>

                                <AuthField
                                    label="NOME"
                                    value={nome}
                                    onChangeText={setNome}
                                    autoCapitalize="words"
                                />

                                <AuthField
                                    label="PARENTESCO"
                                    placeholder="Ex: filho, filha, mãe"
                                    value={parentesco}
                                    onChangeText={setParentesco}
                                    autoCapitalize="none"
                                />

                                <AuthField
                                    label="DATA DE NASCIMENTO"
                                    placeholder="DD/MM/AAAA"
                                    keyboardType="number-pad"
                                    maxLength={10}
                                    value={dataNascimentoTexto}
                                    onChangeText={formatarData}
                                />

                                <Text
                                    style={[
                                        styles.fieldLabel,
                                        { color: palette.text, fontSize: fs(13) },
                                    ]}
                                >
                                    SEXO
                                </Text>
                                <View style={styles.sexoRow}>
                                    {opcoesSexo.map(opcao => (
                                        <Pressable
                                            key={opcao}
                                            onPress={() => selecionarSexo(opcao)}
                                            style={[
                                                styles.sexoOption,
                                                {
                                                    borderColor: palette.border,
                                                    backgroundColor: palette.cardBg,
                                                },
                                                sexo === opcao && {
                                                    backgroundColor: palette.mint,
                                                    borderColor: palette.primarySolid,
                                                    borderWidth: 2,
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.sexoText,
                                                    { color: palette.ink, fontSize: fs(13) },
                                                ]}
                                            >
                                                {opcao}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                                <Text
                                    style={[
                                        styles.sexoHint,
                                        {
                                            color: palette.muted,
                                            fontSize: fs(11),
                                            lineHeight: fs(16),
                                        },
                                    ]}
                                >
                                    Solicitamos essa informação apenas para calcular as sugestões de vacinas recomendadas para o perfil.
                                </Text>

                                {sexo === 'feminino' && (
                                    <View
                                        style={[
                                            styles.gestanteBox,
                                            {
                                                borderColor: palette.border,
                                                borderWidth: palette.borderWidth,
                                                backgroundColor: palette.cardBg,
                                            },
                                        ]}
                                    >
                                        <View style={styles.gestanteTextos}>
                                            <Text
                                                style={[
                                                    styles.gestanteTitulo,
                                                    { color: palette.ink, fontSize: fs(14) },
                                                ]}
                                            >
                                                Está gestante?
                                            </Text>
                                            <Text
                                                style={[
                                                    styles.gestanteSubtitulo,
                                                    {
                                                        color: palette.muted,
                                                        fontSize: fs(11),
                                                        lineHeight: fs(16),
                                                    },
                                                ]}
                                            >
                                                Ativa vacinas do pré-natal (dTpa e VVSR) e oculta doses contraindicadas na gestação.
                                            </Text>
                                        </View>
                                        <Switch
                                            value={gestante}
                                            onValueChange={setGestante}
                                            trackColor={{
                                                false: palette.border,
                                                true: palette.primarySolid,
                                            }}
                                            thumbColor="#FFFFFF"
                                        />
                                    </View>
                                )}

                                <Text
                                    style={[
                                        styles.fieldLabel,
                                        { color: palette.text, fontSize: fs(13) },
                                    ]}
                                >
                                    COR
                                </Text>
                                <View style={styles.colorRow}>
                                    {coresDisponiveis.map(cor => (
                                        <Pressable
                                            key={cor}
                                            onPress={() => setCorSelecionada(cor)}
                                            style={[
                                                styles.colorOption,
                                                { backgroundColor: cor },
                                                corSelecionada === cor && {
                                                    borderWidth: 3,
                                                    borderColor: palette.ink,
                                                },
                                            ]}
                                        />
                                    ))}
                                </View>

                                <PrimaryButton
                                    label={
                                        salvando
                                            ? 'Salvando...'
                                            : editandoId
                                              ? 'Salvar Alterações'
                                              : 'Salvar Dependente'
                                    }
                                    onPress={salvando ? undefined : salvarDependente}
                                    style={{ marginTop: 20 }}
                                />

                                <Pressable
                                    onPress={() => setModalFormularioAberto(false)}
                                    disabled={salvando}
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
        marginBottom: 16,
    },

    list: {
        gap: 16,
    },

    card: {
        minHeight: 88,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 14,
        borderRadius: 22,
    },

    avatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },

    initials: {
        fontWeight: '700',
    },

    information: {
        flex: 1,
    },

    name: {
        fontWeight: '700',
        marginBottom: 5,
    },

    description: {},

    colorMark: {
        width: 30,
        height: 10,
        borderRadius: 5,
    },

    addButton: {
        alignSelf: 'flex-start',
        width: 'auto',
        maxWidth: '100%',
        marginTop: 24,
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
        maxWidth: 480,
        maxHeight: '85%',
        alignSelf: 'center',
        padding: 24,
        borderRadius: 24,
    },

    sheetTitle: {
        fontWeight: '700',
        marginBottom: 16,
    },

    secondaryActionButton: {
        minHeight: 48,
        borderRadius: 24,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        paddingHorizontal: 16,
    },

    secondaryActionText: {
        fontWeight: '700',
    },

    fieldLabel: {
        fontWeight: '700',
        marginTop: 8,
        marginBottom: 10,
    },

    sexoRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 6,
    },

    sexoHint: {
        marginBottom: 12,
    },

    gestanteBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 12,
        padding: 12,
        borderRadius: 14,
    },

    gestanteTextos: {
        flex: 1,
        gap: 4,
    },

    gestanteTitulo: {
        fontWeight: '700',
    },

    gestanteSubtitulo: {},

    colorRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },

    sexoOption: {
        flex: 1,
        minHeight: 40,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },

    sexoText: {
        fontWeight: '600',
    },

    colorOption: {
        width: 63,
        height: 32,
        borderRadius: 20,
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