import { useState } from 'react';
import { Alert, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { auth, db } from '../services/firebaseConfig';
import { colors } from '../theme/colors';

type Props = {
  onEntrar: () => void;
  onEsqueciSenha: (emailAtual: string) => void;
};

export default function LoginScreen({ onEntrar, onEsqueciSenha }: Props) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  // Autentica no Firebase Auth e garante a existência do documento do perfil no Firestore.
  async function fazerLogin() {
    const emailFormatado = email.trim().toLowerCase();

    if (!emailFormatado || !senha) {
      Alert.alert('Atenção', 'Preencha o e-mail e a senha para entrar.');
      return;
    }

    setCarregando(true);

    try {
      const credenciais = await signInWithEmailAndPassword(auth, emailFormatado, senha);
      const user = credenciais.user;
      const userRef = doc(db, 'usuarios', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(
          userRef,
          {
            nome: user.displayName || '',
            email: user.email || emailFormatado,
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
        editable={!carregando}
      />

      <AuthField
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        value={senha}
        onChangeText={setSenha}
        editable={!carregando}
      />

      <PrimaryButton
        label={carregando ? 'Entrando...' : 'Entrar'}
        onPress={carregando ? undefined : fazerLogin}
      />

      <TouchableOpacity
        onPress={() => onEsqueciSenha(email.trim())}
        disabled={carregando}
        accessibilityRole="button"
        style={styles.forgotPasswordContainer}
      >
        <Text style={styles.forgotPasswordText}>Esqueci minha senha</Text>
      </TouchableOpacity>

      <GoogleLoginButton />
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