import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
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
import {
    Camera,
    ChevronDown,
    Menu,
    UserRound,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react-native';
import { capturarFotoBase64, extrairVacinasDaImagem } from '../services/ocrService';

import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';
import { VACINAS_SUS_2026, type VacinaSusInfo } from '../data/CalendarioSus2026';

import { AuthField } from '../components/AuthField';
import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';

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

function normalizarBusca(texto: string): string {
    return texto
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
}

function validarDataAplicacao(texto: string): boolean {
    const partes = texto.split('/');
    if (partes.length !== 3) return false;
    const [dia, mes, ano] = partes.map(Number);
    if (!dia || !mes || !ano || ano < 1900 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
        return false;
    }
    const dt = new Date(ano, mes - 1, dia);
    return dt.getFullYear() === ano && dt.getMonth() === mes - 1 && dt.getDate() === dia;
}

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
    const { palette, fs, modalAnimationType, abrirAcessibilidade } = useAcessibilidade();

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [nome, setNome] = useState('');
    const [vacinaOficialSelecionada, setVacinaOficialSelecionada] = useState<VacinaSusInfo | null>(null);
    const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
    const [preenchidoPorOcr, setPreenchidoPorOcr] = useState(false);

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
            : palette.primarySolid;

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

    const sugestoesSus = useMemo(() => {
        const termo = normalizarBusca(nome);
        if (!termo) return [];

        return VACINAS_SUS_2026.filter(vacina => {
            const texto = normalizarBusca(`${vacina.nome} ${vacina.sigla} ${vacina.previne}`);
            return texto.includes(termo);
        }).slice(0, 6);
    }, [nome]);

    function handleAlterarNome(texto: string) {
        setNome(texto);
        setPreenchidoPorOcr(false);

        if (vacinaOficialSelecionada && texto.trim() !== vacinaOficialSelecionada.nome) {
            setVacinaOficialSelecionada(null);
        }

        setMostrarSugestoes(texto.trim().length > 0);
    }

    function selecionarSugestaoSus(vacina: VacinaSusInfo) {
        setNome(vacina.nome);
        setVacinaOficialSelecionada(vacina);
        setPreenchidoPorOcr(false);
        setMostrarSugestoes(false);
        Keyboard.dismiss();
    }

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
            if (v.nome) {
                setNome(v.nome);
                setVacinaOficialSelecionada(null);
                setPreenchidoPorOcr(true);
                setMostrarSugestoes(false);
            }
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
        const nomeLimpo = nome.trim();
        const dataLimpa = dataAplicacao.trim();

        if (!nomeLimpo || !dataLimpa) {
            Alert.alert('Atenção', 'Preencha pelo menos o nome da vacina e a data.');
            return;
        }

        if (!validarDataAplicacao(dataLimpa)) {
            Alert.alert('Atenção', 'Informe uma data de aplicação válida (DD/MM/AAAA).');
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!userId) {
            Alert.alert('Erro', 'Usuário não autenticado.');
            return;
        }

        const pacienteId = perfilAtivo?.tipo === 'dependente' ? perfilAtivo.id : userId;
        const ehOficialSus = vacinaOficialSelecionada !== null;
        const origemNome = ehOficialSus
            ? 'sus'
            : preenchidoPorOcr
              ? 'ocr'
              : 'personalizada';

        setSalvando(true);
        try {
            await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
                nome: nomeLimpo,
                fabricante: fabricante.trim(),
                lote: lote.trim(),
                dataAplicacao: dataLimpa,
                dose,
                pacienteId,
                status: 'tomada',
                origemRegistro: preenchidoPorOcr ? 'ocr' : 'manual',
                origemNome,
                vacinaOficialSus: ehOficialSus ? true : preenchidoPorOcr ? null : false,
                vacinaSusId: ehOficialSus ? vacinaOficialSelecionada.id : null,
                codigoSus: ehOficialSus ? vacinaOficialSelecionada.codigoMotor : null,
                criadoEm: new Date(),
            });

            Alert.alert('Sucesso!', `Vacina salva na carteirinha de ${nomePerfil}.`);

            setNome('');
            setVacinaOficialSelecionada(null);
            setPreenchidoPorOcr(false);
            setMostrarSugestoes(false);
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
                            {modoCadastro ? (
                                <Pressable
                                    onPress={onVoltar}
                                    accessibilityRole="button"
                                    accessibilityLabel="Voltar"
                                    style={[
                                        styles.headerCircle,
                                        {
                                            backgroundColor: palette.white,
                                            borderColor: palette.border,
                                            borderWidth: palette.isHighContrast ? 2 : 0,
                                        },
                                    ]}
                                >
                                    <ArrowLeft size={20} color={palette.ink} />
                                </Pressable>
                            ) : (
                                <Pressable
                                    onPress={abrirAcessibilidade}
                                    accessibilityRole="button"
                                    accessibilityLabel="Abrir configurações de acessibilidade"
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
                            )}

                            <Text style={[styles.title, { color: palette.ink, fontSize: fs(18) }]}>
                                Cadastrar Vacina
                            </Text>

                            {modoCadastro ? (
                                <View style={[styles.headerCircle, { backgroundColor: 'transparent' }]} />
                            ) : (
                                <Pressable
                                    onPress={onAbrirPerfil}
                                    accessibilityRole="button"
                                    accessibilityLabel="Abrir opções da conta"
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
                            )}
                        </View>

                        <Text
                            style={[
                                styles.contextTitle,
                                { color: palette.muted, fontSize: fs(12) },
                            ]}
                        >
                            NOVO REGISTRO PARA{' '}
                            <Text style={{ color: corPerfilAtivo }}>
                                {nomePerfil.toUpperCase()}
                            </Text>
                        </Text>

                        {/* Campo com sugestões do Calendário do SUS e suporte a nome livre */}
                        <View style={styles.autocompleteWrapper}>
                            <AuthField
                                label="NOME DA VACINA"
                                placeholder="Digite para buscar no SUS ou informe outra vacina"
                                value={nome}
                                onChangeText={handleAlterarNome}
                                onFocus={() => {
                                    if (nome.trim().length > 0 && !vacinaOficialSelecionada) {
                                        setMostrarSugestoes(true);
                                    }
                                }}
                                autoCapitalize="sentences"
                            />

                            {mostrarSugestoes && nome.trim().length > 0 && (
                                <View
                                    style={[
                                        styles.suggestionsBox,
                                        {
                                            borderColor: palette.border,
                                            borderWidth: palette.borderWidth,
                                            backgroundColor: palette.back,
                                        },
                                    ]}
                                >
                                    {sugestoesSus.length > 0 ? (
                                        <>
                                            <Text
                                                style={[
                                                    styles.suggestionsHeader,
                                                    { color: palette.muted, fontSize: fs(11) },
                                                ]}
                                            >
                                                SUGESTÕES DO CALENDÁRIO DO SUS
                                            </Text>
                                            {sugestoesSus.map((item, idx) => (
                                                <Pressable
                                                    key={item.id}
                                                    onPress={() => selecionarSugestaoSus(item)}
                                                    style={({ pressed }) => [
                                                        styles.suggestionItem,
                                                        idx < sugestoesSus.length - 1 && {
                                                            borderBottomWidth: 1,
                                                            borderBottomColor: palette.border,
                                                        },
                                                        pressed && { backgroundColor: palette.mint },
                                                    ]}
                                                >
                                                    <View
                                                        style={[
                                                            styles.siglaPill,
                                                            {
                                                                backgroundColor: palette.mint,
                                                                borderColor: palette.primarySolid,
                                                            },
                                                        ]}
                                                    >
                                                        <Text
                                                            style={[
                                                                styles.siglaPillText,
                                                                { color: palette.text, fontSize: fs(11) },
                                                            ]}
                                                        >
                                                            {item.sigla}
                                                        </Text>
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text
                                                            style={[
                                                                styles.suggestionName,
                                                                { color: palette.ink, fontSize: fs(14) },
                                                            ]}
                                                        >
                                                            {item.nome}
                                                        </Text>
                                                        <Text
                                                            style={[
                                                                styles.suggestionMeta,
                                                                { color: palette.muted, fontSize: fs(11) },
                                                            ]}
                                                            numberOfLines={1}
                                                        >
                                                            {item.faixaEtaria}
                                                        </Text>
                                                    </View>
                                                </Pressable>
                                            ))}
                                        </>
                                    ) : (
                                        <View style={styles.customHintBox}>
                                            <Text
                                                style={[
                                                    styles.customHintText,
                                                    {
                                                        color: palette.muted,
                                                        fontSize: fs(12),
                                                        lineHeight: fs(18),
                                                    },
                                                ]}
                                            >
                                                Nenhuma correspondência na lista do SUS. Você pode continuar e salvar "{nome.trim()}" como vacina personalizada.
                                            </Text>
                                        </View>
                                    )}

                                    <Pressable
                                        onPress={() => {
                                            setVacinaOficialSelecionada(null);
                                            setMostrarSugestoes(false);
                                        }}
                                        style={[
                                            styles.customOptionRow,
                                            {
                                                borderTopColor: palette.border,
                                                backgroundColor: palette.isDark
                                                    ? palette.white
                                                    : '#FFFFFFA6',
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.customOptionText,
                                                { color: palette.text, fontSize: fs(12) },
                                            ]}
                                        >
                                            Usar nome digitado como vacina personalizada
                                        </Text>
                                    </Pressable>
                                </View>
                            )}

                            {nome.trim().length > 0 && !mostrarSugestoes && (
                                <View
                                    style={[
                                        styles.originBadge,
                                        vacinaOficialSelecionada
                                            ? {
                                                  backgroundColor: palette.mint,
                                                  borderWidth: palette.borderWidth,
                                                  borderColor: palette.primarySolid,
                                              }
                                            : {
                                                  backgroundColor: palette.back,
                                                  borderWidth: palette.borderWidth,
                                                  borderColor: palette.border,
                                              },
                                    ]}
                                >
                                    {vacinaOficialSelecionada && (
                                        <CheckCircle2 size={14} color={palette.text} />
                                    )}
                                    <Text
                                        style={[
                                            styles.originBadgeText,
                                            {
                                                color: vacinaOficialSelecionada
                                                    ? palette.text
                                                    : palette.muted,
                                                fontSize: fs(12),
                                            },
                                        ]}
                                    >
                                        {vacinaOficialSelecionada
                                            ? `Vacina oficial do SUS (${vacinaOficialSelecionada.sigla})`
                                            : preenchidoPorOcr
                                              ? 'Preenchido por escaneamento — você pode editar ou selecionar da lista do SUS'
                                              : 'Vacina personalizada (não vinculada ao calendário do SUS)'}
                                    </Text>
                                </View>
                            )}
                        </View>

                        <AuthField
                            label="FABRICANTE"
                            value={fabricante}
                            onChangeText={setFabricante}
                            autoCapitalize="words"
                        />
                        <AuthField
                            label="LOTE"
                            value={lote}
                            onChangeText={setLote}
                            autoCapitalize="characters"
                            autoCorrect={false}
                        />
                        <AuthField
                            label="DATA DE APLICAÇÃO"
                            placeholder="DD/MM/AAAA"
                            keyboardType="number-pad"
                            maxLength={10}
                            value={dataAplicacao}
                            onChangeText={formatarData}
                        />

                        <View style={styles.doseField}>
                            <Text
                                style={[
                                    styles.label,
                                    { color: palette.text, fontSize: fs(13) },
                                ]}
                            >
                                DOSE
                            </Text>
                            <Pressable
                                onPress={() => setDoseAberta(true)}
                                style={[
                                    styles.select,
                                    {
                                        borderBottomColor: palette.primarySolid,
                                        borderBottomWidth: palette.isHighContrast ? 2 : 1,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.selectText,
                                        {
                                            color: dose ? palette.ink : palette.muted,
                                            fontSize: fs(16),
                                        },
                                    ]}
                                >
                                    {dose || 'Selecione'}
                                </Text>
                                <ChevronDown size={20} color={palette.text} />
                            </Pressable>
                        </View>

                        <Pressable
                            onPress={onEscanear || handleEscanearComprovante}
                            disabled={escaneando}
                            style={[
                                styles.scanArea,
                                {
                                    borderColor: palette.primarySolid,
                                    borderWidth: palette.isHighContrast ? 2 : 1.5,
                                    backgroundColor: palette.mint,
                                },
                            ]}
                        >
                            {escaneando ? (
                                <>
                                    <ActivityIndicator size="large" color={palette.primarySolid} />
                                    <Text
                                        style={[
                                            styles.scanText,
                                            { color: palette.text, fontSize: fs(14) },
                                        ]}
                                    >
                                        LENDO COMPROVANTE...
                                    </Text>
                                </>
                            ) : (
                                <>
                                    <Camera size={26} color={palette.text} />
                                    <Text
                                        style={[
                                            styles.scanText,
                                            { color: palette.text, fontSize: fs(14) },
                                        ]}
                                    >
                                        ESCANEAMENTO
                                    </Text>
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

                <Modal
                    visible={doseAberta}
                    transparent
                    animationType={modalAnimationType}
                    onRequestClose={() => setDoseAberta(false)}
                >
                    <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
                        <Pressable
                            style={styles.backdrop}
                            onPress={() => setDoseAberta(false)}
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
                            <Text
                                style={[
                                    styles.sheetTitle,
                                    { color: palette.text, fontSize: fs(20) },
                                ]}
                            >
                                Dose aplicada
                            </Text>
                            <ScrollView>
                                {doses.map(opcao => (
                                    <Pressable
                                        key={opcao}
                                        onPress={() => escolherDose(opcao)}
                                        style={styles.option}
                                    >
                                        <Text
                                            style={[
                                                styles.selectText,
                                                { color: palette.ink, fontSize: fs(16) },
                                            ]}
                                        >
                                            {opcao}
                                        </Text>
                                        {dose === opcao && (
                                            <Text
                                                style={[
                                                    styles.check,
                                                    { color: palette.text, fontSize: fs(16) },
                                                ]}
                                            >
                                                ✓
                                            </Text>
                                        )}
                                    </Pressable>
                                ))}
                            </ScrollView>
                            <Pressable
                                onPress={() => setDoseAberta(false)}
                                style={styles.option}
                            >
                                <Text
                                    style={[
                                        styles.check,
                                        { color: palette.text, fontSize: fs(16) },
                                    ]}
                                >
                                    Cancelar
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    fill: { flex: 1 },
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
        paddingBottom: 28,
    },
    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { flex: 1, fontWeight: '700', textAlign: 'center' },
    contextTitle: {
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 16,
    },
    autocompleteWrapper: { marginBottom: 4 },
    suggestionsBox: {
        marginTop: -10,
        marginBottom: 16,
        borderRadius: 16,
        overflow: 'hidden',
    },
    suggestionsHeader: {
        paddingHorizontal: 14,
        paddingTop: 10,
        paddingBottom: 6,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
        paddingVertical: 11,
    },
    siglaPill: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
    },
    siglaPillText: {
        fontWeight: '700',
    },
    suggestionName: {
        fontWeight: '700',
    },
    suggestionMeta: {
        marginTop: 2,
    },
    customHintBox: {
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    customHintText: {},
    customOptionRow: {
        borderTopWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    customOptionText: {
        fontWeight: '600',
        textAlign: 'center',
    },
    originBadge: {
        marginTop: -10,
        marginBottom: 14,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    originBadgeText: {
        flex: 1,
        fontWeight: '600',
    },
    doseField: { marginBottom: 20 },
    label: { fontWeight: '700' },
    select: {
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectText: {},
    scanArea: {
        minHeight: 140,
        borderStyle: 'dashed',
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    scanText: { fontWeight: '700' },
    saveButton: { marginTop: 20 },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
    },
    backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    sheet: {
        width: '100%',
        maxWidth: 480,
        maxHeight: '80%',
        alignSelf: 'center',
        padding: 24,
        borderRadius: 24,
    },
    sheetTitle: { fontWeight: '700', marginBottom: 12 },
    option: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },
    check: { fontWeight: '700' },
});