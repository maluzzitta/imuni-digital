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

// Importações do Firebase
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  // avisa o App.tsx se o usuário quer escanear (onRegistrarVacinas) ou pular direto (onCadastrar)
  onRegistrarVacinas: () => void;
  onCadastrar: () => void;
};

const opcoesSexo = ['masculino', 'feminino'] as const;

export default function CadastroScreen({ onRegistrarVacinas, onCadastrar }: Props) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [sexo, setSexo] = useState<'masculino' | 'feminino' | ''>('');
  const [gestante, setGestante] = useState(false);
  const [birthDate, setBirthDate] = useState('');

  const [carregando, setCarregando] = useState(false);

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

  const handleCriarConta = async (acao: 'registrar' | 'pular') => {
    if (!nome || !email || !senha || !birthDate || !sexo) {
      Alert.alert('Atenção', 'Por favor, preencha todos os campos, incluindo o sexo.');
      return;
    }

    if (email !== confirmEmail) {
      Alert.alert('Atenção', 'Os emails digitados não coincidem.');
      return;
    }

    if (senha.length < 6) {
      Alert.alert('Atenção', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setCarregando(true);

    try {
      // 1. Cria a conta no cofre de Autenticação
      const credenciais = await createUserWithEmailAndPassword(auth, email.trim(), senha);
      const user = credenciais.user;

      // 2. Salva o perfil completo do usuário no Firestore
      await setDoc(doc(db, 'usuarios', user.uid), {
        nome: nome.trim(),
        email: email.trim(),
        dataNascimento: birthDate,
        sexo,
        gestante: sexo === 'feminino' ? gestante : false,
        criadoEm: new Date(),
      });

      Alert.alert('Sucesso!', 'Conta criada! Seja bem-vinda à ImuniDigital.');

      if (acao === 'registrar') {
        onRegistrarVacinas();
      } else {
        onCadastrar();
      }
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') {
        Alert.alert('Erro', 'Este email já possui uma conta.');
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
      />

      <AuthField
        label="EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />

      <AuthField
        label="CONFIRMAÇÃO DE EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        value={confirmEmail}
        onChangeText={setConfirmEmail}
      />

      <AuthField
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        value={senha}
        onChangeText={setSenha}
      />

      <Text style={styles.fieldLabel}>SEXO</Text>
      <View style={styles.sexoRow}>
        {opcoesSexo.map(opcao => (
          <Pressable
            key={opcao}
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
      />

      <Text style={styles.registrationNote}>
        Você pode adicionar seus registros de vacinas agora ou se
        cadastrar e registrá-las depois.
      </Text>

      {carregando ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 20 }} />
      ) : (
        <View style={styles.buttonRow}>
          <PrimaryButton
            label="Registrar vacinas"
            onPress={() => handleCriarConta('registrar')}
            style={styles.halfButton}
          />
          <PrimaryButton
            label="Cadastrar"
            onPress={() => handleCriarConta('pular')}
            style={styles.halfButton}
          />
        </View>
      )}

      <GoogleLoginButton />
    </View>
  );
}

const styles = StyleSheet.create({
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  halfButton: {
    flex: 1,
    width: 'auto',
    minHeight: 48,
    marginTop: 0,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});