export interface Vacina {
  id: string;
  nome: string;
  dose: string;
  idadeRecomendada: string;
  status: 'pendente' | 'tomada' | 'atrasada';
}

// Função que gera a lista base de vacinas para o novo utilizador
export function gerarCalendarioInicial(): Vacina[] {
  return [
    {
      id: '1',
      nome: 'BCG',
      dose: 'Dose única',
      idadeRecomendada: 'Ao nascer',
      status: 'pendente',
    },
    {
      id: '2',
      nome: 'Hepatite B',
      dose: 'Ao nascer',
      idadeRecomendada: 'Ao nascer',
      status: 'pendente',
    },
    {
      id: '3',
      nome: 'Penta (DTP/Hep B/Hib)',
      dose: '1ª Dose',
      idadeRecomendada: '2 meses',
      status: 'pendente',
    },
    {
      id: '4',
      nome: 'Vacina Inativada Poliomielite (VIP)',
      dose: '1ª Dose',
      idadeRecomendada: '2 meses',
      status: 'pendente',
    },
    {
      id: '5',
      nome: 'Pneumocócica 10-valente',
      dose: '1ª Dose',
      idadeRecomendada: '2 meses',
      status: 'pendente',
    },
    {
      id: '6',
      nome: 'Rotavírus Humano',
      dose: '1ª Dose',
      idadeRecomendada: '2 meses',
      status: 'pendente',
    },
    {
      id: '7',
      nome: 'Meningocócica C',
      dose: '1ª Dose',
      idadeRecomendada: '3 meses',
      status: 'pendente',
    },
    {
      id: '8',
      nome: 'Febre Amarela',
      dose: '1ª Dose',
      idadeRecomendada: '9 meses',
      status: 'pendente',
    },
    {
      id: '9',
      nome: 'Tríplice Viral (Sarampo, Caxumba, Rubéola)',
      dose: '1ª Dose',
      idadeRecomendada: '12 meses',
      status: 'pendente',
    },
  ];
}