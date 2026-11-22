import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
    SafeAreaProvider,
    SafeAreaView,
} from 'react-native-safe-area-context';
import { Camera, Check, ChevronDown, Menu } from 'lucide-react-native';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

export type DadosDependente = {
    nome: string;
    nascimento: string;
    parentesco: string;
    cor: string;
};

type Props = {
    onInicio: () => void;
    onAbrirCalendario: () => void;
    onAbrirHistorico: () => void;
    onAbrirDependentes: () => void;
    onAbrirPerfil: () => void;
    onSalvar?: (dados: DadosDependente) => void;
};

const parentescos = [
    'Filho(a)',
    'Pai/Mãe',
    'Irmão/Irmã',
    'Avô/Avó',
    'Neto(a)',
    'Sobrinho(a)',
    'Tio(a)'
];

const paleta = [
    { nome: 'Vermelho', valor: '#BD2200' },
    { nome: 'Amarelo', valor: '#FFDD1C' },
    { nome: 'Laranja', valor: '#ED8005' },
    { nome: 'Verde-agua', valor: '#13EBB5' },
    { nome: 'Azul', valor: '#058CED' },
    { nome: 'Roxo', valor: '#9365CC' },
    { nome: 'Rosa', valor: '#ED0566' }
];

export default function CadastroDependenteScreen({
    onInicio,
    onAbrirCalendario,
    onAbrirHistorico,
    onAbrirDependentes,
    onAbrirPerfil,
    onSalvar,
}: Props) {
    const [nome, setNome] = useState('');
    const [nascimento, setNascimento] = useState('');
    const [parentesco, setParentesco] = useState('');
    const [cor, setCor] = useState('');
    const [parentescoAberto, setParentescoAberto] = useState(false);

    function alterarNascimento(texto: string) {
        const numeros = texto.replace(/\D/g, '').slice(0, 8);

        setNascimento(
            numeros
                .replace(/^(\d{2})(\d)/, '$1/$2')
                .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2'),
        );
    }

    function nascimentoValido() {
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(nascimento)) {
            return false;
        }

        const [dia, mes, ano] = nascimento.split('/').map(Number);
        const data = new Date(ano, mes - 1, dia);

        return (
            ano >= 1900
            && data.getFullYear() === ano
            && data.getMonth() === mes - 1
            && data.getDate() === dia
            && data.getTime() <= Date.now()
        );
    }

    // Valida o formulário antes de entregar os dados à integração.
    function salvarCadastro() {
        if (!nome.trim() || !parentesco || !cor) {
            Alert.alert(
                'Complete o cadastro',
                'Informe o nome, o parentesco e a cor do dependente.',
            );
            return;
        }

        if (!nascimentoValido()) {
            Alert.alert(
                'Confira a data',
                'Informe uma data de nascimento válida.',
            );
            return;
        }

        // BANCO (Carol): conectar este callback à gravação do novo dependente no Firestore.
        onSalvar?.({
            nome: nome.trim(),
            nascimento,
            parentesco,
            cor
        });
    }

    const abrirRegistroManual = () => {
        Alert.alert("Registro Manual", "Formulário de digitação manual será aberto aqui.");
    };

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={styles.container}
                edges={['top', 'left', 'right']}
            >
                <View pointerEvents="none" style={styles.background} />

                <KeyboardAvoidingView
                    style={styles.fill}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={styles.content}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.header}>
                            <View style={styles.headerCircle}>
                                <Menu size={20} color={colors.ink} />
                            </View>

                            <Text style={styles.title}>Novo Dependente</Text>

                            <View style={{ width: 44 }} />
                        </View>

                        <AuthField
                            label="NOME COMPLETO"
                            value={nome}
                            onChangeText={setNome}
                            autoCapitalize="words"
                        />

                        <AuthField
                            label="DATA DE NASCIMENTO"
                            placeholder="DD/MM/AAAA"
                            keyboardType="number-pad"
                            maxLength={10}
                            value={nascimento}
                            onChangeText={alterarNascimento}
                        />

                        <Text style={styles.label}>PARENTESCO</Text>

                        <Pressable
                            onPress={() => setParentescoAberto(true)}
                            accessibilityRole="button"
                            accessibilityLabel={
                                `Parentesco: ${parentesco || 'Selecione'}`
                            }
                            accessibilityState={{ expanded: parentescoAberto }}
                            style={styles.select}
                        >
                            <Text
                                style={[
                                    styles.selectText,
                                    !parentesco && styles.placeholder,
                                ]}
                            >
                                {parentesco || 'Selecione'}
                            </Text>

                            <ChevronDown size={20} color={colors.text} />
                        </Pressable>

                        {/* A cor escolhida identificará a pessoa no aplicativo. */}
                        <Text style={styles.label}>COR DO DEPENDENTE</Text>

                        <Text style={styles.colorHint}>
                            Escolha uma cor para identificar essa pessoa.
                        </Text>

                        <View style={styles.palette}>
                            {paleta.map(opcao => (
                                <Pressable
                                    key={opcao.valor}
                                    onPress={() => setCor(opcao.valor)}
                                    accessibilityRole="radio"
                                    accessibilityLabel={opcao.nome}
                                    accessibilityState={{
                                        checked: cor === opcao.valor,
                                    }}
                                    style={[
                                        styles.colorOption,
                                        cor === opcao.valor
                                            && styles.selectedColor,
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.colorCircle,
                                            { backgroundColor: opcao.valor },
                                        ]}
                                    >
                                        {cor === opcao.valor && (
                                            <View style={styles.checkBackground}>
                                                <Check
                                                    size={16}
                                                    color={colors.ink}
                                                />
                                            </View>
                                        )}
                                    </View>
                                </Pressable>
                            ))}
                        </View>

                        <View style={styles.photoArea}>
                            <Camera size={26} color={colors.text} />

                            <Text style={styles.photoLabel}>
                                ESCANEAR CADERNETA
                            </Text>
                        </View>

                        <Pressable style={styles.manualButton} onPress={abrirRegistroManual}>
                            <Text style={styles.manualButtonText}>Ou insira os dados manualmente</Text>
                        </Pressable>

                        <PrimaryButton
                            label="Salvar Cadastro"
                            onPress={onSalvar ? salvarCadastro : undefined}
                            style={styles.saveButton}
                        />
                    </ScrollView>
                </KeyboardAvoidingView>

                <SafeAreaView edges={['bottom']}>
                    <BottomBar
                        activeTab="dependentes"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'calendario') onAbrirCalendario();
                            if (tab === 'historico') onAbrirHistorico();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'perfil') onAbrirPerfil();
                        }}
                    />
                </SafeAreaView>

                {/* Lista de opções de parentesco. */}
                <Modal
                    visible={parentescoAberto}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setParentescoAberto(false)}
                >
                    <View style={styles.overlay}>
                        <Pressable
                            style={styles.backdrop}
                            onPress={() => setParentescoAberto(false)}
                            accessibilityRole="button"
                            accessibilityLabel="Fechar seleção de parentesco"
                        />

                        <View style={styles.sheet} accessibilityViewIsModal>
                            <Text style={styles.sheetTitle}>Parentesco</Text>

                            <ScrollView>
                                {parentescos.map(opcao => (
                                    <Pressable
                                        key={opcao}
                                        accessibilityRole="radio"
                                        accessibilityState={{
                                            checked: parentesco === opcao,
                                        }}
                                        onPress={() => {
                                            setParentesco(opcao);
                                            setParentescoAberto(false);
                                        }}
                                        style={styles.option}
                                    >
                                        <Text style={styles.selectText}>
                                            {opcao}
                                        </Text>

                                        {parentesco === opcao && (
                                            <Check
                                                size={20}
                                                color={colors.text}
                                            />
                                        )}
                                    </Pressable>
                                ))}
                            </ScrollView>

                            <Pressable
                                onPress={() => setParentescoAberto(false)}
                                accessibilityRole="button"
                                style={styles.option}
                            >
                                <Text style={styles.label}>Cancelar</Text>
                            </Pressable>
                        </View>
                    </View>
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

    fill: {
        flex: 1,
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
        gap: 10,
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

    title: {
        flex: 1,
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'center',
    },

    photoArea: {
        height: 145,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.primary,
        borderRadius: 12,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        marginBottom: 24,
        overflow: 'hidden',
    },

    photo: {
        width: '100%',
        height: '100%',
    },

    photoLabel: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '700',
    },

    photoHint: {
        color: colors.muted,
        fontSize: 12,
        marginTop: -12,
        marginBottom: 20,
    },

    label: {
        color: colors.text,
        fontSize: 13,
        fontWeight: '700',
    },

    select: {
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: colors.primary,
        marginBottom: 24,
    },

    selectText: {
        color: colors.ink,
        fontSize: 16,
    },

    placeholder: {
        color: colors.muted,
    },

    colorHint: {
        color: colors.muted,
        fontSize: 12,
        lineHeight: 18,
        marginTop: 6,
    },

    palette: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 12,
        marginBottom: 24,
    },

    colorOption: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
    },

    selectedColor: {
        borderColor: colors.ink,
    },

    colorCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },

    checkBackground: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },

    saveButton: {
        marginTop: 24,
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
        maxHeight: '80%',
        alignSelf: 'center',
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.back,
    },

    sheetTitle: {
        color: colors.text,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 12,
    },

    option: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },

    manualButton: {
        marginTop: 0,
        paddingVertical: 12,
        alignItems: 'center',
    },

    manualButtonText: {
        color: '#1E5F46',
        fontSize: 15,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
});
