import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  Bell,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react-native';

import { type ThemePalette } from '../theme/colors';
import {
  HORARIOS_PADRAO_LEMBRETE,
  type PreferenciasLembretes,
} from '../services/preferenciasService';
import {
  contarNotificacoesAgendadas,
  enviarNotificacaoTeste,
  obterStatusPermissaoNotificacao,
  solicitarPermissaoNotificacao,
  type StatusPermissaoNotificacao,
} from '../services/lembretesService';

export type SecaoComplementarMenu =
  | 'configuracoes'
  | 'ajuda'
  | 'sobre'
  | 'privacidade';

type Props = {
  secao: SecaoComplementarMenu;
  palette: ThemePalette;
  fs: (base: number) => number;
  preferenciasLembretes: PreferenciasLembretes;
  onAtualizarPreferencias: (parcial: Partial<PreferenciasLembretes>) => void;
  onRestaurarPreferencias: () => void;
};

const TOPICOS_AJUDA = [
  {
    id: 'registrar',
    pergunta: 'Como registrar uma vacina tomada?',
    resposta:
      'Acesse a aba Vacinas, digite o nome para escolher uma vacina oficial do Calendário do SUS ou informe uma vacina particular/personalizada, preencha a data de aplicação e a dose, ou toque em Escaneamento para ler a foto do comprovante.',
  },
  {
    id: 'proxima',
    pergunta: 'Como funciona o card "Próxima vacina"?',
    resposta:
      'O aplicativo analisa a data de nascimento, o sexo, o status de gestação (quando informado) e o histórico de doses do perfil ativo para indicar a próxima vacina recomendada segundo o Calendário Nacional de Vacinação do SUS 2026.',
  },
  {
    id: 'calendario',
    pergunta: 'O que significam "Prevista" e "Tomada" no calendário?',
    resposta:
      '"Tomada" marca a data em que uma vacina já foi registrada no seu histórico. "Prevista" marca a data para a qual você criou um lembrete. Todos os registros exibidos correspondem exclusivamente ao perfil ativo.',
  },
  {
    id: 'lembretes',
    pergunta: 'Como criar lembretes de vacinas?',
    resposta:
      'No Calendário Inteligente, abra a aba Recomendadas e toque em "Lembrar-me" em qualquer vacina, ou vá em Lembretes para agendar um aviso personalizado. Você pode escolher data, horário e enviar o evento ao Google Agenda.',
  },
  {
    id: 'dependentes',
    pergunta: 'Como acompanhar dependentes e trocar de perfil?',
    resposta:
      'Cadastre dependentes na aba Dependentes. Para alternar entre o seu perfil e o de um dependente, toque no card do dependente no Início ou use a opção "Trocar perfil" no botão de perfil no canto superior direito.',
  },
  {
    id: 'sus',
    pergunta: 'Onde consultar o calendário oficial do SUS?',
    resposta:
      'No topo da tela Calendário, toque em "Calendário Nacional do SUS 2026" para consultar as 21 vacinas gratuitas, faixas etárias, esquemas de doses, contraindicações e orientações gerais.',
  },
] as const;

const RECURSOS_SOBRE = [
  'Caderneta digital com registro manual (sugestões do SUS e vacinas personalizadas) e leitura por escaneamento.',
  'Cálculo automático de próximas vacinas conforme o Calendário Nacional de Vacinação do SUS 2026.',
  'Gestão de dependentes com troca rápida de perfil e isolamento de histórico.',
  'Calendário inteligente com agendamento de lembretes, notificações locais e integração com Google Agenda.',
  'Guia interativo das 21 vacinas do SUS e recursos de acessibilidade salvos no dispositivo.',
] as const;

const SECOES_PRIVACIDADE = [
  {
    id: 'dados',
    titulo: 'Dados coletados e finalidade',
    texto:
      'Utilizamos apenas as informações cadastradas por você (nome, e-mail, data de nascimento, sexo, status de gestante quando aplicável, dependentes, histórico de vacinas e lembretes) com a finalidade exclusiva de autenticar sua conta, organizar a caderneta e calcular recomendações vacinais.',
  },
  {
    id: 'armazenamento',
    titulo: 'Armazenamento e proteção',
    texto:
      'O acesso é protegido por autenticação no Firebase Authentication e os registros da conta são armazenados no Cloud Firestore vinculados ao seu identificador de usuário. Preferências de acessibilidade e de lembretes ficam salvas localmente no seu aparelho.',
  },
  {
    id: 'permissoes',
    titulo: 'Uso de permissões do dispositivo',
    texto:
      'A câmera e a galeria só são acessadas quando você aciona o escaneamento de comprovante ou caderneta para extração de texto. As notificações são utilizadas exclusivamente para disparar os lembretes agendados por você.',
  },
  {
    id: 'direitos',
    titulo: 'Controle sobre seus dados (LGPD)',
    texto:
      'Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você pode consultar e editar suas informações em "Meu perfil", atualizar dependentes, excluir lembretes e encerrar sua sessão com segurança pela opção "Sair".',
  },
] as const;

