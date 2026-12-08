import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type TextStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Contrast,
  Eye,
  Info,
  Minus,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Type,
  X,
} from 'lucide-react-native';

import {
  getThemePalette,
  type ModoDaltonismo,
  type TemaApp,
  type ThemePalette,
} from '../theme/colors';
import {
  carregarPreferenciasLembretes,
  PREFERENCIAS_LEMBRETES_PADRAO,
  salvarPreferenciasLembretes,
  type PreferenciasLembretes,
} from '../services/preferenciasService';
import {
  MenuOpcoesComplementares,
  type SecaoComplementarMenu,
} from '../components/MenuOpcoesComplementares';

const STORAGE_KEY = '@imunidigital:acessibilidade:v1';
const ESCALA_MIN = 0.85;
const ESCALA_MAX = 1.3;
const PASSO_ESCALA = 0.15;

const FONTE_DISLEXIA = Platform.select({
  ios: 'Verdana',
  android: 'sans-serif',
  default: 'Verdana, Arial, sans-serif',
});

type SecaoMenu = 'principal' | SecaoComplementarMenu;

type PreferenciasAcessibilidade = {
  tema: TemaApp;
  altoContraste: boolean;
  escalaFonte: number;
  reduzirAnimacoes: boolean;
  modoDislexia: boolean;
  modoDaltonismo: ModoDaltonismo;
};

const PADRAO: PreferenciasAcessibilidade = {
  tema: 'claro',
  altoContraste: false,
  escalaFonte: 1,
  reduzirAnimacoes: false,
  modoDislexia: false,
  modoDaltonismo: 'nenhum',
};

const OPCOES_DALTONISMO: Array<{
  id: ModoDaltonismo;
  label: string;
  detalhe: string;
  preview: [string, string];
}> = [
  {
    id: 'nenhum',
    label: 'Padrão',
    detalhe: 'Cores originais',
    preview: ['#1E5F46', '#BD2200'],
  },
  {
    id: 'protanopia',
    label: 'Protanopia',
    detalhe: 'Vermelho-verde',
    preview: ['#005AB5', '#B45309'],
  },
  {
    id: 'deuteranopia',
    label: 'Deuteranopia',
    detalhe: 'Verde-vermelho',
    preview: ['#0072B2', '#D55E00'],
  },
  {
    id: 'tritanopia',
    label: 'Tritanopia',
    detalhe: 'Azul-amarelo',
    preview: ['#00796B', '#BE185D'],
  },
];

const TITULOS_SECAO: Record<SecaoMenu, string> = {
  principal: 'Menu',
  configuracoes: 'Configurações',
  ajuda: 'Ajuda e suporte',
  sobre: 'Sobre o ImuniDigital',
  privacidade: 'Privacidade e segurança',
};

const ITENS_COMPLEMENTARES: Array<{
  id: SecaoComplementarMenu;
  titulo: string;
  subtitulo: string;
  Icone: typeof Settings;
}> = [
  {
    id: 'configuracoes',
    titulo: 'Configurações',
    subtitulo: 'Notificações e preferências de lembretes',
    Icone: Settings,
  },
  {
    id: 'ajuda',
    titulo: 'Ajuda e suporte',
    subtitulo: 'Orientações sobre como usar o app',
    Icone: BookOpen,
  },
  {
    id: 'sobre',
    titulo: 'Sobre o ImuniDigital',
    subtitulo: 'Finalidade e informações do projeto',
    Icone: Info,
  },
  {
    id: 'privacidade',
    titulo: 'Privacidade e segurança',
    subtitulo: 'Tratamento e proteção dos seus dados',
    Icone: ShieldCheck,
  },
];

type AcessibilidadeContextType = PreferenciasAcessibilidade & {
  palette: ThemePalette;
  fs: (base: number) => number;
  ts: (baseSize: number, baseLineHeight?: number) => TextStyle;
  modalAnimationType: 'none' | 'fade';
  menuAberto: boolean;
  abrirAcessibilidade: () => void;
  fecharAcessibilidade: () => void;
  setTema: (tema: TemaApp) => void;
  setAltoContraste: (ativo: boolean) => void;
  aumentarFonte: () => void;
  diminuirFonte: () => void;
  setReduzirAnimacoes: (ativo: boolean) => void;
  setModoDislexia: (ativo: boolean) => void;
  setModoDaltonismo: (modo: ModoDaltonismo) => void;
  restaurarPadrao: () => void;
  preferenciasLembretes: PreferenciasLembretes;
  atualizarPreferenciasLembretes: (
    parcial: Partial<PreferenciasLembretes>,
  ) => void;
  restaurarPreferenciasLembretes: () => void;
};

