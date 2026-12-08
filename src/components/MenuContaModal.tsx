import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Check,
  ChevronRight,
  LogOut,
  UserRound,
  Users,
  X,
} from 'lucide-react-native';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';

import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

type DependenteItem = {
  id: string;
  nome: string;
  dataNascimento?: Date;
  sexo?: string;
  cor: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onMeuPerfil: () => void;
  onGerenciarDependentes: () => void;
  onSair: () => void;
};

function converterParaDate(valor: any): Date | undefined {
  if (!valor) return undefined;
  if (typeof valor.toDate === 'function') return valor.toDate();
  if (valor instanceof Date) return valor;
  if (typeof valor === 'string' && valor.includes('/')) {
    const [dia, mes, ano] = valor.split('/').map(Number);
    if (dia && mes && ano) return new Date(ano, mes - 1, dia);
  }
  const dt = new Date(valor);
  return isNaN(dt.getTime()) ? undefined : dt;
}

export function MenuContaModal({
  visible,
  onClose,
  onMeuPerfil,
  onGerenciarDependentes,
  onSair,
}: Props) {
  const { perfilAtivo, selecionarPerfil, voltarParaUsuario } = usePerfilAtivo();
  const { palette, fs, modalAnimationType } = useAcessibilidade();

  const [nomeTitular, setNomeTitular] = useState('Minha conta');
  const [emailTitular, setEmailTitular] = useState('');
  const [dependentes, setDependentes] = useState<DependenteItem[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let ativo = true;

    async function carregarPerfis() {
      const user = auth.currentUser;
      if (!user) return;

      setCarregando(true);
      try {
        const userSnap = await getDoc(doc(db, 'usuarios', user.uid));
        if (ativo) {
          if (userSnap.exists()) {
            const d = userSnap.data();
            setNomeTitular(d.nome || 'Minha conta');
            setEmailTitular(d.email || user.email || '');
          } else {
            setEmailTitular(user.email || '');
          }
        }

        const qDep = query(
          collection(db, 'dependentes'),
          where('responsavelUID', '==', user.uid),
        );
        const depSnap = await getDocs(qDep);

        if (ativo) {
          const lista: DependenteItem[] = depSnap.docs.map(docSnap => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              nome: d.nome || 'Dependente',
              dataNascimento: converterParaDate(d.dataNascimento),
              sexo: d.sexo || '',
              cor: d.cor || '#BD2200',
            };
          });
          setDependentes(lista);
        }
      } catch (erro) {
        console.error('Erro ao carregar perfis no menu da conta:', erro);
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarPerfis();
    return () => {
      ativo = false;
    };
  }, [visible]);

  function confirmarSaida() {
    Alert.alert('Sair da conta', 'Deseja encerrar sua sessão na ImuniDigital?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          onClose();
          onSair();
        },
      },
    ]);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimationType}
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: palette.overlay }]}>
        <Pressable style={styles.backdrop} onPress={onClose} />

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
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.title, { color: palette.ink, fontSize: fs(18) }]}
              >
                Conta
              </Text>
              {emailTitular ? (
                <Text
                  style={[
                    styles.subtitle,
                    { color: palette.muted, fontSize: fs(12) },
                  ]}
                  numberOfLines={1}
                >
                  {emailTitular}
                </Text>
              ) : null}
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Fechar menu da conta"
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
            {/* Ações da conta */}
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
              <Pressable
                onPress={() => {
                  onClose();
                  onMeuPerfil();
                }}
                accessibilityRole="button"
                style={[styles.actionRow, { borderBottomColor: palette.divider }]}
              >
                <View style={[styles.iconPill, { backgroundColor: palette.mint }]}>
                  <UserRound size={18} color={palette.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.actionTitle,
                      { color: palette.ink, fontSize: fs(15) },
                    ]}
                  >
                    Meu perfil
                  </Text>
                  <Text
                    style={[
                      styles.actionSub,
                      { color: palette.muted, fontSize: fs(12) },
                    ]}
                  >
                    Dados da conta principal
                  </Text>
                </View>
                <ChevronRight size={18} color={palette.muted} />
              </Pressable>

              <Pressable
                onPress={() => {
                  onClose();
                  onGerenciarDependentes();
                }}
                accessibilityRole="button"
                style={styles.actionRowLast}
              >
                <View style={[styles.iconPill, { backgroundColor: palette.mint }]}>
                  <Users size={18} color={palette.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.actionTitle,
                      { color: palette.ink, fontSize: fs(15) },
                    ]}
                  >
                    Gerenciar dependentes
                  </Text>
                  <Text
                    style={[
                      styles.actionSub,
                      { color: palette.muted, fontSize: fs(12) },
                    ]}
                  >
                    Adicionar ou editar perfis vinculados
                  </Text>
                </View>
                <ChevronRight size={18} color={palette.muted} />
              </Pressable>
            </View>

            {/* Trocar perfil */}
            <Text
              style={[
                styles.sectionLabel,
                { color: palette.muted, fontSize: fs(11) },
              ]}
            >
              TROCAR PERFIL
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
              {carregando ? (
                <ActivityIndicator
                  color={palette.primarySolid}
                  style={{ marginVertical: 16 }}
                />
              ) : (
                <>
                  {/* Perfil principal */}
                  <Pressable
                    onPress={() => {
                      voltarParaUsuario();
                      onClose();
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.profileRow,
                      dependentes.length > 0 && {
                        borderBottomWidth: 1,
                        borderBottomColor: palette.divider,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorDot,
                        { backgroundColor: palette.primarySolid },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.actionTitle,
                          { color: palette.ink, fontSize: fs(14) },
                        ]}
                      >
                        {nomeTitular}
                      </Text>
                      <Text
                        style={[
                          styles.actionSub,
                          { color: palette.muted, fontSize: fs(12) },
                        ]}
                      >
                        Perfil principal
                      </Text>
                    </View>
                    {!perfilAtivo && (
                      <View
                        style={[
                          styles.activePill,
                          { backgroundColor: palette.mint },
                        ]}
                      >
                        <Check size={14} color={palette.text} />
                        <Text
                          style={[
                            styles.activePillText,
                            { color: palette.text, fontSize: fs(11) },
                          ]}
                        >
                          Ativo
                        </Text>
                      </View>
                    )}
                  </Pressable>

                  {/* Dependentes vinculados */}
                  {dependentes.map((dep, idx) => {
                    const ativo =
                      perfilAtivo?.tipo === 'dependente' &&
                      perfilAtivo.id === dep.id;

                    return (
                      <Pressable
                        key={dep.id}
                        onPress={() => {
                          selecionarPerfil({
                            tipo: 'dependente',
                            id: dep.id,
                            nome: dep.nome,
                            dataNascimento: dep.dataNascimento,
                            sexo: dep.sexo,
                            cor: dep.cor,
                          });
                          onClose();
                        }}
                        accessibilityRole="button"
                        style={[
                          styles.profileRow,
                          idx < dependentes.length - 1 && {
                            borderBottomWidth: 1,
                            borderBottomColor: palette.divider,
                          },
                        ]}
                      >
                        <View
                          style={[styles.colorDot, { backgroundColor: dep.cor }]}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.actionTitle,
                              { color: palette.ink, fontSize: fs(14) },
                            ]}
                          >
                            {dep.nome}
                          </Text>
                          <Text
                            style={[
                              styles.actionSub,
                              { color: palette.muted, fontSize: fs(12) },
                            ]}
                          >
                            Dependente
                          </Text>
                        </View>
                        {ativo && (
                          <View
                            style={[
                              styles.activePill,
                              { backgroundColor: palette.mint },
                            ]}
                          >
                            <Check size={14} color={palette.text} />
                            <Text
                              style={[
                                styles.activePillText,
                                { color: palette.text, fontSize: fs(11) },
                              ]}
                            >
                              Ativo
                            </Text>
                          </View>
                        )}
                      </Pressable>
                    );
                  })}
                </>
              )}
            </View>

            {/* Sair */}
            <Pressable
              onPress={confirmarSaida}
              accessibilityRole="button"
              accessibilityLabel="Sair da conta"
              style={[
                styles.logoutBtn,
                {
                  backgroundColor: palette.dangerBg,
                  borderColor: palette.dangerBorder,
                  borderWidth: palette.borderWidth,
                },
              ]}
            >
              <LogOut size={18} color={palette.danger} />
              <Text
                style={[
                  styles.logoutText,
                  { color: palette.danger, fontSize: fs(15) },
                ]}
              >
                Sair
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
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
    gap: 12,
    marginBottom: 16,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 2,
  },
  closeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
  },
  actionRowLast: {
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
  actionTitle: {
    fontWeight: '700',
  },
  actionSub: {
    marginTop: 2,
  },
  sectionLabel: {
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  colorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activePillText: {
    fontWeight: '700',
  },
  logoutBtn: {
    minHeight: 48,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  logoutText: {
    fontWeight: '700',
  },
});