export function MenuOpcoesComplementares({
  secao,
  palette,
  fs,
  preferenciasLembretes,
  onAtualizarPreferencias,
  onRestaurarPreferencias,
}: Props) {
  const [statusPermissao, setStatusPermissao] =
    useState<StatusPermissaoNotificacao>('undetermined');
  const [totalAgendadas, setTotalAgendadas] = useState<number>(0);
  const [testando, setTestando] = useState(false);
  const [ajudaAbertaId, setAjudaAbertaId] = useState<string | null>(
    TOPICOS_AJUDA[0].id,
  );

  async function atualizarDiagnosticoNotificacoes() {
    const [status, qtd] = await Promise.all([
      obterStatusPermissaoNotificacao(),
      contarNotificacoesAgendadas(),
    ]);
    setStatusPermissao(status);
    setTotalAgendadas(qtd);
  }

  useEffect(() => {
    if (secao !== 'configuracoes') return;
    atualizarDiagnosticoNotificacoes();
  }, [secao]);

  async function alternarNotificacoes(ativo: boolean) {
    if (ativo && Platform.OS !== 'web') {
      const status = await solicitarPermissaoNotificacao();
      setStatusPermissao(status);
    }
    onAtualizarPreferencias({ notificacoesAtivas: ativo });
  }

  async function handleSolicitarPermissao() {
    const status = await solicitarPermissaoNotificacao();
    setStatusPermissao(status);
  }

  async function handleTestarNotificacao() {
    if (testando) return;
    setTestando(true);
    try {
      const res = await enviarNotificacaoTeste();
      await atualizarDiagnosticoNotificacoes();
      Alert.alert(res.sucesso ? 'Teste enviado' : 'Atenção', res.mensagem);
    } finally {
      setTestando(false);
    }
  }

  if (secao === 'configuracoes') {
    const rotuloPermissao =
      statusPermissao === 'granted'
        ? 'Permitidas no aparelho'
        : statusPermissao === 'denied'
          ? 'Bloqueadas nas configurações do sistema'
          : statusPermissao === 'indisponivel'
            ? 'Notificações locais disponíveis apenas no aplicativo móvel'
            : 'Aguardando autorização do sistema';

    return (
      <View>
        {/* Notificações locais */}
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
          <View style={styles.switchRow}>
            <View style={[styles.iconBox, { backgroundColor: palette.mint }]}>
              <Bell size={18} color={palette.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(14) }]}>
                Notificações de lembretes
              </Text>
              <Text
                style={[
                  styles.cardSubtitle,
                  { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
                ]}
              >
                Dispara alertas no aparelho na data e hora dos novos lembretes.
              </Text>
            </View>
            <Switch
              value={preferenciasLembretes.notificacoesAtivas}
              onValueChange={alternarNotificacoes}
              accessibilityLabel="Ativar ou desativar notificações de lembretes"
              trackColor={{ false: palette.border, true: palette.primarySolid }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.statusStrip, { borderTopColor: palette.divider }]}>
            <Text style={[styles.statusText, { color: palette.muted, fontSize: fs(12) }]}>
              Status no sistema:{' '}
              <Text style={{ color: palette.ink, fontWeight: '700' }}>
                {rotuloPermissao}
              </Text>
            </Text>

            {Platform.OS !== 'web' && (
              <Text style={[styles.statusText, { color: palette.muted, fontSize: fs(12) }]}>
                Notificações na fila do aparelho:{' '}
                <Text style={{ color: palette.ink, fontWeight: '700' }}>
                  {totalAgendadas}
                </Text>
              </Text>
            )}

            <View style={styles.actionsWrap}>
              {Platform.OS !== 'web' && (
                <Pressable
                  onPress={handleTestarNotificacao}
                  disabled={testando}
                  accessibilityRole="button"
                  style={[
                    styles.inlineBtn,
                    {
                      backgroundColor: palette.mint,
                      borderColor: palette.primarySolid,
                      opacity: testando ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.inlineBtnText, { color: palette.ink, fontSize: fs(12) }]}>
                    {testando ? 'Agendando teste...' : 'Testar notificação (em 5s)'}
                  </Text>
                </Pressable>
              )}

              {statusPermissao === 'undetermined' && Platform.OS !== 'web' && (
                <Pressable
                  onPress={handleSolicitarPermissao}
                  accessibilityRole="button"
                  style={[
                    styles.inlineBtn,
                    {
                      backgroundColor: palette.white,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.inlineBtnText, { color: palette.ink, fontSize: fs(12) }]}>
                    Permitir notificações
                  </Text>
                </Pressable>
              )}

              {statusPermissao === 'denied' && Platform.OS !== 'web' && (
                <Pressable
                  onPress={() => Linking.openSettings()}
                  accessibilityRole="button"
                  style={[
                    styles.inlineBtn,
                    {
                      backgroundColor: palette.dangerBg,
                      borderColor: palette.dangerBorder,
                    },
                  ]}
                >
                  <Text style={[styles.inlineBtnText, { color: palette.danger, fontSize: fs(12) }]}>
                    Abrir configurações do aparelho
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* Google Agenda por padrão */}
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
          <View style={styles.switchRow}>
            <View style={[styles.iconBox, { backgroundColor: palette.mint }]}>
              <CalendarPlus size={18} color={palette.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(14) }]}>
                Google Agenda por padrão
              </Text>
              <Text
                style={[
                  styles.cardSubtitle,
                  { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
                ]}
              >
                Mantém a opção "Salvar no Google Agenda" marcada ao criar lembretes.
              </Text>
            </View>
            <Switch
              value={preferenciasLembretes.googleAgendaPadrao}
              onValueChange={valor =>
                onAtualizarPreferencias({ googleAgendaPadrao: valor })
              }
              accessibilityLabel="Ativar ou desativar Google Agenda por padrão"
              trackColor={{ false: palette.border, true: palette.primarySolid }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Horário padrão dos lembretes */}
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
            <Clock size={18} color={palette.text} />
            <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(14) }]}>
              Horário padrão dos lembretes
            </Text>
          </View>
          <Text
            style={[
              styles.cardSubtitle,
              { color: palette.muted, fontSize: fs(12), lineHeight: fs(17) },
            ]}
          >
            Usado como sugestão inicial ao agendar lembretes e atalhos rápidos.
          </Text>

          <View style={styles.chipRow}>
            {HORARIOS_PADRAO_LEMBRETE.map(horario => {
              const selecionado = preferenciasLembretes.horarioPadrao === horario;
              return (
                <Pressable
                  key={horario}
                  onPress={() => onAtualizarPreferencias({ horarioPadrao: horario })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selecionado }}
                  style={[
                    styles.timeChip,
                    {
                      borderColor: selecionado
                        ? palette.primarySolid
                        : palette.border,
                      borderWidth: selecionado ? 2 : 1,
                      backgroundColor: selecionado ? palette.mint : palette.white,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      { color: palette.ink, fontSize: fs(13) },
                    ]}
                  >
                    {horario}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          onPress={onRestaurarPreferencias}
          accessibilityRole="button"
          style={[styles.resetBtn, { borderColor: palette.border }]}
        >
          <RotateCcw size={15} color={palette.muted} />
          <Text style={[styles.resetText, { color: palette.muted, fontSize: fs(13) }]}>
            Restaurar preferências de lembretes
          </Text>
        </Pressable>
      </View>
    );
  }

  if (secao === 'ajuda') {
    return (
      <View>
        <Text
          style={[
            styles.introText,
            { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
          ]}
        >
          Toque em um tópico abaixo para ver como utilizar os recursos do ImuniDigital.
        </Text>

        {TOPICOS_AJUDA.map(item => {
          const aberto = ajudaAbertaId === item.id;
          return (
            <View
              key={item.id}
              style={[
                styles.card,
                {
                  backgroundColor: palette.cardBg,
                  borderColor: palette.border,
                  borderWidth: palette.borderWidth,
                },
              ]}
            >
              <Pressable
                onPress={() => setAjudaAbertaId(aberto ? null : item.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: aberto }}
                style={styles.faqHeader}
              >
                <Text
                  style={[
                    styles.cardTitle,
                    { flex: 1, color: palette.ink, fontSize: fs(14) },
                  ]}
                >
                  {item.pergunta}
                </Text>
                {aberto ? (
                  <ChevronUp size={18} color={palette.muted} />
                ) : (
                  <ChevronDown size={18} color={palette.muted} />
                )}
              </Pressable>

              {aberto && (
                <Text
                  style={[
                    styles.faqBody,
                    {
                      color: palette.muted,
                      borderTopColor: palette.divider,
                      fontSize: fs(13),
                      lineHeight: fs(19),
                    },
                  ]}
                >
                  {item.resposta}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    );
  }

  if (secao === 'sobre') {
    return (
      <View>
        <View
          style={[
            styles.highlightBox,
            {
              backgroundColor: palette.mint,
              borderColor: palette.isHighContrast ? palette.border : palette.primarySolid,
              borderWidth: palette.borderWidth,
            },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <Info size={18} color={palette.text} />
            <Text style={[styles.brandTitle, { color: palette.ink, fontSize: fs(17) }]}>
              ImuniDigital
            </Text>
          </View>
          <Text style={[styles.versionText, { color: palette.text, fontSize: fs(12) }]}>
            Versão 1.0.0 • Vacina em dia, saúde tranquila
          </Text>
          <Text
            style={[
              styles.bodyText,
              { color: palette.ink, fontSize: fs(13), lineHeight: fs(19), marginTop: 6 },
            ]}
          >
            Aplicativo desenvolvido para centralizar a caderneta de vacinação digital, facilitar o acompanhamento de dependentes e apoiar o controle de doses recomendadas pelo Calendário Nacional de Vacinação do SUS.
          </Text>
        </View>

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
          <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(14) }]}>
            Principais funcionalidades
          </Text>
          {RECURSOS_SOBRE.map((recurso, idx) => (
            <Text
              key={idx}
              style={[
                styles.bodyText,
                { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
              ]}
            >
              • {recurso}
            </Text>
          ))}
        </View>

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
          <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(13) }]}>
            Aviso informativo
          </Text>
          <Text
            style={[
              styles.bodyText,
              { color: palette.muted, fontSize: fs(12), lineHeight: fs(18) },
            ]}
          >
            As sugestões apresentadas têm caráter informativo e auxiliar. Para avaliação clínica individual, condições especiais ou atualização oficial da caderneta, procure uma Unidade Básica de Saúde (UBS).
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View>
      <View
        style={[
          styles.highlightBox,
          {
            backgroundColor: palette.mint,
            borderColor: palette.isHighContrast ? palette.border : palette.primarySolid,
            borderWidth: palette.borderWidth,
          },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <ShieldCheck size={18} color={palette.text} />
          <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(15) }]}>
            Proteção e tratamento de dados
          </Text>
        </View>
        <Text
          style={[
            styles.bodyText,
            { color: palette.ink, fontSize: fs(13), lineHeight: fs(19), marginTop: 4 },
          ]}
        >
          O ImuniDigital prioriza a transparência e a segurança no tratamento das suas informações pessoais e de saúde.
        </Text>
      </View>

      {SECOES_PRIVACIDADE.map(item => (
        <View
          key={item.id}
          style={[
            styles.card,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
              borderWidth: palette.borderWidth,
            },
          ]}
        >
          <Text style={[styles.cardTitle, { color: palette.ink, fontSize: fs(14) }]}>
            {item.titulo}
          </Text>
          <Text
            style={[
              styles.bodyText,
              { color: palette.muted, fontSize: fs(13), lineHeight: fs(19) },
            ]}
          >
            {item.texto}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 8,
  },
  highlightBox: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontWeight: '700',
  },
  brandTitle: {
    fontWeight: '700',
  },
  versionText: {
    fontWeight: '600',
  },
  cardSubtitle: {
    marginTop: 2,
  },
  statusStrip: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  statusText: {},
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  inlineBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  inlineBtnText: {
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  timeChip: {
    flex: 1,
    minWidth: 68,
    minHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipText: {
    fontWeight: '700',
  },
  resetBtn: {
    marginTop: 4,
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
  introText: {
    marginBottom: 12,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqBody: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  bodyText: {},
});