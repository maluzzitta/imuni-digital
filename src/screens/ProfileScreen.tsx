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

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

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
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <View style={styles.header}>
                        <View style={styles.headerCircle}>
                            <Menu size={20} color={colors.ink} />
                        </View>

                        <Text style={styles.headerTitle}>Seu Perfil</Text>

                        <View style={styles.headerCircle}>
                            <UserRound size={20} color={colors.ink} />
                        </View>
                    </View>

                    {carregando ? (
                        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
                    ) : (
                        <>
                            <View style={styles.identity}>
                                <View style={styles.avatar}>
                                    <Text style={styles.initials}>{gerarIniciais(usuario.nome)}</Text>
                                </View>

                                <Text style={styles.userName}>{usuario.nome}</Text>
                            </View>

                            <View style={styles.infoCard}>
                                {informacoes.map((item, index) => (
                                    <View
                                        key={item.label}
                                        style={[
                                            styles.infoRow,
                                            index < informacoes.length - 1 && styles.rowDivider,
                                        ]}
                                    >
                                        <Text style={styles.infoLabel}>{item.label}</Text>
                                        <Text style={styles.infoValue}>{item.value}</Text>
                                    </View>
                                ))}
                            </View>

                            {isFeminino && (
                                <View style={styles.gestanteBox}>
                                    <View style={styles.gestanteTextos}>
                                        <Text style={styles.gestanteTitulo}>Está gestante?</Text>
                                        <Text style={styles.gestanteSubtitulo}>
                                            Ativa recomendações do pré-natal (dTpa e VVSR) e oculta vacinas contraindicadas na gestação.
                                        </Text>
                                    </View>
                                    <Switch
                                        value={usuario.gestante}
                                        onValueChange={alternarGestanteDireto}
                                        trackColor={{ false: colors.border, true: colors.primary }}
                                        thumbColor="#FFFFFF"
                                    />
                                </View>
                            )}

                            <PrimaryButton
                                label="Editar Perfil"
                                onPress={abrirModalEdicao}
                                style={styles.editButton}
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
                    animationType="fade"
                    onRequestClose={() => setModalAberto(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={styles.overlay}
                    >
                        <Pressable style={styles.backdrop} onPress={() => setModalAberto(false)} />

                        <View style={styles.sheet}>
                            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                                <Text style={styles.sheetTitle}>Editar Perfil</Text>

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

                                <Text style={styles.fieldLabel}>SEXO</Text>
                                <View style={styles.sexoRow}>
                                    {opcoesSexo.map(opcao => (
                                        <Pressable
                                            key={opcao}
                                            onPress={() => selecionarEditSexo(opcao)}
                                            style={[
                                                styles.sexoOption,
                                                editSexo === opcao && styles.sexoSelected,
                                            ]}
                                        >
                                            <Text style={styles.sexoText}>
                                                {opcao === 'feminino' ? 'Feminino' : 'Masculino'}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>

                                {editSexo === 'feminino' && (
                                    <View style={[styles.gestanteBox, { backgroundColor: '#FFFFFF' }]}>
                                        <View style={styles.gestanteTextos}>
                                            <Text style={styles.gestanteTitulo}>Está gestante?</Text>
                                            <Text style={styles.gestanteSubtitulo}>
                                                Ativa recomendações do pré-natal (dTpa e VVSR).
                                            </Text>
                                        </View>
                                        <Switch
                                            value={editGestante}
                                            onValueChange={setEditGestante}
                                            trackColor={{ false: colors.border, true: colors.primary }}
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
                                    <Text style={styles.cancelText}>Cancelar</Text>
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

    headerTitle: {
        color: colors.ink,
        fontSize: 18,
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
        borderColor: colors.primary,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
    },

    initials: {
        color: colors.text,
        fontSize: 34,
        fontWeight: '700',
    },

    userName: {
        color: colors.ink,
        fontSize: 20,
        fontWeight: '700',
        marginTop: 14,
        textAlign: 'center',
    },

    infoCard: {
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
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

    rowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    infoLabel: {
        flexShrink: 1,
        maxWidth: '45%',
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
    },

    infoValue: {
        flex: 1,
        color: colors.ink,
        fontSize: 15,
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
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.back,
    },

    gestanteTextos: {
        flex: 1,
        gap: 4,
    },

    gestanteTitulo: {
        color: colors.ink,
        fontSize: 14,
        fontWeight: '700',
    },

    gestanteSubtitulo: {
        color: colors.muted,
        fontSize: 12,
        lineHeight: 17,
    },

    editButton: {
        marginTop: 24,
        backgroundColor: colors.primary,
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },

    overlay: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
        backgroundColor: '#00000055',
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
        backgroundColor: colors.back,
    },

    sheetTitle: {
        color: colors.ink,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 16,
    },

    fieldLabel: {
        color: colors.text,
        fontSize: 13,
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
        borderColor: colors.border,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },

    sexoSelected: {
        backgroundColor: colors.mint,
        borderColor: colors.primary,
    },

    sexoText: {
        color: colors.ink,
        fontSize: 14,
        fontWeight: '600',
    },

    cancelButton: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },

    cancelText: {
        color: colors.muted,
        fontSize: 15,
        fontWeight: '600',
    },
});