const AcessibilidadeContext = createContext<AcessibilidadeContextType>(
  {} as AcessibilidadeContextType,
);

function arredondarEscala(valor: number): number {
  const limitado = Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, valor));
  return Math.round(limitado * 100) / 100;
}

function validarDaltonismo(valor: unknown): ModoDaltonismo {
  if (
    valor === 'nenhum' ||
    valor === 'protanopia' ||
    valor === 'deuteranopia' ||
    valor === 'tritanopia'
  ) {
    return valor;
  }
  return 'nenhum';
}

export function AcessibilidadeProvider({ children }: { children: ReactNode }) {
  const [preferencias, setPreferencias] =
    useState<PreferenciasAcessibilidade>(PADRAO);
  const [preferenciasLembretes, setPreferenciasLembretes] =
    useState<PreferenciasLembretes>(PREFERENCIAS_LEMBRETES_PADRAO);
  const [carregado, setCarregado] = useState(false);
  const [carregadoLembretes, setCarregadoLembretes] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [secaoAtiva, setSecaoAtiva] = useState<SecaoMenu>('principal');

  // Carrega preferências salvas de acessibilidade e lembretes no dispositivo
  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const [salvo, prefsLemb] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          carregarPreferenciasLembretes(),
        ]);

        if (ativo) {
          if (salvo) {
            const parsed = JSON.parse(salvo);
            setPreferencias({
              tema: parsed.tema === 'escuro' ? 'escuro' : 'claro',
              altoContraste: Boolean(parsed.altoContraste),
              escalaFonte:
                typeof parsed.escalaFonte === 'number'
                  ? arredondarEscala(parsed.escalaFonte)
                  : 1,
              reduzirAnimacoes: Boolean(parsed.reduzirAnimacoes),
              modoDislexia: Boolean(parsed.modoDislexia),
              modoDaltonismo: validarDaltonismo(parsed.modoDaltonismo),
            });
          }
          setPreferenciasLembretes(prefsLemb);
        }
      } catch (erro) {
        console.warn('Não foi possível carregar preferências:', erro);
      } finally {
        if (ativo) {
          setCarregado(true);
          setCarregadoLembretes(true);
        }
      }
    }

    carregar();
    return () => {
      ativo = false;
    };
  }, []);

  // Persiste alterações de acessibilidade no AsyncStorage
  useEffect(() => {
    if (!carregado) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferencias)).catch(erro =>
      console.warn('Não foi possível salvar preferências de acessibilidade:', erro),
    );
  }, [preferencias, carregado]);

  // Persiste alterações de notificações e lembretes no AsyncStorage
  useEffect(() => {
    if (!carregadoLembretes) return;
    salvarPreferenciasLembretes(preferenciasLembretes);
  }, [preferenciasLembretes, carregadoLembretes]);

  // Na Web, aplica redução global de animações CSS quando ativada
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const doc = (globalThis as any).document;
    if (!doc?.head) return;

    const styleId = 'imuni-reduced-motion-style';
    const existente = doc.getElementById(styleId);

    if (preferencias.reduzirAnimacoes) {
      if (!existente) {
        const styleEl = doc.createElement('style');
        styleEl.id = styleId;
        styleEl.textContent =
          '*, *::before, *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }';
        doc.head.appendChild(styleEl);
      }
    } else if (existente) {
      existente.remove();
    }
  }, [preferencias.reduzirAnimacoes]);

  // Na Web, aplica espaçamento de leitura para dislexia globalmente
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const doc = (globalThis as any).document;
    if (!doc?.head) return;

    const styleId = 'imuni-dyslexia-style';
    const existente = doc.getElementById(styleId);

    if (preferencias.modoDislexia) {
      if (!existente) {
        const styleEl = doc.createElement('style');
        styleEl.id = styleId;
        styleEl.textContent =
          'body, div, span, p, input, button { font-family: Verdana, Arial, sans-serif !important; letter-spacing: 0.055em !important; word-spacing: 0.14em !important; }';
        doc.head.appendChild(styleEl);
      }
    } else if (existente) {
      existente.remove();
    }
  }, [preferencias.modoDislexia]);

  const palette = useMemo(
    () =>
      getThemePalette(
        preferencias.tema,
        preferencias.altoContraste,
        preferencias.modoDaltonismo,
        preferencias.modoDislexia,
      ),
    [
      preferencias.tema,
      preferencias.altoContraste,
      preferencias.modoDaltonismo,
      preferencias.modoDislexia,
    ],
  );

  const fs = useMemo(
    () => (base: number) => Math.round(base * preferencias.escalaFonte),
    [preferencias.escalaFonte],
  );

  // Helper de estilo tipográfico: aplica escala de fonte e, no Modo Dislexia,
  // reforça espaçamento entre letras, entrelinha generosa e fonte sem serifa limpa.
  const ts = useMemo(
    () =>
      (baseSize: number, baseLineHeight?: number): TextStyle => {
        const fontSize = Math.round(baseSize * preferencias.escalaFonte);

        if (!preferencias.modoDislexia) {
          return baseLineHeight
            ? { fontSize, lineHeight: Math.round(baseLineHeight * preferencias.escalaFonte) }
            : { fontSize };
        }

        const minLineHeight = Math.round(fontSize * 1.5);
        const lineHeight = baseLineHeight
          ? Math.max(Math.round(baseLineHeight * preferencias.escalaFonte), minLineHeight)
          : minLineHeight;

        return {
          fontSize,
          lineHeight,
          letterSpacing: 0.85,
          fontFamily: FONTE_DISLEXIA,
        };
      },
    [preferencias.escalaFonte, preferencias.modoDislexia],
  );

  const modalAnimationType: 'none' | 'fade' = preferencias.reduzirAnimacoes
    ? 'none'
    : 'fade';

  const setTema = (tema: TemaApp) =>
    setPreferencias(prev => ({ ...prev, tema }));

  const setAltoContraste = (altoContraste: boolean) =>
    setPreferencias(prev => ({ ...prev, altoContraste }));

  const aumentarFonte = () =>
    setPreferencias(prev => ({
      ...prev,
      escalaFonte: arredondarEscala(prev.escalaFonte + PASSO_ESCALA),
    }));

  const diminuirFonte = () =>
    setPreferencias(prev => ({
      ...prev,
      escalaFonte: arredondarEscala(prev.escalaFonte - PASSO_ESCALA),
    }));

  const setReduzirAnimacoes = (reduzirAnimacoes: boolean) =>
    setPreferencias(prev => ({ ...prev, reduzirAnimacoes }));

  const setModoDislexia = (modoDislexia: boolean) =>
    setPreferencias(prev => ({ ...prev, modoDislexia }));

  const setModoDaltonismo = (modoDaltonismo: ModoDaltonismo) =>
    setPreferencias(prev => ({ ...prev, modoDaltonismo }));

  const restaurarPadrao = () => setPreferencias(PADRAO);

  const atualizarPreferenciasLembretes = (
    parcial: Partial<PreferenciasLembretes>,
  ) => {
    setPreferenciasLembretes(prev => ({ ...prev, ...parcial }));
  };

  const restaurarPreferenciasLembretes = () => {
    setPreferenciasLembretes(PREFERENCIAS_LEMBRETES_PADRAO);
  };

  const abrirAcessibilidade = () => {
    setSecaoAtiva('principal');
    setMenuAberto(true);
  };

  const fecharAcessibilidade = () => {
    setMenuAberto(false);
    setSecaoAtiva('principal');
  };

  const porcentagemFonte = Math.round(preferencias.escalaFonte * 100);

  return (
    <AcessibilidadeContext.Provider
      value={{
        ...preferencias,
        palette,
        fs,
        ts,
        modalAnimationType,
        menuAberto,
        abrirAcessibilidade,
        fecharAcessibilidade,
        setTema,
        setAltoContraste,
        aumentarFonte,
        diminuirFonte,
        setReduzirAnimacoes,
        setModoDislexia,
        setModoDaltonismo,
        restaurarPadrao,
        preferenciasLembretes,
        atualizarPreferenciasLembretes,
        restaurarPreferenciasLembretes,
      }}
    >
      {children}

      {/* Modal global do Menu Hambúrguer (Acessibilidade + Opções Complementares) */}
      <Modal
        visible={menuAberto}
        transparent
        animationType={modalAnimationType}
        onRequestClose={() => {
          if (secaoAtiva !== 'principal') {
            setSecaoAtiva('principal');
          } else {
            fecharAcessibilidade();
          }
        }}
      >
        <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
          <Pressable style={styles.backdrop} onPress={fecharAcessibilidade} />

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
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                {secaoAtiva !== 'principal' && (
                  <Pressable
                    onPress={() => setSecaoAtiva('principal')}
                    accessibilityRole="button"
                    accessibilityLabel="Voltar ao menu"
                    style={[
                      styles.closeCircle,
                      {
                        backgroundColor: palette.white,
                        borderColor: palette.border,
                        borderWidth: palette.isHighContrast ? 1.5 : 0,
                      },
                    ]}
                  >
                    <ArrowLeft size={18} color={palette.ink} />
                  </Pressable>
                )}

                <Text
                  style={[styles.title, ts(18), { color: palette.ink }]}
                  numberOfLines={1}
                >
                  {TITULOS_SECAO[secaoAtiva]}
                </Text>
              </View>

              <Pressable
                onPress={fecharAcessibilidade}
                accessibilityRole="button"
                accessibilityLabel="Fechar menu"
                style={[
                  styles.closeCircle,
                  {
                    backgroundColor: palette.white,
                    borderColor: palette.border,
                    borderWidth: palette.isHighContrast ? 1.5 : 0,
                  },
                ]}
              >
                <X size={18} color={palette.ink} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {secaoAtiva === 'principal' ? (
                <>
                  <Text
                    style={[
                      styles.sectionLabel,
                      ts(11),
                      { color: palette.muted },
                    ]}
                  >
                    ACESSIBILIDADE
                  </Text>

                  {/* 1. Tema claro e escuro */}
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.cardHeaderRow}>
                      {preferencias.tema === 'escuro' ? (
                        <Moon size={18} color={palette.text} />
                      ) : (
                        <Sun size={18} color={palette.text} />
                      )}
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Tema de visualização
                      </Text>
                    </View>

                    <View style={styles.segmentedRow}>
                      <Pressable
                        onPress={() => setTema('claro')}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: preferencias.tema === 'claro',
                        }}
                        style={[
                          styles.segmentBtn,
                          {
                            borderColor: palette.border,
                            backgroundColor:
                              preferencias.tema === 'claro'
                                ? palette.mint
                                : palette.white,
                          },
                          preferencias.tema === 'claro' && {
                            borderColor: palette.primarySolid,
                            borderWidth: 2,
                          },
                        ]}
                      >
                        <Sun size={16} color={palette.ink} />
                        <Text
                          style={[
                            styles.segmentText,
                            ts(13),
                            { color: palette.ink },
                          ]}
                        >
                          Claro
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setTema('escuro')}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected: preferencias.tema === 'escuro',
                        }}
                        style={[
                          styles.segmentBtn,
                          {
                            borderColor: palette.border,
                            backgroundColor:
                              preferencias.tema === 'escuro'
                                ? palette.mint
                                : palette.white,
                          },
                          preferencias.tema === 'escuro' && {
                            borderColor: palette.primarySolid,
                            borderWidth: 2,
                          },
                        ]}
                      >
                        <Moon size={16} color={palette.ink} />
                        <Text
                          style={[
                            styles.segmentText,
                            ts(13),
                            { color: palette.ink },
                          ]}
                        >
                          Escuro
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* 2. Alto contraste */}
                  <View
                    style={[
                      styles.switchCard,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.switchIconBox}>
                      <Contrast size={18} color={palette.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Alto contraste
                      </Text>
                      <Text
                        style={[
                          styles.cardSubtitle,
                          ts(12, 17),
                          { color: palette.muted },
                        ]}
                      >
                        Reforça bordas e cores para facilitar a leitura.
                      </Text>
                    </View>
                    <Switch
                      value={preferencias.altoContraste}
                      onValueChange={setAltoContraste}
                      accessibilityLabel="Alternar alto contraste"
                      trackColor={{
                        false: palette.border,
                        true: palette.primarySolid,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {/* 3. Modo Dislexia */}
                  <View
                    style={[
                      styles.switchCard,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.switchIconBox}>
                      <Eye size={18} color={palette.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Leitura para dislexia
                      </Text>
                      <Text
                        style={[
                          styles.cardSubtitle,
                          ts(12, 17),
                          { color: palette.muted },
                        ]}
                      >
                        Fundo suave anti-reflexo, fonte limpa e maior espaçamento entre letras e linhas.
                      </Text>
                    </View>
                    <Switch
                      value={preferencias.modoDislexia}
                      onValueChange={setModoDislexia}
                      accessibilityLabel="Alternar modo de leitura para dislexia"
                      trackColor={{
                        false: palette.border,
                        true: palette.primarySolid,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  {/* 4. Modo Daltonismo */}
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.cardHeaderRow}>
                      <Palette size={18} color={palette.text} />
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Filtro para daltonismo
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.cardSubtitle,
                        ts(12, 17),
                        { color: palette.muted, marginTop: -4 },
                      ]}
                    >
                      Adapta cores de destaque e alertas para paletas de alto discernimento.
                    </Text>

                    <View style={styles.daltonismoGrid}>
                      {OPCOES_DALTONISMO.map(opcao => {
                        const selecionado = preferencias.modoDaltonismo === opcao.id;
                        return (
                          <Pressable
                            key={opcao.id}
                            onPress={() => setModoDaltonismo(opcao.id)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: selecionado }}
                            style={[
                              styles.daltonismoBtn,
                              {
                                borderColor: selecionado
                                  ? palette.primarySolid
                                  : palette.border,
                                borderWidth: selecionado ? 2 : 1,
                                backgroundColor: selecionado
                                  ? palette.mint
                                  : palette.white,
                              },
                            ]}
                          >
                            <View style={styles.previewDots}>
                              <View
                                style={[
                                  styles.previewDot,
                                  { backgroundColor: opcao.preview[0] },
                                ]}
                              />
                              <View
                                style={[
                                  styles.previewDot,
                                  { backgroundColor: opcao.preview[1] },
                                ]}
                              />
                            </View>
                            <Text
                              style={[
                                styles.daltonismoLabel,
                                ts(12),
                                { color: palette.ink },
                              ]}
                            >
                              {opcao.label}
                            </Text>
                            <Text
                              style={[
                                styles.daltonismoSub,
                                ts(10),
                                { color: palette.muted },
                              ]}
                            >
                              {opcao.detalhe}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {/* 5. Tamanho da fonte */}
                  <View
                    style={[
                      styles.card,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.cardHeaderRow}>
                      <Type size={18} color={palette.text} />
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Tamanho da fonte
                      </Text>
                    </View>

                    <View style={styles.fontRow}>
                      <Pressable
                        onPress={diminuirFonte}
                        disabled={preferencias.escalaFonte <= ESCALA_MIN}
                        accessibilityRole="button"
                        accessibilityLabel="Diminuir tamanho da fonte"
                        style={[
                          styles.fontBtn,
                          {
                            backgroundColor: palette.mint,
                            borderColor: palette.border,
                            opacity:
                              preferencias.escalaFonte <= ESCALA_MIN ? 0.45 : 1,
                          },
                        ]}
                      >
                        <Minus size={18} color={palette.ink} />
                        <Text
                          style={[
                            styles.fontBtnText,
                            ts(13),
                            { color: palette.ink },
                          ]}
                        >
                          A-
                        </Text>
                      </Pressable>

                      <Text
                        style={[
                          styles.fontPercent,
                          ts(15),
                          { color: palette.ink },
                        ]}
                      >
                        {porcentagemFonte}%
                      </Text>

                      <Pressable
                        onPress={aumentarFonte}
                        disabled={preferencias.escalaFonte >= ESCALA_MAX}
                        accessibilityRole="button"
                        accessibilityLabel="Aumentar tamanho da fonte"
                        style={[
                          styles.fontBtn,
                          {
                            backgroundColor: palette.mint,
                            borderColor: palette.border,
                            opacity:
                              preferencias.escalaFonte >= ESCALA_MAX ? 0.45 : 1,
                          },
                        ]}
                      >
                        <Plus size={18} color={palette.ink} />
                        <Text
                          style={[
                            styles.fontBtnText,
                            ts(13),
                            { color: palette.ink },
                          ]}
                        >
                          A+
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* 6. Reduzir animações */}
                  <View
                    style={[
                      styles.switchCard,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    <View style={styles.switchIconBox}>
                      <Sparkles size={18} color={palette.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.cardTitle,
                          ts(14),
                          { color: palette.ink },
                        ]}
                      >
                        Reduzir animações
                      </Text>
                      <Text
                        style={[
                          styles.cardSubtitle,
                          ts(12, 17),
                          { color: palette.muted },
                        ]}
                      >
                        Desativa transições e efeitos de movimento na interface.
                      </Text>
                    </View>
                    <Switch
                      value={preferencias.reduzirAnimacoes}
                      onValueChange={setReduzirAnimacoes}
                      accessibilityLabel="Alternar redução de animações"
                      trackColor={{
                        false: palette.border,
                        true: palette.primarySolid,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <Pressable
                    onPress={restaurarPadrao}
                    accessibilityRole="button"
                    style={[styles.resetBtn, { borderColor: palette.border }]}
                  >
                    <RotateCcw size={15} color={palette.muted} />
                    <Text
                      style={[
                        styles.resetText,
                        ts(13),
                        { color: palette.muted },
                      ]}
                    >
                      Restaurar padrão de acessibilidade
                    </Text>
                  </Pressable>

                  {/* Opções complementares agrupadas */}
                  <Text
                    style={[
                      styles.sectionLabel,
                      ts(11),
                      {
                        color: palette.muted,
                        marginTop: 18,
                      },
                    ]}
                  >
                    MAIS OPÇÕES
                  </Text>

                  <View
                    style={[
                      styles.groupCard,
                      {
                        backgroundColor: palette.cardBg,
                        borderColor: palette.border,
                        borderWidth: palette.borderWidth,
                      },
                    ]}
                  >
                    {ITENS_COMPLEMENTARES.map((item, idx) => {
                      const Icone = item.Icone;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => setSecaoAtiva(item.id)}
                          accessibilityRole="button"
                          style={[
                            styles.menuRow,
                            idx < ITENS_COMPLEMENTARES.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: palette.divider,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.iconPill,
                              { backgroundColor: palette.mint },
                            ]}
                          >
                            <Icone size={18} color={palette.text} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.cardTitle,
                                ts(14),
                                { color: palette.ink },
                              ]}
                            >
                              {item.titulo}
                            </Text>
                            <Text
                              style={[
                                styles.cardSubtitle,
                                ts(12, 17),
                                { color: palette.muted },
                              ]}
                            >
                              {item.subtitulo}
                            </Text>
                          </View>
                          <ChevronRight size={18} color={palette.muted} />
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : (
                <MenuOpcoesComplementares
                  secao={secaoAtiva}
                  palette={palette}
                  fs={fs}
                  preferenciasLembretes={preferenciasLembretes}
                  onAtualizarPreferencias={atualizarPreferenciasLembretes}
                  onRestaurarPreferencias={restaurarPreferenciasLembretes}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </AcessibilidadeContext.Provider>
  );
}

export function useAcessibilidade() {
  return useContext(AcessibilidadeContext);
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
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
    maxWidth: 440,
    maxHeight: '85%',
    alignSelf: 'center',
    borderRadius: 24,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
    fontWeight: '700',
  },
  closeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontWeight: '700',
  },
  cardSubtitle: {
    marginTop: 2,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  segmentText: {
    fontWeight: '700',
  },
  daltonismoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  daltonismoBtn: {
    width: '48%',
    minHeight: 68,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
    gap: 3,
  },
  previewDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  previewDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  daltonismoLabel: {
    fontWeight: '700',
  },
  daltonismoSub: {},
  switchCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  fontBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fontBtnText: {
    fontWeight: '700',
  },
  fontPercent: {
    minWidth: 56,
    textAlign: 'center',
    fontWeight: '700',
  },
  resetBtn: {
    marginTop: 2,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetText: {
    fontWeight: '600',
  },
  groupCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  iconPill: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});