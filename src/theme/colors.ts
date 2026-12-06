export type TemaApp = 'claro' | 'escuro';
export type ModoDaltonismo = 'nenhum' | 'protanopia' | 'deuteranopia' | 'tritanopia';

// Paleta padrão preservada para compatibilidade com módulos existentes
export const colors = {
  ink: '#1E293B',
  border: '#bbcfc5',
  text: '#1E5F46',
  primary: '#00bf6391',
  white: '#f9f8f8',
  black: '#000000',
  muted: '#64748B',
  inactive: '#bbcfc568',
  mint: '#E6F5F0',
  back: '#fafffc',
  back2: '#f4fff7',
  background: [
  'radial-gradient(ellipse at 80% 50%, #00bf633b 0%, #00bf6303 65%)',
  'radial-gradient(ellipse at 70% 5%, #bef3be 0%, #b8f0a200 65%)',
  'radial-gradient(ellipse at 0% 100%, #ddf8d2 0%, #d3ffc200 75%)',
  'radial-gradient(ellipse at 100% 0%, #eeffe8 0%, #eeffe800 65%)',
].join(', '),
} as const;

export type ThemePalette = {
  ink: string;
  border: string;
  text: string;
  primary: string;
  primarySolid: string;  
  white: string;
  black: string;
  muted: string;
  inactive: string;
  mint: string;
  back: string;
  pageBg: string;
  cardBg: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  dangerSubtext: string;
  statusTomada: string;
  statusPrevista: string;
  statusPendenteBg: string;
  statusPendenteText: string;
  statusProximaBg: string;
  statusProximaText: string;
  overlay: string;
  divider: string;
  pageGradient?: string;
  nextCardGradient?: string;
  isDark: boolean;
  isHighContrast: boolean;
  isDyslexia: boolean;
  daltonismo: ModoDaltonismo;
  borderWidth: number;
};

type AccentTokens = {
  text: string;
  primary: string;
  primarySolid: string;
  mint: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  dangerSubtext: string;
  statusTomada: string;
  statusPrevista: string;
  statusPendenteBg: string;
  statusPendenteText: string;
  statusProximaBg: string;
  statusProximaText: string;
  pageGradient?: string;
  nextCardGradient?: string;
};

