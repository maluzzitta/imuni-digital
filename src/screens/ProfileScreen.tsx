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
import { Menu, UserRound } from 'lucide-react-native';

import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
    onInicio: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
};

type DadosUsuario = {
    nome: string;
    email: string;
    nascimento: string;
    sexo: string;
    gestante: boolean;
};

const opcoesSexo = ['masculino', 'feminino'] as const;

function formatarDataFirestore(valor: any): string {
    if (!valor) return '';
    if (typeof valor === 'string') return valor;
    let dt: Date | null = null;
    if (typeof valor.toDate === 'function') dt = valor.toDate();
    else if (valor instanceof Date) dt = valor;
    if (!dt || isNaN(dt.getTime())) return '';
    const d = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${dt.getFullYear()}`;
}

function gerarIniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return 'US';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function formatarSexoExibicao(sexo: string): string {
    const s = sexo.trim().toLowerCase();
    if (s.startsWith('f')) return 'Feminino';
    if (s.startsWith('m')) return 'Masculino';
    return 'Não informado';
}

export default function ProfileScreen({
    onInicio,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirVacinas,
    onAbrirHistorico,
}: Props) {
    const { palette, fs, modalAnimationType, abrirAcessibilidade } = useAcessibilidade();

    const [carregando, setCarregando] = useState(true);
    const [usuario, setUsuario] = useState<DadosUsuario>({
        nome: 'Usuário',
        email: '',
        nascimento: '',
        sexo: '',
        gestante: false,
    });

    // Modal de edição de perfil
    const [modalAberto, setModalAberto] = useState(false);
    const [editNome, setEditNome] = useState('');
    const [editNascimento, setEditNascimento] = useState('');
    const [editSexo, setEditSexo] = useState<string>('');
    const [editGestante, setEditGestante] = useState(false);
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        async function carregarPerfil() {
            const user = auth.currentUser;
            if (!user) {
                setCarregando(false);
                return;
            }

            try {
                const snap = await getDoc(doc(db, 'usuarios', user.uid));
                if (snap.exists()) {
                    const d = snap.data();
                    setUsuario({
                        nome: d.nome || 'Usuário',
                        email: d.email || user.email || '',
                        nascimento: formatarDataFirestore(d.dataNascimento || d.nascimento),
                        sexo: (d.sexo || '').toLowerCase(),
                        gestante: Boolean(d.gestante),
                    });
                } else {
                    setUsuario(prev => ({
                        ...prev,
                        email: user.email || '',
                    }));
                }
            } catch (erro) {
                console.error('Erro ao carregar perfil:', erro);
                Alert.alert('Erro', 'Não foi possível carregar os dados do perfil.');
            } finally {
                setCarregando(false);
            }
        }

        carregarPerfil();
    }, []);

    const isFeminino = usuario.sexo.toLowerCase().startsWith('f');

    async function alternarGestanteDireto(novoValor: boolean) {
        const userId = auth.currentUser?.uid;
        if (!userId) return;

        setUsuario(prev => ({ ...prev, gestante: novoValor }));
        try {
            await updateDoc(doc(db, 'usuarios', userId), {
                gestante: novoValor,
            });
        } catch (erro) {
            console.error('Erro ao atualizar gestante:', erro);
            setUsuario(prev => ({ ...prev, gestante: !novoValor }));
            Alert.alert('Erro', 'Não foi possível atualizar o status de gestante.');
        }
    }

    function abrirModalEdicao() {
        setEditNome(usuario.nome);
        setEditNascimento(usuario.nascimento);
        const sexoAtual = usuario.sexo.toLowerCase().startsWith('f')
            ? 'feminino'
            : usuario.sexo.toLowerCase().startsWith('m')
              ? 'masculino'
              : '';
        setEditSexo(sexoAtual);
        setEditGestante(sexoAtual === 'feminino' ? usuario.gestante : false);
        setModalAberto(true);
    }

    function formatarDataInput(texto: string) {
        const digits = texto.replace(/\D/g, '').slice(0, 8);
        const formatted = digits
            .replace(/^(\d{2})(\d)/, '$1/$2')
            .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
        setEditNascimento(formatted);
    }

    function selecionarEditSexo(valor: string) {
        setEditSexo(valor);
        if (valor !== 'feminino') {
            setEditGestante(false);
        }
    }

    async function salvarEdicao() {
        const user = auth.currentUser;
        if (!user) return;

        if (!editNome.trim() || !editNascimento.trim() || !editSexo) {
            Alert.alert('Atenção', 'Preencha nome, data de nascimento e sexo.');
            return;
        }

        const gestanteFinal = editSexo === 'feminino' ? editGestante : false;

        setSalvando(true);
        try {
            await setDoc(
                doc(db, 'usuarios', user.uid),
                {
                    nome: editNome.trim(),
                    email: usuario.email || user.email || '',
                    dataNascimento: editNascimento.trim(),
                    sexo: editSexo,
                    gestante: gestanteFinal,
                },
                { merge: true },
            );

            setUsuario(prev => ({
                ...prev,
                nome: editNome.trim(),
                nascimento: editNascimento.trim(),
                sexo: editSexo,
                gestante: gestanteFinal,
            }));

            setModalAberto(false);
        } catch (erro) {
            console.error('Erro ao salvar perfil:', erro);
            Alert.alert('Erro', 'Não foi possível salvar as alterações.');
        } finally {
            setSalvando(false);
        }
    }

    const informacoes = [
        { label: 'NOME', value: usuario.nome || 'Não informado' },
        { label: 'EMAIL', value: usuario.email || 'Não informado' },
        { label: 'DATA DE NASCIMENTO', value: usuario.nascimento || 'Não informada' },
        { label: 'SEXO', value: formatarSexoExibicao(usuario.sexo) },
    ];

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

                        <Text
                            style={[
                                styles.headerTitle,
                                { color: palette.ink, fontSize: fs(18) },
                            ]}
                        >
                            Seu Perfil
                        </Text>

                        <View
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
                        </View>
                    </View>

                    {carregando ? (
                        <ActivityIndicator
                            size="large"
                            color={palette.primarySolid}
                            style={{ marginTop: 48 }}
                        />
                    ) : (
                        <>
                            <View style={styles.identity}>
                                <View
                                    style={[
                                        styles.avatar,
                                        {
                                            borderColor: palette.primarySolid,
                                            backgroundColor: palette.mint,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.initials,
                                            { color: palette.text, fontSize: fs(34) },
                                        ]}
                                    >
                                        {gerarIniciais(usuario.nome)}
                                    </Text>
                                </View>

                                <Text
                                    style={[
                                        styles.userName,
                                        { color: palette.ink, fontSize: fs(20) },
                                    ]}
                                >
                                    {usuario.nome}
                                </Text>
                            </View>

                            <View
                                style={[
                                    styles.infoCard,
                                    {
                                        backgroundColor: palette.back,
                                        borderColor: palette.border,
                                        borderWidth: palette.borderWidth,
                                    },
                                ]}
                            >
                                {informacoes.map((item, index) => (
                                    <View
                                        key={item.label}
                                        style={[
                                            styles.infoRow,
                                            index < informacoes.length - 1 && {
                                                borderBottomWidth: 1,
                                                borderBottomColor: palette.border,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.infoLabel,
                                                { color: palette.muted, fontSize: fs(12) },
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                        <Text
                                            style={[
                                                styles.infoValue,
                                                { color: palette.ink, fontSize: fs(15) },
                                            ]}
                                        >
                                            {item.value}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            {isFeminino && (
                                <View
                                    style={[
                                        styles.gestanteBox,
                                        {
                                            borderColor: palette.border,
                                            borderWidth: palette.borderWidth,
                                            backgroundColor: palette.back,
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
                                                    fontSize: fs(12),
                                                    lineHeight: fs(17),
                                                },
                                            ]}
                                        >
                                            Ativa recomendações do pré-natal (dTpa e VVSR) e oculta vacinas contraindicadas na gestação.
                                        </Text>
                                    </View>
                                    <Switch
                                        value={usuario.gestante}
                                        onValueChange={alternarGestanteDireto}
                                        trackColor={{
                                            false: palette.border,
                                            true: palette.primarySolid,
                                        }}
                                        thumbColor="#FFFFFF"
                                    />
                                </View>
                            )}

                            <PrimaryButton
                                label="Editar Perfil"
                                onPress={abrirModalEdicao}
                                style={[styles.editButton, { backgroundColor: palette.primary }]}
                            />
                        </>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                    <BottomBar
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'historico') onAbrirHistorico?.();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'calendario') onAbrirCalendario();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>

                {/* MODAL DE EDIÇÃO DE PERFIL */}
                <Modal
                    visible={modalAberto}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setModalAberto(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={[styles.overlay, { backgroundColor: palette.overlay }]}
                    >
                        <Pressable style={styles.backdrop} onPress={() => setModalAberto(false)} />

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
                            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                                <Text
                                    style={[
                                        styles.sheetTitle,
                                        { color: palette.ink, fontSize: fs(20) },
                                    ]}
                                >
                                    Editar Perfil
                                </Text>

                                <AuthField
                                    label="NOME"
                                    value={editNome}
                                    onChangeText={setEditNome}
                                    autoCapitalize="words"
                                />

                                <AuthField
                                    label="DATA DE NASCIMENTO"
                                    placeholder="DD/MM/AAAA"
                                    keyboardType="number-pad"
                                    maxLength={10}
                                    value={editNascimento}
                                    onChangeText={formatarDataInput}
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
                                            onPress={() => selecionarEditSexo(opcao)}
                                            style={[
                                                styles.sexoOption,
                                                {
                                                    borderColor: palette.border,
                                                    backgroundColor: palette.cardBg,
                                                },
                                                editSexo === opcao && {
                                                    backgroundColor: palette.mint,
                                                    borderColor: palette.primarySolid,
                                                    borderWidth: 2,
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.sexoText,
                                                    { color: palette.ink, fontSize: fs(14) },
                                                ]}
                                            >
                                                {opcao === 'feminino' ? 'Feminino' : 'Masculino'}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>

                                {editSexo === 'feminino' && (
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
                                                        fontSize: fs(12),
                                                        lineHeight: fs(17),
                                                    },
                                                ]}
                                            >
                                                Ativa recomendações do pré-natal (dTpa e VVSR).
                                            </Text>
                                        </View>
                                        <Switch
                                            value={editGestante}
                                            onValueChange={setEditGestante}
                                            trackColor={{
                                                false: palette.border,
                                                true: palette.primarySolid,
                                            }}
                                            thumbColor="#FFFFFF"
                                        />
                                    </View>
                                )}

                                <PrimaryButton
                                    label={salvando ? 'Salvando...' : 'Salvar Alterações'}
                                    onPress={salvando ? undefined : salvarEdicao}
                                    style={{ marginTop: 20 }}
                                />

                                <Pressable
                                    onPress={() => setModalAberto(false)}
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
        paddingTop: 16,
        paddingBottom: 24,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerTitle: {
        fontWeight: '700',
    },

    identity: {
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 28,
    },

    avatar: {
        width: 92,
        height: 92,
        borderRadius: 46,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },

    initials: {
        fontWeight: '700',
    },

    userName: {
        fontWeight: '700',
        marginTop: 14,
        textAlign: 'center',
    },

    infoCard: {
        borderRadius: 12,
        overflow: 'hidden',
    },

    infoRow: {
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
    },

    infoLabel: {
        flexShrink: 1,
        maxWidth: '45%',
        fontWeight: '700',
    },

    infoValue: {
        flex: 1,
        fontWeight: '600',
        textAlign: 'right',
    },

    gestanteBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 16,
        padding: 14,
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

    editButton: {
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

    fieldLabel: {
        fontWeight: '700',
        marginTop: 8,
        marginBottom: 10,
    },

    sexoRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 8,
    },

    sexoOption: {
        flex: 1,
        minHeight: 42,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },

    sexoText: {
        fontWeight: '600',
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