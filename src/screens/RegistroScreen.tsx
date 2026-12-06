import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Check, ChevronRight, ClipboardCheck, PenLine } from 'lucide-react-native';

import { addDoc, collection, doc, getDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';
import { capturarFotoBase64, extrairVacinasDaImagem } from '../services/ocrService';
import {
  gerarChecklistHistoricoSugerido,
  type ItemChecklistVacinal,
  type PerfilCalculo,
  type VacinaHistorico,
} from '../services/motorVacinas';

import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  origemCadastro?: boolean;
  registrouManual?: boolean;
  onVoltar: () => void;
  onIrParaDashboard: (mostrarConvite: boolean) => void;
  onConcluirCadastro?: (registrouVacinas: boolean) => void;
  onAbrirRegistroManual: () => void;
};

type GrupoVacinaChecklist = {
  codigo: string;
  sigla: string;
  nome: string;
  motivo: string;
  itens: ItemChecklistVacinal[];
};

function normalizarDataFirestore(valor: any): string {
  if (!valor) return '';
  if (typeof valor === 'string') return valor.trim();
  let dt: Date | null = null;
  if (typeof valor.toDate === 'function') dt = valor.toDate();
  else if (valor instanceof Date) dt = valor;
  if (!dt || isNaN(dt.getTime())) return '';
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${dt.getFullYear()}`;
}

export default function RegistroScreen({
  origemCadastro = false,
  registrouManual = false,
  onVoltar,
  onIrParaDashboard,
  onConcluirCadastro,
  onAbrirRegistroManual,
}: Props) {
  const { perfilAtivo } = usePerfilAtivo();
  const { palette, fs } = useAcessibilidade();

  const [usuarioLogado, setUsuarioLogado] = useState<any>(auth.currentUser);
  const [nomePerfil, setNomePerfil] = useState('');
  const [perfilCalculo, setPerfilCalculo] = useState<PerfilCalculo | null>(null);
  const [historicoExistente, setHistoricoExistente] = useState<VacinaHistorico[]>([]);
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(true);
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);

  // Todas as opções começam desmarcadas — o usuário seleciona apenas o que efetivamente tomou
  const [selecionadas, setSelecionadas] = useState<Record<string, boolean>>({});
  const [salvandoChecklist, setSalvandoChecklist] = useState(false);

  // Estado do escaneamento por OCR (preservado)
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [carregandoOcr, setCarregandoOcr] = useState(false);
  const [quantidadeSalva, setQuantidadeSalva] = useState(0);
  const [registrouAlgumaVacina, setRegistrouAlgumaVacina] = useState(registrouManual);

  useEffect(() => {
    if (registrouManual) {
      setRegistrouAlgumaVacina(true);
    }
  }, [registrouManual]);

  useEffect(() => {
    const inscrito = onAuthStateChanged(auth, user => {
      setUsuarioLogado(user);
    });
    return () => inscrito();
  }, []);

  const usarDependente = !origemCadastro && perfilAtivo?.tipo === 'dependente';
  const userId = usuarioLogado?.uid || auth.currentUser?.uid || null;
  const pacienteId = usarDependente && perfilAtivo ? perfilAtivo.id : userId;

  // Carrega dados cadastrais (data de nascimento, sexo, gestante) e vacinas já salvas
  useEffect(() => {
    let ativo = true;

    async function carregarContextoPerfil() {
      if (!userId || !pacienteId) {
        if (ativo) setCarregandoSugestoes(false);
        return;
      }

      setCarregandoSugestoes(true);
      try {
        const perfilRef = usarDependente
          ? doc(db, 'dependentes', pacienteId)
          : doc(db, 'usuarios', userId);

        const [perfilSnap, vacinasSnap] = await Promise.all([
          getDoc(perfilRef),
          getDocs(collection(db, 'usuarios', userId, 'vacinas')),
        ]);

        if (!ativo) return;

        if (perfilSnap.exists()) {
          const d = perfilSnap.data();
          setNomePerfil(d.nome ? String(d.nome).trim().split(' ')[0] : '');
          setPerfilCalculo({
            dataNascimento: normalizarDataFirestore(d.dataNascimento || d.nascimento),
            sexo: d.sexo || '',
            gestante: Boolean(d.gestante),
          });
        } else {
          setPerfilCalculo(null);
        }

        const listaExistente: VacinaHistorico[] = [];
        vacinasSnap.forEach(docSnap => {
          const v = docSnap.data();
          const pertence = usarDependente
            ? v.pacienteId === pacienteId
            : !v.pacienteId || v.pacienteId === userId;

          if (pertence) {
            listaExistente.push({
              id: docSnap.id,
              nome: v.nome || v.vacina || '',
              dataAplicacao: normalizarDataFirestore(v.dataAplicacao || v.data),
              criadoEm: normalizarDataFirestore(v.criadoEm),
              dose: v.dose || '',
              vacinaOficialSus:
                typeof v.vacinaOficialSus === 'boolean' ? v.vacinaOficialSus : null,
              codigoSus: v.codigoSus || null,
            });
          }
        });

        setHistoricoExistente(listaExistente);
        if (listaExistente.length > 0 && registrouManual) {
          setRegistrouAlgumaVacina(true);
        }
      } catch (erro) {
        console.error('Erro ao carregar sugestões do calendário vacinal:', erro);
      } finally {
        if (ativo) setCarregandoSugestoes(false);
      }
    }

    carregarContextoPerfil();
    return () => {
      ativo = false;
    };
  }, [userId, pacienteId, usarDependente, registrouManual]);

  const itensChecklist = useMemo(() => {
    if (!perfilCalculo?.dataNascimento) return [];
    return gerarChecklistHistoricoSugerido(perfilCalculo, historicoExistente);
  }, [perfilCalculo, historicoExistente]);

  const gruposChecklist = useMemo<GrupoVacinaChecklist[]>(() => {
    const mapa = new Map<string, GrupoVacinaChecklist>();

    itensChecklist.forEach(item => {
      const chaveGrupo = `${item.codigo}::${item.nome}`;
      const existente = mapa.get(chaveGrupo);
      if (existente) {
        existente.itens.push(item);
      } else {
        mapa.set(chaveGrupo, {
          codigo: item.codigo,
          sigla: item.sigla,
          nome: item.nome,
          motivo: item.motivo,
          itens: [item],
        });
      }
    });

    return Array.from(mapa.values());
  }, [itensChecklist]);

  const itensSelecionados = useMemo(
    () => itensChecklist.filter(item => Boolean(selecionadas[item.chave])),
    [itensChecklist, selecionadas],
  );

  function alternarSelecao(chave: string) {
    setSelecionadas(prev => ({
      ...prev,
      [chave]: !prev[chave],
    }));
  }

  async function salvarVacinasSelecionadas(silencioso = false): Promise<boolean> {
    if (itensSelecionados.length === 0) return true;

    if (!userId || !pacienteId) {
      Alert.alert('Aguarde', 'Carregando a sua sessão. Tente novamente em um segundo.');
      return false;
    }

    setSalvandoChecklist(true);
    try {
      const novosRegistros: VacinaHistorico[] = [];
      const hojeFormatado = normalizarDataFirestore(new Date());

      for (const item of itensSelecionados) {
        const docRef = await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
          nome: item.nome,
          fabricante: '',
          lote: '',
          local: '',
          dataAplicacao: '',
          dose: item.doseRecomendada,
          pacienteId,
          status: 'tomada',
          origemRegistro: 'checklist_cadastro',
          origemNome: 'sus',
          vacinaOficialSus: true,
          vacinaSusId: item.vacinaSusId,
          codigoSus: item.codigo,
          criadoEm: serverTimestamp(),
        });

        novosRegistros.push({
          id: docRef.id,
          nome: item.nome,
          dataAplicacao: '',
          criadoEm: hojeFormatado,
          dose: item.doseRecomendada,
          vacinaOficialSus: true,
          codigoSus: item.codigo,
        });
      }

      setHistoricoExistente(prev => [...prev, ...novosRegistros]);
      setSelecionadas({});
      setQuantidadeSalva(prev => prev + novosRegistros.length);
      setRegistrouAlgumaVacina(true);

      if (!silencioso) {
        Alert.alert(
          'Histórico atualizado!',
          `${novosRegistros.length} ${
            novosRegistros.length === 1
              ? 'dose selecionada foi registrada'
              : 'doses selecionadas foram registradas'
          }. Você poderá editar datas e detalhes depois no Histórico.`,
        );
      }
      return true;
    } catch (erro) {
      console.error('Erro ao salvar histórico simplificado:', erro);
      Alert.alert(
        'Erro',
        'Não foi possível salvar as vacinas selecionadas. Verifique sua conexão.',
      );
      return false;
    } finally {
      setSalvandoChecklist(false);
    }
  }

  const processarCaderneta = async (usarCamera: boolean) => {
    if (!userId || !pacienteId) {
      Alert.alert('Aguarde', 'Carregando a sua sessão. Tente novamente em um segundo.');
      return;
    }

    try {
      const base64 = await capturarFotoBase64(usarCamera);
      if (!base64) return;

      setImagemPreview(`data:image/jpeg;base64,${base64}`);
      setCarregandoOcr(true);

      const vacinasEncontradas = await extrairVacinasDaImagem(base64);

      if (vacinasEncontradas.length === 0) {
        Alert.alert(
          'Nenhuma vacina encontrada',
          'Não conseguimos identificar vacinas legíveis nessa imagem. Tente tirar uma foto mais nítida e iluminada.',
        );
        return;
      }

      const novosRegistros: VacinaHistorico[] = [];
      const hojeFormatado = normalizarDataFirestore(new Date());

      for (const vacina of vacinasEncontradas) {
        const docRef = await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
          nome: vacina.nome || 'Vacina',
          fabricante: vacina.fabricante || '',
          lote: vacina.lote || '',
          dataAplicacao: vacina.dataAplicacao || '',
          dose: vacina.dose || 'Outra',
          pacienteId,
          status: 'tomada',
          origemRegistro: 'ocr',
          origemNome: 'ocr',
          vacinaOficialSus: null,
          criadoEm: serverTimestamp(),
        });

        novosRegistros.push({
          id: docRef.id,
          nome: vacina.nome || 'Vacina',
          dataAplicacao: vacina.dataAplicacao || '',
          criadoEm: hojeFormatado,
          dose: vacina.dose || 'Outra',
          vacinaOficialSus: null,
        });
      }

      setHistoricoExistente(prev => [...prev, ...novosRegistros]);
      setQuantidadeSalva(prev => prev + vacinasEncontradas.length);
      setRegistrouAlgumaVacina(true);

      Alert.alert(
        'Caderneta digitalizada!',
        `${vacinasEncontradas.length} ${
          vacinasEncontradas.length === 1
            ? 'vacina foi identificada e salva'
            : 'vacinas foram identificadas e salvas'
        } no histórico.`,
      );
    } catch (erro: any) {
      console.error('Erro no OCR da caderneta:', erro);
      Alert.alert('Erro', erro?.message || 'Não foi possível analisar a imagem.');
    } finally {
      setCarregandoOcr(false);
    }
  };

  const escolherOrigemFoto = () => {
    if (carregandoOcr || salvandoChecklist) return;

    Alert.alert(
      'Digitalizar caderneta',
      'Como deseja enviar a foto da sua caderneta?',
      [
        { text: 'Tirar foto (Câmera)', onPress: () => processarCaderneta(true) },
        { text: 'Escolher da galeria', onPress: () => processarCaderneta(false) },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  };

  const handleAvancar = async () => {
    if (carregandoOcr || salvandoChecklist) return;

    let concluiuComRegistro = registrouAlgumaVacina;

    if (itensSelecionados.length > 0) {
      const ok = await salvarVacinasSelecionadas(true);
      if (!ok) return;
      concluiuComRegistro = true;
    }

    if (origemCadastro) {
      onConcluirCadastro?.(concluiuComRegistro);
      return;
    }
    onIrParaDashboard(!concluiuComRegistro);
  };

  const ocupado = carregandoOcr || salvandoChecklist;

  const labelBotaoPrincipal = salvandoChecklist
    ? 'Salvando histórico...'
    : itensSelecionados.length > 0
      ? origemCadastro
        ? `Confirmar (${itensSelecionados.length}) e Ir para Login`
        : `Confirmar (${itensSelecionados.length}) e Ir para Início`
      : origemCadastro
        ? registrouAlgumaVacina
          ? 'Concluir e Ir para Login'
          : 'Pular e Ir para Login'
        : registrouAlgumaVacina
          ? 'Concluir e Ir para Início'
          : 'Pular por agora';

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: palette.pageBg }]}
        edges={['top', 'left', 'right', 'bottom']}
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
        >
          <Pressable
            onPress={onVoltar}
            disabled={ocupado}
            accessibilityRole="button"
            accessibilityLabel={origemCadastro ? 'Ir para o login' : 'Voltar para o início'}
            style={styles.backButton}
          >
            <Text style={[styles.backText, { color: palette.text, fontSize: fs(14) }]}>
              ← Voltar
            </Text>
          </Pressable>

          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/images/imuni-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="ImuniDigital"
            />
          </View>

          <Text style={[styles.pageTitle, { color: palette.ink, fontSize: fs(21) }]}>
            {nomePerfil
              ? `Histórico vacinal de ${nomePerfil}`
              : 'Registre seu histórico vacinal'}
          </Text>
          <Text
            style={[
              styles.pageSubtitle,
              { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
            ]}
          >
            Escolha a forma mais prática para preencher as vacinas que já foram aplicadas.
          </Text>

          {/* OPÇÃO 1: PREENCHIMENTO SIMPLIFICADO BASEADO EM IDADE E SEXO (SUS 2026) */}
          <View style={styles.scanSection}>
            <Pressable
              style={[
                styles.scanArea,
                {
                  borderColor: palette.primarySolid,
                  backgroundColor: palette.mint,
                },
              ]}
              onPress={escolherOrigemFoto}
              disabled={ocupado}
            >
              {carregandoOcr ? (
                <>
                  <ActivityIndicator size="large" color={palette.primarySolid} />
                  <Text style={[styles.scanText, { color: palette.text, fontSize: fs(14) }]}>
                    Lendo caderneta...
                  </Text>
                </>
              ) : imagemPreview ? (
                <Image source={{ uri: imagemPreview }} style={styles.scanImage} />
              ) : (
                <>
                  <Camera size={26} color={palette.text} />
                  <Text style={[styles.scanText, { color: palette.text, fontSize: fs(14) }]}>
                    Escanear foto da caderneta
                  </Text>
                  <Text
                    style={[
                      styles.scanHint,
                      { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
                    ]}
                  >
                    Use a câmera ou escolha uma imagem da galeria
                  </Text>
                </>
              )}
            </Pressable>
          </View>
          {/*<View
            style={[
              styles.sectionCard,
              {
                backgroundColor: palette.back,
                borderColor: palette.border,
                borderWidth: palette.borderWidth,
              },
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.sectionIconBox, { backgroundColor: palette.mint }]}>
                <ClipboardCheck size={20} color={palette.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.sectionCardTitle,
                    { color: palette.ink, fontSize: fs(16) },
                  ]}
                >
                  Preenchimento simplificado
                </Text>
                <Text
                  style={[
                    styles.sectionCardSub,
                    { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
                  ]}
                >
                  Sugestões do Calendário do SUS conforme idade e sexo cadastrados.
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.guidanceBox,
                {
                  backgroundColor: palette.mint,
                  borderColor: palette.isHighContrast ? palette.border : palette.primary,
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.guidanceText,
                  { color: palette.text, fontSize: fs(12), lineHeight: fs(18) },
                ]}
              >
                Nenhuma dose vem marcada automaticamente. Marque apenas o que você tem certeza que já tomou — se tiver dúvida, deixe desmarcada. Você poderá editar datas e detalhes depois.
              </Text>
            </View>

            {carregandoSugestoes ? (
              <ActivityIndicator
                size="large"
                color={palette.primarySolid}
                style={{ marginVertical: 20 }}
              />
            ) : !perfilCalculo?.dataNascimento ? (
              <Text
                style={[
                  styles.emptyInfo,
                  { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
                ]}
              >
                Não encontramos a data de nascimento deste perfil para gerar sugestões automáticas. Use o botão de inserção manual abaixo ou atualize o perfil.
              </Text>
            ) : gruposChecklist.length === 0 ? (
              <Text
                style={[
                  styles.emptyInfo,
                  { color: palette.text, fontSize: fs(13), lineHeight: fs(19) },
                ]}
              >
                Todas as vacinas sugeridas até a idade atual já constam no histórico deste perfil.
              </Text>
            ) : (
              <View style={styles.groupsList}>
                {gruposChecklist.map(grupo => (
                  <View
                    key={`${grupo.codigo}-${grupo.nome}`}
                    style={[
                      styles.vaccineGroup,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.vaccineGroupHeader}>
                      <View
                        style={[
                          styles.siglaBadge,
                          {
                            backgroundColor: palette.mint,
                            borderColor: palette.primarySolid,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.siglaText,
                            { color: palette.text, fontSize: fs(11) },
                          ]}
                        >
                          {grupo.sigla}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.vaccineGroupName,
                          { color: palette.ink, fontSize: fs(14) },
                        ]}
                      >
                        {grupo.nome}
                      </Text>
                    </View>

                    {grupo.itens.map((item, idx) => {
                      const marcado = Boolean(selecionadas[item.chave]);
                      return (
                        <Pressable
                          key={item.chave}
                          onPress={() => alternarSelecao(item.chave)}
                          disabled={ocupado}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: marcado }}
                          accessibilityLabel={`${item.nome}, ${item.doseRecomendada}`}
                          style={({ pressed }) => [
                            styles.doseRow,
                            idx > 0 && {
                              borderTopWidth: 1,
                              borderTopColor: palette.divider,
                            },
                            pressed && { opacity: 0.75 },
                          ]}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                borderColor: marcado
                                  ? palette.primarySolid
                                  : palette.border,
                                backgroundColor: marcado
                                  ? palette.primarySolid
                                  : 'transparent',
                              },
                            ]}
                          >
                            {marcado && (
                              <Check size={14} strokeWidth={3} color="#FFFFFF" />
                            )}
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.doseTitle,
                                { color: palette.ink, fontSize: fs(14) },
                              ]}
                            >
                              {item.doseRecomendada}
                            </Text>
                            <Text
                              style={[
                                styles.doseSubtitle,
                                { color: palette.muted, fontSize: fs(12) },
                              ]}
                            >
                              Prevista: {item.idadeRecomendadaTexto}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}

            {itensSelecionados.length > 0 && (
              <Pressable
                onPress={() => salvarVacinasSelecionadas(false)}
                disabled={ocupado}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.confirmSelectionBtn,
                  {
                    backgroundColor: palette.primarySolid,
                    opacity: ocupado ? 0.6 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.confirmSelectionText,
                    { fontSize: fs(14) },
                  ]}
                >
                  {salvandoChecklist
                    ? 'Registrando selecionadas...'
                    : `Confirmar selecionadas (${itensSelecionados.length})`}
                </Text>
              </Pressable>
            )}
          </View>*/}

          {/* OPÇÃO 2: BOTÃO DESTACADO PARA INSERÇÃO MANUAL INDIVIDUAL */}
          <Text
              style={[
                styles.sectionMiniLabel,
                { color: palette.muted, fontSize: fs(11) },
              ]}
            >
              REGISTRO MANUAL
            </Text>
          <Pressable
            onPress={onAbrirRegistroManual}
            disabled={ocupado}
            accessibilityRole="button"
            accessibilityLabel="Inserir dados manualmente"
            style={({ pressed }) => [
              styles.manualHighlightButton,
              {
                backgroundColor: palette.mint,
                borderColor: palette.primarySolid,
                borderWidth: palette.isHighContrast ? 2 : 1.5,
              },
              pressed && { opacity: 0.82 },
            ]}
          >
            <View
              style={[
                styles.manualIconBox,
                {
                  backgroundColor: palette.isDark ? palette.white : '#FFFFFFCC',
                },
              ]}
            >
              <PenLine size={20} color={palette.text} />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.manualHighlightTitle,
                  { color: palette.ink, fontSize: fs(15) },
                ]}
              >
                Inserir dados manualmente
              </Text>
              <Text
                style={[
                  styles.manualHighlightSub,
                  { color: palette.text, fontSize: fs(12), lineHeight: fs(17) },
                ]}
              >
                Cadastre cada vacina individualmente com data, lote, fabricante ou vacinas particulares.
              </Text>
            </View>

            <ChevronRight size={20} color={palette.text} />
          </Pressable>

          {/* OPÇÃO 3: ESCANEAMENTO DA CADERNETA (PRESERVADO) */}
          <Text
              style={[
                styles.sectionMiniLabel,
                { color: palette.muted, fontSize: fs(11) },
              ]}
            >
              PREENCHIMENTO SIMPLIFICADO
            </Text>
          <View
            style={[
              styles.sectionCard,
              {
                backgroundColor: palette.back,
                borderColor: palette.border,
                borderWidth: palette.borderWidth,
              },
            ]}
          >
            <Pressable
              onPress={() => setMostrarSugestoes(aberta => !aberta)}
              accessibilityRole="button"
              accessibilityState={{ expanded: mostrarSugestoes }}
              style={[styles.sectionHeaderRow, { marginBottom: mostrarSugestoes ? 12 : 0 }]}
            >
              <View style={[styles.sectionIconBox, { backgroundColor: palette.mint }]}>
                <ClipboardCheck size={20} color={palette.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.sectionCardTitle,
                    { color: palette.ink, fontSize: fs(16) },
                  ]}
                >
                  Preenchimento simplificado
                </Text>
                <Text
                  style={[
                    styles.sectionCardSub,
                    { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
                  ]}
                >
                  Sugestões do Calendário do SUS conforme idade e sexo cadastrados.
                </Text>
              </View>
                          <ChevronRight
                size={20}
                color={palette.text}
                style={{ transform: [{ rotate: mostrarSugestoes ? '90deg' : '0deg' }] }}
              />
            </Pressable>

            {mostrarSugestoes && (
              <>

            <View
              style={[
                styles.guidanceBox,
                {
                  backgroundColor: palette.mint,
                  borderColor: palette.isHighContrast ? palette.border : palette.primary,
                  borderWidth: 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.guidanceText,
                  { color: palette.text, fontSize: fs(12), lineHeight: fs(18) },
                ]}
              >
                Nenhuma dose vem marcada automaticamente. Marque apenas o que você tem certeza que já tomou — se tiver dúvida, deixe desmarcada. Você poderá editar datas e detalhes depois.
              </Text>
            </View>

            {carregandoSugestoes ? (
              <ActivityIndicator
                size="large"
                color={palette.primarySolid}
                style={{ marginVertical: 20 }}
              />
            ) : !perfilCalculo?.dataNascimento ? (
              <Text
                style={[
                  styles.emptyInfo,
                  { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
                ]}
              >
                Não encontramos a data de nascimento deste perfil para gerar sugestões automáticas. Use o botão de inserção manual abaixo ou atualize o perfil.
              </Text>
            ) : gruposChecklist.length === 0 ? (
              <Text
                style={[
                  styles.emptyInfo,
                  { color: palette.text, fontSize: fs(13), lineHeight: fs(19) },
                ]}
              >
                Todas as vacinas sugeridas até a idade atual já constam no histórico deste perfil.
              </Text>
            ) : (
              <View style={styles.groupsList}>
                {gruposChecklist.map(grupo => (
                  <View
                    key={`${grupo.codigo}-${grupo.nome}`}
                    style={[
                      styles.vaccineGroup,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.vaccineGroupHeader}>
                      <View
                        style={[
                          styles.siglaBadge,
                          {
                            backgroundColor: palette.mint,
                            borderColor: palette.primarySolid,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.siglaText,
                            { color: palette.text, fontSize: fs(11) },
                          ]}
                        >
                          {grupo.sigla}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.vaccineGroupName,
                          { color: palette.ink, fontSize: fs(14) },
                        ]}
                      >
                        {grupo.nome}
                      </Text>
                    </View>

                    {grupo.itens.map((item, idx) => {
                      const marcado = Boolean(selecionadas[item.chave]);
                      return (
                        <Pressable
                          key={item.chave}
                          onPress={() => alternarSelecao(item.chave)}
                          disabled={ocupado}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: marcado }}
                          accessibilityLabel={`${item.nome}, ${item.doseRecomendada}`}
                          style={({ pressed }) => [
                            styles.doseRow,
                            idx > 0 && {
                              borderTopWidth: 1,
                              borderTopColor: palette.divider,
                            },
                            pressed && { opacity: 0.75 },
                          ]}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                borderColor: marcado
                                  ? palette.primarySolid
                                  : palette.border,
                                backgroundColor: marcado
                                  ? palette.primarySolid
                                  : 'transparent',
                              },
                            ]}
                          >
                            {marcado && (
                              <Check size={14} strokeWidth={3} color="#FFFFFF" />
                            )}
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.doseTitle,
                                { color: palette.ink, fontSize: fs(14) },
                              ]}
                            >
                              {item.doseRecomendada}
                            </Text>
                            <Text
                              style={[
                                styles.doseSubtitle,
                                { color: palette.muted, fontSize: fs(12) },
                              ]}
                            >
                              Prevista: {item.idadeRecomendadaTexto}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}

            {itensSelecionados.length > 0 && (
              <Pressable
                onPress={() => salvarVacinasSelecionadas(false)}
                disabled={ocupado}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.confirmSelectionBtn,
                  {
                    backgroundColor: palette.primarySolid,
                    opacity: ocupado ? 0.6 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.confirmSelectionText,
                    { fontSize: fs(14) },
                  ]}
                >
                  {salvandoChecklist
                    ? 'Registrando selecionadas...'
                    : `Confirmar selecionadas (${itensSelecionados.length})`}
                </Text>
              </Pressable>
            )}
              </>
            )}
          </View>

          {quantidadeSalva > 0 && (
            <Text
              style={[
                styles.successCount,
                { color: palette.text, fontSize: fs(13) },
              ]}
            >
              {quantidadeSalva}{' '}
              {quantidadeSalva === 1
                ? 'vacina registrada nesta etapa.'
                : 'vacinas registradas nesta etapa.'}
            </Text>
          )}

          <View style={styles.footer}>
            <PrimaryButton
              label={labelBotaoPrincipal}
              onPress={ocupado ? undefined : handleAvancar}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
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
    paddingBottom: 28,
  },

  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: 16,
  },

  backText: {
    fontWeight: '600',
  },

  logoContainer: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
   
  logo: {
    width: 150,
    height: 90,
  },

  pageTitle: {
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },

  pageSubtitle: {
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
  },

  sectionCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },

  sectionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionCardTitle: {
    fontWeight: '700',
  },

  sectionCardSub: {
    marginTop: 2,
  },

  guidanceBox: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },

  guidanceText: {
    fontWeight: '500',
  },

  emptyInfo: {
    textAlign: 'center',
    paddingVertical: 12,
  },

  groupsList: {
    gap: 10,
  },

  vaccineGroup: {
    borderRadius: 14,
    overflow: 'hidden',
  },

  vaccineGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
  },

  siglaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },

  siglaText: {
    fontWeight: '700',
  },

  vaccineGroupName: {
    flex: 1,
    fontWeight: '700',
  },

  doseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  doseTitle: {
    fontWeight: '600',
  },

  doseSubtitle: {
    marginTop: 2,
  },

  confirmSelectionBtn: {
    marginTop: 14,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  confirmSelectionText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  manualHighlightButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    marginBottom: 35,
  },

  manualIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  manualHighlightTitle: {
    fontWeight: '700',
    marginBottom: 3,
  },

  manualHighlightSub: {},
  scanSection: {
    marginBottom: 12,
  },

  sectionMiniLabel: {
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },

  scanArea: {
    minHeight: 210,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },

  scanImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    resizeMode: 'cover',
  },

  scanText: {
    fontWeight: '700',
  },

  scanHint: {
    textAlign: 'center',
  },

  successCount: {
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '700',
  },

  footer: {
    paddingTop: 18,
  },
});