function obterAcentos(
  tema: TemaApp,
  altoContraste: boolean,
  daltonismo: ModoDaltonismo,
  modoDislexia: boolean,
): AccentTokens {
  const escuro = tema === 'escuro';
  const semGradiente = altoContraste || modoDislexia;

  // 1. Protanopia (substitui verde/vermelho por Azul Cobalto vs. Âmbar)
  if (daltonismo === 'protanopia') {
    if (escuro) {
      return {
        text: altoContraste ? '#93C5FD' : '#60A5FA',
        primary: '#2563EB',
        primarySolid: '#3B82F6',
        mint: altoContraste ? '#0F2547' : '#13284A',
        danger: '#FCD34D',
        dangerBg: '#362706',
        dangerBorder: '#F59E0B',
        dangerSubtext: '#FDE68A',
        statusTomada: '#60A5FA',
        statusPrevista: '#FBBF24',
        statusPendenteBg: '#3B2F0B',
        statusPendenteText: '#FDE68A',
        statusProximaBg: '#1E293B',
        statusProximaText: '#CBD5E1',
        pageGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 0% 0%, #13284A 15%, #0B141200 75%)',
              'radial-gradient(ellipse at 100% 100%, #13284A 15%, #0B141200 75%)',
            ].join(', '),
        nextCardGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 80% 50%, #3B82F633 0%, #3B82F605 65%)',
              'radial-gradient(ellipse at 0% 100%, #13284A 0%, #13284A00 75%)',
            ].join(', '),
      };
    }

    return {
      text: altoContraste ? '#003B7A' : '#005AB5',
      primary: altoContraste ? '#004A99' : '#2563EB99',
      primarySolid: '#005AB5',
      mint: '#E8F1FC',
      danger: altoContraste ? '#78350F' : '#9A4D00',
      dangerBg: '#FEF3C7',
      dangerBorder: altoContraste ? '#78350F' : '#D97706',
      dangerSubtext: '#78350F',
      statusTomada: '#005AB5',
      statusPrevista: '#B45309',
      statusPendenteBg: '#E2E8F0',
      statusPendenteText: '#0F172A',
      statusProximaBg: '#DBEAFE',
      statusProximaText: '#1E3A8A',
      pageGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 0% 0%, #DBEAFE 15%, #DBEAFE00 75%)',
            'radial-gradient(ellipse at 100% 100%, #DBEAFE 15%, #DBEAFE00 75%)',
          ].join(', '),
      nextCardGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 80% 50%, #2563EB2E 0%, #2563EB05 65%)',
            'radial-gradient(ellipse at 0% 100%, #DBEAFE 0%, #DBEAFE00 75%)',
          ].join(', '),
    };
  }

  // 2. Deuteranopia (substitui verde/vermelho por Azul Okabe-Ito vs. Laranja Vermelho)
  if (daltonismo === 'deuteranopia') {
    if (escuro) {
      return {
        text: altoContraste ? '#7DD3FC' : '#38BDF8',
        primary: '#0284C7',
        primarySolid: '#0EA5E9',
        mint: altoContraste ? '#0A2940' : '#0E2E45',
        danger: '#FDBA74',
        dangerBg: '#3A1907',
        dangerBorder: '#FB923C',
        dangerSubtext: '#FFEDD5',
        statusTomada: '#38BDF8',
        statusPrevista: '#FB923C',
        statusPendenteBg: '#3F2D09',
        statusPendenteText: '#FEF08A',
        statusProximaBg: '#1E293B',
        statusProximaText: '#E2E8F0',
        pageGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 0% 0%, #0E2E45 15%, #0B141200 75%)',
              'radial-gradient(ellipse at 100% 100%, #0E2E45 15%, #0B141200 75%)',
            ].join(', '),
        nextCardGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 80% 50%, #0EA5E933 0%, #0EA5E905 65%)',
              'radial-gradient(ellipse at 0% 100%, #0E2E45 0%, #0E2E4500 75%)',
            ].join(', '),
      };
    }

    return {
      text: altoContraste ? '#004E7C' : '#0072B2',
      primary: altoContraste ? '#005A8D' : '#0284C799',
      primarySolid: '#0072B2',
      mint: '#E0F2FE',
      danger: altoContraste ? '#7C2D12' : '#C2410C',
      dangerBg: '#FFEDD5',
      dangerBorder: altoContraste ? '#7C2D12' : '#EA580C',
      dangerSubtext: '#7C2D12',
      statusTomada: '#0072B2',
      statusPrevista: '#D55E00',
      statusPendenteBg: '#FEF9C3',
      statusPendenteText: '#422006',
      statusProximaBg: '#E0F2FE',
      statusProximaText: '#0C4A6E',
      pageGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 0% 0%, #E0F2FE 15%, #E0F2FE00 75%)',
            'radial-gradient(ellipse at 100% 100%, #E0F2FE 15%, #E0F2FE00 75%)',
          ].join(', '),
      nextCardGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 80% 50%, #0284C72E 0%, #0284C705 65%)',
            'radial-gradient(ellipse at 0% 100%, #E0F2FE 0%, #E0F2FE00 75%)',
          ].join(', '),
    };
  }

  // 3. Tritanopia (substitui azul/amarelo por Verde-Petróleo vs. Magenta/Carmesim)
  if (daltonismo === 'tritanopia') {
    if (escuro) {
      return {
        text: altoContraste ? '#5EEAD4' : '#2DD4BF',
        primary: '#0D9488',
        primarySolid: '#14B8A6',
        mint: altoContraste ? '#072E2B' : '#0F3633',
        danger: '#F9A8D4',
        dangerBg: '#3D0F28',
        dangerBorder: '#F472B6',
        dangerSubtext: '#FCE7F3',
        statusTomada: '#2DD4BF',
        statusPrevista: '#F472B6',
        statusPendenteBg: '#3D1D2E',
        statusPendenteText: '#FBCFE8',
        statusProximaBg: '#133836',
        statusProximaText: '#99F6E4',
        pageGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 0% 0%, #0F3633 15%, #0B141200 75%)',
              'radial-gradient(ellipse at 100% 100%, #0F3633 15%, #0B141200 75%)',
            ].join(', '),
        nextCardGradient: semGradiente
          ? undefined
          : [
              'radial-gradient(ellipse at 80% 50%, #14B8A633 0%, #14B8A605 65%)',
              'radial-gradient(ellipse at 0% 100%, #0F3633 0%, #0F363300 75%)',
            ].join(', '),
      };
    }

    return {
      text: altoContraste ? '#004D40' : '#00796B',
      primary: altoContraste ? '#00695C' : '#0D948899',
      primarySolid: '#00796B',
      mint: '#E0F2F1',
      danger: altoContraste ? '#831843' : '#BE185D',
      dangerBg: '#FCE7F3',
      dangerBorder: altoContraste ? '#831843' : '#DB2777',
      dangerSubtext: '#831843',
      statusTomada: '#00796B',
      statusPrevista: '#BE185D',
      statusPendenteBg: '#F3E8FF',
      statusPendenteText: '#581C87',
      statusProximaBg: '#CCFBF1',
      statusProximaText: '#115E59',
      pageGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 0% 0%, #CCFBF1 15%, #CCFBF100 75%)',
            'radial-gradient(ellipse at 100% 100%, #CCFBF1 15%, #CCFBF100 75%)',
          ].join(', '),
      nextCardGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 80% 50%, #0D94882E 0%, #0D948805 65%)',
            'radial-gradient(ellipse at 0% 100%, #CCFBF1 0%, #CCFBF100 75%)',
          ].join(', '),
    };
  }

  // 4. Padrão ImuniDigital (identidade original)
  if (escuro) {
    return {
      text: altoContraste ? '#4ADE80' : '#6EE7B7',
      primary: altoContraste ? '#22C55E' : '#10B981',
      primarySolid: altoContraste ? '#22C55E' : '#10B981',
      mint: altoContraste ? '#052E16' : '#14332A',
      danger: '#FCA5A5',
      dangerBg: altoContraste ? '#2A0A0A' : '#2C1618',
      dangerBorder: altoContraste ? '#F87171' : '#7F1D1D',
      dangerSubtext: '#FECACA',
      statusTomada: altoContraste ? '#4ADE80' : '#34D399',
      statusPrevista: '#F87171',
      statusPendenteBg: '#422006',
      statusPendenteText: '#FDE68A',
      statusProximaBg: '#0C4A6E',
      statusProximaText: '#BAE6FD',
      pageGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 0% 0%, #14332A 15%, #0B141200 75%)',
            'radial-gradient(ellipse at 100% 100%, #14332A 15%, #0B141200 75%)',
          ].join(', '),
      nextCardGradient: semGradiente
        ? undefined
        : [
            'radial-gradient(ellipse at 80% 50%, #10B98133 0%, #10B98105 65%)',
            'radial-gradient(ellipse at 0% 100%, #14332A 0%, #14332A00 75%)',
          ].join(', '),
    };
  }

  if (altoContraste) {
    return {
      text: '#064E3B',
      primary: '#047857',
      primarySolid: '#047857',
      mint: '#D1FAE5',
      danger: '#7F1D1D',
      dangerBg: '#FEE2E2',
      dangerBorder: '#7F1D1D',
      dangerSubtext: '#450A0A',
      statusTomada: '#065F46',
      statusPrevista: '#991B1B',
      statusPendenteBg: '#FEF3C7',
      statusPendenteText: '#000000',
      statusProximaBg: '#E0F2FE',
      statusProximaText: '#000000',
      pageGradient: undefined,
      nextCardGradient: undefined,
    };
  }

  return {
    text: colors.text,
    primary: colors.primary,
    primarySolid: '#00bf63',
    mint: colors.mint,
    danger: '#8C3535',
    dangerBg: '#FBE8E5',
    dangerBorder: '#E9B9B4',
    dangerSubtext: '#785653',
    statusTomada: '#1E5F46',
    statusPrevista: '#BD2200',
    statusPendenteBg: '#FEF3C7',
    statusPendenteText: colors.ink,
    statusProximaBg: '#E0F2FE',
    statusProximaText: colors.ink,
    pageGradient: semGradiente
      ? undefined
      : [
          'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
          'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
        ].join(', '),
    nextCardGradient: semGradiente
      ? undefined
      : [
          'radial-gradient(ellipse at 80% 50%, #00bf633b 0%, #00bf6303 65%)',
          'radial-gradient(ellipse at 70% 5%, #bef3be 0%, #b8f0a200 65%)',
          'radial-gradient(ellipse at 0% 100%, #ddf8d2 0%, #d3ffc200 75%)',
          'radial-gradient(ellipse at 100% 0%, #eeffe8 0%, #eeffe800 65%)',
        ].join(', '),
  };
}

