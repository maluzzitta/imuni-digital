export type TemaApp = 'claro' | 'escuro';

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
  background:
    'linear-gradient(to bottom, #E0F2EC 0%, #F4FAF8 60%, #FFFFFF 100%)',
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
  overlay: string;
  divider: string;
  pageGradient?: string;
  nextCardGradient?: string;
  isDark: boolean;
  isHighContrast: boolean;
  borderWidth: number;
};

export function getThemePalette(tema: TemaApp, altoContraste: boolean): ThemePalette {
  if (tema === 'escuro' && altoContraste) {
    return {
      ink: '#FFFFFF',
      border: '#FFFFFF',
      text: '#4ADE80',
      primary: '#22C55E',
      primarySolid: '#22C55E',
      white: '#141414',
      black: '#000000',
      muted: '#E5E7EB',
      inactive: '#FFFFFF',
      mint: '#052E16',
      back: '#0A0A0A',
      pageBg: '#000000',
      cardBg: '#0A0A0A',
      danger: '#FCA5A5',
      dangerBg: '#2A0A0A',
      dangerBorder: '#F87171',
      dangerSubtext: '#FECACA',
      overlay: '#000000B3',
      divider: '#FFFFFF66',
      pageGradient: undefined,
      nextCardGradient: undefined,
      isDark: true,
      isHighContrast: true,
      borderWidth: 2,
    };
  }

  if (tema === 'escuro') {
    return {
      ink: '#ECFDF5',
      border: '#2B463E',
      text: '#6EE7B7',
      primary: '#10B981',
      primarySolid: '#10B981',
      white: '#182A25',
      black: '#000000',
      muted: '#9FB8AF',
      inactive: '#2B463E',
      mint: '#14332A',
      back: '#12201C',
      pageBg: '#0B1412',
      cardBg: '#12201C',
      danger: '#FCA5A5',
      dangerBg: '#2C1618',
      dangerBorder: '#7F1D1D',
      dangerSubtext: '#FECACA',
      overlay: '#00000088',
      divider: '#223832',
      pageGradient: [
        'radial-gradient(ellipse at 0% 0%, #14332A 15%, #0B141200 75%)',
        'radial-gradient(ellipse at 100% 100%, #14332A 15%, #0B141200 75%)',
      ].join(', '),
      nextCardGradient: [
        'radial-gradient(ellipse at 80% 50%, #10B98133 0%, #10B98105 65%)',
        'radial-gradient(ellipse at 0% 100%, #14332A 0%, #14332A00 75%)',
      ].join(', '),
      isDark: true,
      isHighContrast: false,
      borderWidth: 1,
    };
  }

  if (altoContraste) {
    return {
      ink: '#000000',
      border: '#000000',
      text: '#064E3B',
      primary: '#047857',
      primarySolid: '#047857',
      white: '#FFFFFF',
      black: '#000000',
      muted: '#1F2937',
      inactive: '#000000',
      mint: '#D1FAE5',
      back: '#FFFFFF',
      pageBg: '#FFFFFF',
      cardBg: '#FFFFFF',
      danger: '#7F1D1D',
      dangerBg: '#FEE2E2',
      dangerBorder: '#7F1D1D',
      dangerSubtext: '#450A0A',
      overlay: '#00000099',
      divider: '#00000044',
      pageGradient: undefined,
      nextCardGradient: undefined,
      isDark: false,
      isHighContrast: true,
      borderWidth: 2,
    };
  }

  // Tema claro padrão (identidade original ImuniDigital)
  return {
    ink: colors.ink,
    border: colors.border,
    text: colors.text,
    primary: colors.primary,
    primarySolid: '#00bf63',
    white: colors.white,
    black: colors.black,
    muted: colors.muted,
    inactive: colors.inactive,
    mint: colors.mint,
    back: colors.back,
    pageBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    danger: '#8C3535',
    dangerBg: '#FBE8E5',
    dangerBorder: '#E9B9B4',
    dangerSubtext: '#785653',
    overlay: '#00000055',
    divider: '#EEF2F0',
    pageGradient: [
      'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
      'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
    ].join(', '),
    nextCardGradient: [
      'radial-gradient(ellipse at 80% 50%, #00bf633b 0%, #00bf6303 65%)',
      'radial-gradient(ellipse at 70% 5%, #bef3be 0%, #b8f0a200 65%)',
      'radial-gradient(ellipse at 0% 100%, #ddf8d2 0%, #d3ffc200 75%)',
      'radial-gradient(ellipse at 100% 0%, #eeffe8 0%, #eeffe800 65%)',
    ].join(', '),
    isDark: false,
    isHighContrast: false,
    borderWidth: 1,
  };
}