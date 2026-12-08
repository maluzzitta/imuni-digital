import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { colors } from '../theme/colors';

import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  onCadastroConcluido: () => void;
};

const opcoesSexo = ['masculino', 'feminino'] as const;
const TAMANHO_MINIMO_SENHA = 8;

function validarDataNascimento(texto: string): boolean {
  const partes = texto.split('/');
  if (partes.length !== 3) return false;

  const [dia, mes, ano] = partes.map(Number);
  const anoAtual = new Date().getFullYear();
  if (
    !dia ||
    !mes ||
    !ano ||
    ano < 1900 ||
    ano > anoAtual ||
    mes < 1 ||
    mes > 12 ||
    dia < 1 ||
    dia > 31
  ) {
    return false;
  }

  const data = new Date(ano, mes - 1, dia);
  return (
    data.getFullYear() === ano &&
    data.getMonth() === mes - 1 &&
    data.getDate() === dia &&
    data.getTime() <= Date.now()
  );
}

export default function CadastroScreen({ onCadastroConcluido }: Props) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmSenha, setConfirmSenha] = useState('');
  const [sexo, setSexo] = useState<'masculino' | 'feminino' | ''>('');
  const [gestante, setGestante] = useState(false);
  const [birthDate, setBirthDate] = useState('');

  const [carregando, setCarregando] = useState(false);

  const senhaCurta = senha.length > 0 && senha.length < TAMANHO_MINIMO_SENHA;
  const senhasDivergentes = confirmSenha.length > 0 && senha !== confirmSenha;

  function selecionarSexo(valor: 'masculino' | 'feminino') {
    setSexo(valor);
    if (valor !== 'feminino') {
      setGestante(false);
    }
  }

  function handleBirthDateChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    const formattedDate = digits
      .replace(/^(\d{2})(\d)/, '$1/$2')
      .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
    setBirthDate(formattedDate);
  }

  const handleCriarConta = async () => {
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();
    const confirmEmailLimpo = confirmEmail.trim().toLowerCase();

    if (
      !nomeLimpo ||
      !emailLimpo ||
      !confirmEmailLimpo ||
      !senha ||
      !confirmSenha ||
      !birthDate ||
      !sexo
    ) {
      Alert.alert(
        'Atenção',
        'Por favor, preencha todos os campos, incluindo a confirmação de senha e o sexo.',
      );
      return;
    }

    if (emailLimpo !== confirmEmailLimpo) {
      Alert.alert('Atenção', 'Os emails digitados não coincidem.');
      return;
    }

    if (senha.length < TAMANHO_MINIMO_SENHA) {
      Alert.alert(
        'Senha inválida',
        `A senha deve possuir no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`,
      );
      return;
    }

    if (senha !== confirmSenha) {
      Alert.alert(
        'Senhas não coincidem',
        'A confirmação de senha deve ser exatamente igual à senha informada.',
      );
      return;
    }

    if (!validarDataNascimento(birthDate)) {
      Alert.alert('Atenção', 'Informe uma data de nascimento válida (DD/MM/AAAA).');
      return;
    }

    setCarregando(true);

    try {
      // 1. Cria a conta no Firebase Authentication (somente após todas as validações)
      const credenciais = await createUserWithEmailAndPassword(auth, emailLimpo, senha);
      const user = credenciais.user;

      // 2. Salva o perfil completo do usuário no Firestore
      await setDoc(doc(db, 'usuarios', user.uid), {
        nome: nomeLimpo,
        email: emailLimpo,
        dataNascimento: birthDate,
        sexo,
        gestante: sexo === 'feminino' ? gestante : false,
        criadoEm: new Date(),
      });

      // Limpa os campos antes de avançar para a etapa de registro do histórico
      setNome('');
      setEmail('');
      setConfirmEmail('');
      setSenha('');
      setConfirmSenha('');
      setSexo('');
      setGestante(false);
      setBirthDate('');

      Alert.alert(
        'Cadastro realizado!',
        'Agora você pode registrar seu histórico de vacinas ou pular essa etapa para fazer login.',
      );

      onCadastroConcluido();
    } catch (error: any) {
      console.error('Erro ao criar conta:', error);
      if (error.code === 'auth/email-already-in-use') {
        Alert.alert('Erro', 'Este email já possui uma conta.');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Erro', 'Informe um endereço de email válido.');
      } else if (error.code === 'auth/weak-password') {
        Alert.alert(
          'Senha inválida',
          `A senha deve possuir no mínimo ${TAMANHO_MINIMO_SENHA} caracteres.`,
        );
      } else {
        Alert.alert('Erro', 'Falha ao criar conta. Verifique sua conexão.');
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <View>
      <AuthField
        label="NOME COMPLETO"
        autoCapitalize="words"
        autoComplete="name"
        value={nome}
        onChangeText={setNome}
        editable={!carregando}
      />

      <AuthField
        label="EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        editable={!carregando}
      />

      <AuthField
        label="CONFIRMAÇÃO DE EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        value={confirmEmail}
        onChangeText={setConfirmEmail}
        editable={!carregando}
      />

      <AuthField
        label="SENHA"
        placeholder="Mínimo de 8 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        value={senha}
        onChangeText={setSenha}
        editable={!carregando}
      />
      {senhaCurta && (
        <Text style={styles.validationError}>
          A senha deve ter no mínimo {TAMANHO_MINIMO_SENHA} caracteres.
        </Text>
      )}

      <AuthField
        label="CONFIRMAÇÃO DE SENHA"
        placeholder="Digite a senha novamente"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        value={confirmSenha}
        onChangeText={setConfirmSenha}
        editable={!carregando}
      />
      {senhasDivergentes && (
        <Text style={styles.validationError}>
          As senhas digitadas não coincidem.
        </Text>
      )}

      <Text style={styles.fieldLabel}>SEXO</Text>
      <View style={styles.sexoRow}>
        {opcoesSexo.map(opcao => (
          <Pressable
            key={opcao}
            disabled={carregando}
            onPress={() => selecionarSexo(opcao)}
            style={[styles.sexoOption, sexo === opcao && styles.sexoSelected]}
          >
            <Text style={styles.sexoText}>
              {opcao === 'feminino' ? 'Feminino' : 'Masculino'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.sexoHint}>
        Solicitamos essa informação apenas para calcular as sugestões de vacinas recomendadas para o seu perfil.
      </Text>

      {sexo === 'feminino' && (
        <View style={styles.gestanteBox}>
          <View style={styles.gestanteTextos}>
            <Text style={styles.gestanteTitulo}>Está gestante?</Text>
            <Text style={styles.gestanteSubtitulo}>
              Ativa recomendações do pré-natal (dTpa e VVSR) e oculta vacinas contraindicadas na gestação.
            </Text>
          </View>
          <Switch
            value={gestante}
            onValueChange={setGestante}
            disabled={carregando}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      )}

      <AuthField
        label="DATA DE NASCIMENTO"
        placeholder="DD/MM/AAAA"
        keyboardType="number-pad"
        maxLength={10}
        value={birthDate}
        onChangeText={handleBirthDateChange}
        editable={!carregando}
      />

      <Text style={styles.registrationNote}>
        Na próxima etapa, você poderá registrar seu histórico de vacinas ou pular para ir ao login.
      </Text>

      {carregando ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 20 }} />
      ) : (
        <PrimaryButton label="Cadastrar" onPress={handleCriarConta} />
      )}

      <GoogleLoginButton />
    </View>
  );
}

const styles = StyleSheet.create({
  validationError: {
    color: '#8C3535',
    fontSize: 12,
    fontWeight: '600',
    marginTop: -10,
    marginBottom: 14,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 8,
  },
  sexoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  sexoOption: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.back,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sexoSelected: {
    backgroundColor: colors.mint,
    borderColor: colors.primary,
  },
  sexoText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  sexoHint: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12,
  },
  gestanteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.back,
  },
  gestanteTextos: {
    flex: 1,
    gap: 4,
  },
  gestanteTitulo: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  gestanteSubtitulo: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  registrationNote: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
});