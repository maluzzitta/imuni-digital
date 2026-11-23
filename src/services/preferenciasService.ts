import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@imunidigital:preferencias-lembretes:v1';

export type HorarioPadraoLembrete = '06:00' | '09:00' | '13:00' | '18:00';

export const HORARIOS_PADRAO_LEMBRETE: readonly HorarioPadraoLembrete[] = [
  '06:00',
  '09:00',
  '13:00',
  '18:00',
] as const;

export type PreferenciasLembretes = {
  notificacoesAtivas: boolean;
  horarioPadrao: HorarioPadraoLembrete;
};

export const PREFERENCIAS_LEMBRETES_PADRAO: PreferenciasLembretes = {
  notificacoesAtivas: true,
  horarioPadrao: '09:00',
};

function validarHorario(valor: unknown): HorarioPadraoLembrete {
  if (
    typeof valor === 'string' &&
    (HORARIOS_PADRAO_LEMBRETE as readonly string[]).includes(valor)
  ) {
    return valor as HorarioPadraoLembrete;
  }
  return PREFERENCIAS_LEMBRETES_PADRAO.horarioPadrao;
}

export async function carregarPreferenciasLembretes(): Promise<PreferenciasLembretes> {
  try {
    const salvo = await AsyncStorage.getItem(STORAGE_KEY);
    if (!salvo) return PREFERENCIAS_LEMBRETES_PADRAO;

    const parsed = JSON.parse(salvo);
    return {
      notificacoesAtivas:
        typeof parsed.notificacoesAtivas === 'boolean'
          ? parsed.notificacoesAtivas
          : PREFERENCIAS_LEMBRETES_PADRAO.notificacoesAtivas,
      horarioPadrao: validarHorario(parsed.horarioPadrao),
    };
  } catch (erro) {
    console.warn('Não foi possível carregar preferências de lembretes:', erro);
    return PREFERENCIAS_LEMBRETES_PADRAO;
  }
}

export async function salvarPreferenciasLembretes(
  preferencias: PreferenciasLembretes,
): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferencias));
  } catch (erro) {
    console.warn('Não foi possível salvar preferências de lembretes:', erro);
  }
}