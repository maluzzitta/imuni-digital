import { Linking } from 'react-native';

export type EventoGoogleAgenda = {
  titulo: string;
  data: Date;
  duracaoMinutos?: number;
  descricao?: string;
  local?: string;
};

function formatarDataGoogle(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  const hora = String(data.getHours()).padStart(2, '0');
  const minuto = String(data.getMinutes()).padStart(2, '0');
  return `${ano}${mes}${dia}T${hora}${minuto}00`;
}

export function montarLinkGoogleAgenda({
  titulo,
  data,
  duracaoMinutos = 30,
  descricao = '',
  local = 'UBS / Sala de Vacina',
}: EventoGoogleAgenda): string {
  const inicio = formatarDataGoogle(data);
  const fim = formatarDataGoogle(
    new Date(data.getTime() + duracaoMinutos * 60 * 1000),
  );

  const query = [
    'action=TEMPLATE',
    `text=${encodeURIComponent(titulo)}`,
    `dates=${encodeURIComponent(`${inicio}/${fim}`)}`,
    `details=${encodeURIComponent(descricao)}`,
    `location=${encodeURIComponent(local)}`,
    `ctz=${encodeURIComponent('America/Sao_Paulo')}`,
  ].join('&');

  return `https://calendar.google.com/calendar/render?${query}`;
}

export async function abrirNoGoogleAgenda(
  evento: EventoGoogleAgenda,
): Promise<boolean> {
  const url = montarLinkGoogleAgenda(evento);
  try {
    await Linking.openURL(url);
    return true;
  } catch (erro) {
    console.error('Não foi possível abrir o Google Agenda:', erro);
    return false;
  }
}