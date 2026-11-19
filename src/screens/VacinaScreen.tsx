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
    Text,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Camera, ChevronDown, Menu, UserRound, ArrowLeft } from 'lucide-react-native';
import { capturarFotoBase64, extrairVacinasDaImagem } from '../services/ocrService';

// Importações do Firebase
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

export type RegistroVacina = {
    nome: string;
    fabricante: string;
    lote: string;
    dataAplicacao: string;
    dose: string;
};

type Props = {
    modoCadastro?: boolean;
    onVoltar?: () => void;
    onInicio: () => void;
    onAbrirCalendario: () => void;
    onAbrirDependentes: () => void;
    onAbrirPerfil: () => void;
    onEscanear?: () => void;
    onSalvar?: () => void;
    onAbrirHistorico?: () => void;
};

const doses = [
    'Dose única',
    '1ª dose',
    '2ª dose',
    '3ª dose',
    'Reforço',
    'Outra',
];

export default function VacinasScreen({
    modoCadastro = false,
    onVoltar,
    onInicio,
    onAbrirCalendario,
    onAbrirDependentes,
    onAbrirHistorico,
    onAbrirPerfil,
    onEscanear,
    onSalvar,
}: Props) {
    const { perfilAtivo } = usePerfilAtivo();

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [nome, setNome] = useState('');
    const [fabricante, setFabricante] = useState('');
    const [lote, setLote] = useState('');
    const [dataAplicacao, setDataAplicacao] = useState('');
    const [dose, setDose] = useState('');
    const [doseAberta, setDoseAberta] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [escaneando, setEscaneando] = useState(false);

    const corPerfilAtivo =
        perfilAtivo?.tipo === 'dependente' && perfilAtivo.cor
            ? perfilAtivo.cor
            : colors.primary;

    useEffect(() => {
        async function carregarNomePerfil() {
            if (perfilAtivo?.tipo === 'dependente') {
                setNomePerfil(perfilAtivo.nome.split(' ')[0]);
                return;
            }

            const userId = auth.currentUser?.uid;
            if (!userId) return;

            try {
                const userSnap = await getDoc(doc(db, 'usuarios', userId));
                if (userSnap.exists() && userSnap.data().nome) {
                    setNomePerfil(userSnap.data().nome.split(' ')[0]);
                }
            } catch (error) {
                console.error('Erro ao carregar nome do perfil:', error);
            }
        }

        carregarNomePerfil();
    }, [perfilAtivo]);

    function formatarData(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 8);
        const dataFormatada = numeros
            .replace(/^(\d{2})(\d)/, '$1/$2')
            .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
        setDataAplicacao(dataFormatada);
    }

    function escolherDose(opcao: string) {
        setDose(opcao);
        setDoseAberta(false);
    }

    async function lerComprovante(usarCamera: boolean) {
        try {
            const base64 = await capturarFotoBase64(usarCamera);
            if (!base64) return;

            setEscaneando(true);
            const vacinas = await extrairVacinasDaImagem(base64);

            if (vacinas.length === 0) {
                Alert.alert(
                    'Aviso',
                    'Não conseguimos ler os dados desse comprovante. Tente tirar outra foto mais nítida.',
                );
                return;
            }

            const v = vacinas[0];
            if (v.nome) setNome(v.nome);
            if (v.fabricante) setFabricante(v.fabricante);
            if (v.lote) setLote(v.lote);
            if (v.dataAplicacao) setDataAplicacao(v.dataAplicacao);
            if (v.dose) setDose(v.dose);

            Alert.alert(
                'Dados preenchidos!',
                'Confira as informações lidas e toque em "Salvar Vacina".',
            );
        } catch (erro: any) {
            console.error('Erro ao escanear comprovante:', erro);
            Alert.alert('Erro', erro?.message || 'Não foi possível ler o comprovante.');
        } finally {
            setEscaneando(false);
        }
    }

    function handleEscanearComprovante() {
        if (escaneando) return;
        Alert.alert('Escanear comprovante', 'Como deseja enviar a foto?', [
            { text: 'Tirar foto (Câmera)', onPress: () => lerComprovante(true) },
            { text: 'Escolher da galeria', onPress: () => lerComprovante(false) },
            { text: 'Cancelar', style: 'cancel' },
        ]);
    }

    async function enviarFormulario() {
        if (!nome || !dataAplicacao) {
            Alert.alert('Atenção', 'Preencha pelo menos o nome da vacina e a data.');
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!userId) {
            Alert.alert('Erro', 'Usuário não autenticado.');
            return;
        }

        const pacienteId = perfilAtivo?.tipo === 'dependente' ? perfilAtivo.id : userId;

        setSalvando(true);
        try {
            await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
                nome: nome.trim(),
                fabricante: fabricante.trim(),
                lote: lote.trim(),
                dataAplicacao,
                dose,
                pacienteId,
                criadoEm: new Date(),
            });

            Alert.alert('Sucesso!', `Vacina salva na carteirinha de ${nomePerfil}.`);

            setNome('');
            setFabricante('');
            setLote('');
            setDataAplicacao('');
            setDose('');

            if (onSalvar) onSalvar();
        } catch (error) {
            console.error(error);
            Alert.alert('Erro', 'Não foi possível salvar a vacina. Verifique sua conexão.');
        } finally {
            setSalvando(false);
        }
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />

                <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                    <ScrollView
                        contentContainerStyle={styles.content}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.header}>
                            {modoCadastro ? (
                                <Pressable onPress={onVoltar} style={styles.headerCircle}>
                                    <ArrowLeft size={20} color={colors.ink} />
                                </Pressable>
                            ) : (
                                <View style={styles.headerCircle}>
                                    <Menu size={20} color={colors.ink} />
                                </View>
                            )}

                            <Text style={styles.title}>Cadastrar Vacina</Text>

                            {modoCadastro ? (
                                <View style={[styles.headerCircle, { backgroundColor: 'transparent' }]} />
                            ) : (
                                <Pressable onPress={onAbrirPerfil} accessibilityRole="button" style={styles.headerCircle}>
                                    <UserRound size={20} color={colors.ink} />
                                </Pressable>
                            )}
                        </View>

                        <Text style={styles.contextTitle}>
                            NOVO REGISTRO PARA{' '}
                            <Text style={{ color: corPerfilAtivo }}>
                                {nomePerfil.toUpperCase()}
                            </Text>
                        </Text>

                        <AuthField label="NOME DA VACINA" value={nome} onChangeText={setNome} autoCapitalize="sentences" />
                        <AuthField label="FABRICANTE" value={fabricante} onChangeText={setFabricante} autoCapitalize="words" />
                        <AuthField label="LOTE" value={lote} onChangeText={setLote} autoCapitalize="characters" autoCorrect={false} />
                        <AuthField label="DATA DE APLICAÇÃO" placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10} value={dataAplicacao} onChangeText={formatarData} />

                        <View style={styles.doseField}>
                            <Text style={styles.label}>DOSE</Text>
                            <Pressable onPress={() => setDoseAberta(true)} style={styles.select}>
                                <Text style={[styles.selectText, !dose && styles.placeholder]}>{dose || 'Selecione'}</Text>
                                <ChevronDown size={20} color={colors.text} />
                            </Pressable>
                        </View>

                        <Pressable
                            onPress={onEscanear || handleEscanearComprovante}
                            disabled={escaneando}
                            style={styles.scanArea}
                        >
                            {escaneando ? (
                                <>
                                    <ActivityIndicator size="large" color={colors.primary} />
                                    <Text style={styles.scanText}>LENDO COMPROVANTE...</Text>
                                </>
                            ) : (
                                <>
                                    <Camera size={26} color={colors.text} />
                                    <Text style={styles.scanText}>ESCANEAMENTO</Text>
                                </>
                            )}
                        </Pressable>

                        <PrimaryButton
                            label={salvando ? 'Salvando...' : 'Salvar Vacina'}
                            onPress={salvando ? undefined : enviarFormulario}
                            style={styles.saveButton}
                        />
                    </ScrollView>
                </KeyboardAvoidingView>

                {!modoCadastro && (
                    <SafeAreaView edges={['bottom']}>
                        <BottomBar
                            activeTab="vacinas"
                            onNavigate={tab => {
                                if (tab === 'inicio') onInicio();
                                if (tab === 'calendario') onAbrirCalendario();
                                if (tab === 'dependentes') onAbrirDependentes();
                                if (tab === 'historico') onAbrirHistorico?.();
                            }}
                        />
                    </SafeAreaView>
                )}

                <Modal visible={doseAberta} transparent animationType="fade" onRequestClose={() => setDoseAberta(false)}>
                    <View style={styles.overlay}>
                        <Pressable style={styles.backdrop} onPress={() => setDoseAberta(false)} />
                        <View style={styles.sheet}>
                            <Text style={styles.sheetTitle}>Dose aplicada</Text>
                            <ScrollView>
                                {doses.map(opcao => (
                                    <Pressable key={opcao} onPress={() => escolherDose(opcao)} style={styles.option}>
                                        <Text style={styles.selectText}>{opcao}</Text>
                                        {dose === opcao && <Text style={styles.check}>✓</Text>}
                                    </Pressable>
                                ))}
                            </ScrollView>
                            <Pressable onPress={() => setDoseAberta(false)} style={styles.option}>
                                <Text style={styles.check}>Cancelar</Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    fill: { flex: 1 },
    background: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF', backgroundImage: ['radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)', 'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)'].join(', ') },
    content: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 16, paddingBottom: 28 },
    headerCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    contextTitle: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, marginBottom: 16 },
    doseField: { marginBottom: 20 },
    label: { color: colors.text, fontSize: 13, fontWeight: '700' },
    select: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.primary },
    selectText: { color: colors.ink, fontSize: 16 },
    placeholder: { color: colors.muted },
    scanArea: { minHeight: 140, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', gap: 12 },
    scanText: { color: colors.text, fontSize: 14, fontWeight: '700' },
    saveButton: { marginTop: 20 },
    overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#00000055' },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    sheet: { width: '100%', maxWidth: 480, maxHeight: '80%', alignSelf: 'center', padding: 24, borderRadius: 24, backgroundColor: colors.back },
    sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '700', marginBottom: 12 },
    option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
    check: { color: colors.text, fontSize: 16, fontWeight: '700' },
});