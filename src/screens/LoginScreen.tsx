import { useState } from 'react';
import { Alert, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { signInWithEmailAndPassword, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { auth, db } from '../services/firebaseConfig';
import { entrarComGoogle } from '../services/googleAuthService';
import { colors } from '../theme/colors';

type Props = {
  onEntrar: () => void;
  onEsqueciSenha: (emailAtual: string) => void;
};

export default function LoginScreen({ onEntrar, onEsqueciSenha }: Props) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [carregandoGoogle, setCarregandoGoogle] = useState(false);

  const bloqueado = carregando || carregandoGoogle;

  async function garantirPerfilEEntrar(user: User, emailFallback = '') {
    const userRef = doc(db, 'usuarios', user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      await setDoc(
        userRef,
        {
          nome: user.displayName || '',
          email: user.email || emailFallback,
          dataNascimento: '',
          sexo: '',
          gestante: false,
          criadoEm: new Date(),
        },
        { merge: true },
      );

      setSenha('');
      onEntrar();
      Alert.alert(
        'Complete seu perfil',
        'Sua conta foi acessada! Atualize seu nome, data de nascimento e sexo em "Meu perfil" para ativar o cálculo das próximas vacinas.',
      );
      return;
    }

    setSenha('');
    onEntrar();
  }

  async function fazerLogin() {
    const emailFormatado = email.trim().toLowerCase();

    if (!emailFormatado || !senha) {
      Alert.alert('Atenção', 'Preencha o e-mail e a senha para entrar.');
      return;
    }

    setCarregando(true);

    try {
      const credenciais = await signInWithEmailAndPassword(
        auth,
        emailFormatado,
        senha,
      );
      await garantirPerfilEEntrar(credenciais.user, emailFormatado);
    } catch (error: any) {
      if (error?.code === 'auth/too-many-requests') {
        Alert.alert(
          'Muitas tentativas',
          'Aguarde alguns minutos antes de tentar entrar novamente ou use "Esqueci minha senha".',
        );
      } else if (error?.code === 'auth/network-request-failed') {
        Alert.alert(
          'Sem conexão',
          'Falha de conexão com a internet. Verifique sua rede e tente novamente.',
        );
      } else {
        Alert.alert(
          'Não foi possível entrar',
          'Confira seu e-mail, sua senha e sua conexão.',
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  async function fazerLoginGoogle() {
    setCarregandoGoogle(true);
    try {
      const user = await entrarComGoogle();
      if (!user) return; // Usuário fechou o seletor de conta
      await garantirPerfilEEntrar(user);
    } catch (error: any) {
      if (error?.code === 'auth/network-request-failed') {
        Alert.alert(
          'Sem conexão',
          'Falha de conexão com a internet. Verifique sua rede e tente novamente.',
        );
      } else if (error?.code === 'auth/unauthorized-domain') {
        Alert.alert(
          'Domínio não autorizado',
          'Adicione este domínio em Authentication > Configurações > Domínios autorizados no Firebase.',
        );
      } else {
        Alert.alert(
          'Não foi possível entrar com Google',
          error?.message || 'Tente novamente em instantes.',
        );
      }
    } finally {
      setCarregandoGoogle(false);
    }
  }

  return (
    <View>
      <AuthField
        label="EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        editable={!bloqueado}
      />

      <AuthField
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        value={senha}
        onChangeText={setSenha}
        editable={!bloqueado}
      />

      <PrimaryButton
        label={carregando ? 'Entrando...' : 'Entrar'}
        onPress={bloqueado ? undefined : fazerLogin}
      />

      <TouchableOpacity
        onPress={() => onEsqueciSenha(email.trim())}
        disabled={bloqueado}
        accessibilityRole="button"
        style={styles.forgotPasswordContainer}
      >
        <Text style={styles.forgotPasswordText}>Esqueci minha senha</Text>
      </TouchableOpacity>

      <GoogleLoginButton
        loading={carregandoGoogle}
        onPress={bloqueado ? undefined : fazerLoginGoogle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  forgotPasswordContainer: {
    marginTop: 16,
    marginBottom: 8,
    alignItems: 'center',
  },
  forgotPasswordText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});