export function getThemePalette(
  tema: TemaApp,
  altoContraste: boolean,
  modoDaltonismo: ModoDaltonismo = 'nenhum',
  modoDislexia = false,
): ThemePalette {
  const acentos = obterAcentos(tema, altoContraste, modoDaltonismo, modoDislexia);

  // Superfícies: escuro + alto contraste
  if (tema === 'escuro' && altoContraste) {
    return {
      ...acentos,
      ink: '#FFFFFF',
      border: '#FFFFFF',
      white: '#141414',
      black: '#000000',
      muted: '#E5E7EB',
      inactive: '#FFFFFF',
      back: '#0A0A0A',
      pageBg: '#000000',
      cardBg: '#0A0A0A',
      overlay: '#000000B3',
      divider: '#FFFFFF66',
      isDark: true,
      isHighContrast: true,
      isDyslexia: modoDislexia,
      daltonismo: modoDaltonismo,
      borderWidth: 2,
    };
  }

  // Superfícies: escuro (com suavização para dislexia quando ativo)
  if (tema === 'escuro') {
    return {
      ...acentos,
      ink: modoDislexia ? '#F5F0E6' : '#ECFDF5',
      border: modoDislexia ? '#3B3F46' : '#2B463E',
      white: modoDislexia ? '#22262C' : '#182A25',
      black: '#000000',
      muted: modoDislexia ? '#C8C2B8' : '#9FB8AF',
      inactive: modoDislexia ? '#3B3F46' : '#2B463E',
      back: modoDislexia ? '#1C2025' : '#12201C',
      pageBg: modoDislexia ? '#15181C' : '#0B1412',
      cardBg: modoDislexia ? '#1C2025' : '#12201C',
      overlay: '#00000088',
      divider: modoDislexia ? '#32373E' : '#223832',
      isDark: true,
      isHighContrast: false,
      isDyslexia: modoDislexia,
      daltonismo: modoDaltonismo,
      borderWidth: 1,
    };
  }

  // Superfícies: claro + alto contraste
  if (altoContraste) {
    return {
      ...acentos,
      ink: '#000000',
      border: '#000000',
      white: modoDislexia ? '#FDF8EC' : '#FFFFFF',
      black: '#000000',
      muted: '#1F2937',
      inactive: '#000000',
      back: modoDislexia ? '#FDF8EC' : '#FFFFFF',
      pageBg: modoDislexia ? '#FDF8EC' : '#FFFFFF',
      cardBg: modoDislexia ? '#FFFDF5' : '#FFFFFF',
      overlay: '#00000099',
      divider: '#00000044',
      isDark: false,
      isHighContrast: true,
      isDyslexia: modoDislexia,
      daltonismo: modoDaltonismo,
      borderWidth: 2,
    };
  }

  // Superfícies: claro + Modo Dislexia (fundo creme anti-reflexo)
  if (modoDislexia) {
    return {
      ...acentos,
      ink: '#1C1917',
      border: '#C7BEA8',
      white: '#F5ECD7',
      black: '#000000',
      muted: '#4B453C',
      inactive: '#D6CEBA',
      back: '#FAF2DC',
      pageBg: '#FDF6E3',
      cardBg: '#FFFBF0',
      overlay: '#00000055',
      divider: '#E6DEC8',
      isDark: false,
      isHighContrast: false,
      isDyslexia: true,
      daltonismo: modoDaltonismo,
      borderWidth: 1,
    };
  }

  // Superfícies: claro padrão (identidade original)
  return {
    ...acentos,
    ink: colors.ink,
    border: colors.border,
    white: colors.white,
    black: colors.black,
    muted: colors.muted,
    inactive: colors.inactive,
    back: colors.back,
    pageBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    overlay: '#00000055',
    divider: '#EEF2F0',
    isDark: false,
    isHighContrast: false,
    isDyslexia: false,
    daltonismo: modoDaltonismo,
    borderWidth: 1,
  };
}