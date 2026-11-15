import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Camera, ChevronDown, Menu, UserRound, ArrowLeft } from 'lucide-react-native';

// Importações do Firebase
import { collection, addDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';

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
    modoCadastro?: boolean; // Ativa a versão especial para o pós-cadastro
    onVoltar?: () => void;  // Usado no modoCadastro para voltar ao escaneamento
    onInicio: () => void;
    onAbrirCalendario: () => void;
    onAbrirDependentes: () => void;
    onAbrirPerfil: () => void;
    onEscanear?: () => void;
    onSalvar?: () => void;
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
    onAbrirPerfil,
    onEscanear,
    onSalvar,
}: Props) {
    const [nome, setNome] = useState('');
    const [fabricante, setFabricante] = useState('');
    const [lote, setLote] = useState('');
    const [dataAplicacao, setDataAplicacao] = useState('');
    const [dose, setDose] = useState('');
    const [doseAberta, setDoseAberta] = useState(false);
    const [salvando, setSalvando] = useState(false);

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

    // Função oficial que envia a vacina para a subcoleção do usuário no Firestore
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

        setSalvando(true);
        try {
            await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
                nome: nome.trim(),
                fabricante: fabricante.trim(),
                lote: lote.trim(),
                dataAplicacao,
                dose,
                criadoEm: new Date(),
            });

            Alert.alert('Sucesso!', 'Vacina salva na sua carteirinha digital.');

            // Limpa os campos após salvar
            setNome(''); setFabricante(''); setLote(''); setDataAplicacao(''); setDose('');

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
                            {/* Adapta o cabeçalho: se for cadastro, mostra botão de Voltar. Se não, mostra o Menu */}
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

                        {/* Botão de escaneamento em destaque */}
                        <Pressable onPress={onEscanear} disabled={!onEscanear} style={styles.scanArea}>
                            <Camera size={26} color={colors.text} />
                            <Text style={styles.scanText}>ESCANEAMENTO</Text>
                        </Pressable>

                        <PrimaryButton
                            label={salvando ? "Salvando..." : "Salvar Vacina"}
                            onPress={salvando ? undefined : enviarFormulario}
                            style={styles.saveButton}
                        />
                    </ScrollView>
                </KeyboardAvoidingView>

                {/* Esconde a barra inferior se estiver no modo onboarding de cadastro */}
                {!modoCadastro && (
                    <SafeAreaView edges={['bottom']}>
                        <BottomBar
                            activeTab="vacinas"
                            onNavigate={tab => {
                                if (tab === 'inicio') onInicio();
                                if (tab === 'calendario') onAbrirCalendario();
                                if (tab === 'dependentes') onAbrirDependentes();
                                if (tab === 'perfil') onAbrirPerfil();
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

// Mantenha os seus styles intactos aqui embaixo...
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    fill: { flex: 1 },
    background: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF', backgroundImage: ['radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)', 'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)'].join(', ') },
    content: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 16, paddingBottom: 28 },
    headerCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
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