import { useState } from 'react';
import { Alert, View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { auth, db } from '../services/firebaseConfig';
import { colors } from '../theme/colors';

type Props = {
  onEntrar: () => void;
};

export default function LoginScreen({ onEntrar }: Props) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  // Confirma as credenciais no Firebase Auth e valida o cadastro salvo no Firestore.
  async function fazerLogin() {
    const emailFormatado = email.trim().toLowerCase();

    if (!emailFormatado || !senha) {
      Alert.alert('Atenção', 'Preencha o e-mail e a senha para entrar.');
      return;
    }

    setCarregando(true);

    try {
      const credenciais = await signInWithEmailAndPassword(auth, emailFormatado, senha);
      const userSnap = await getDoc(doc(db, 'usuarios', credenciais.user.uid));

      if (!userSnap.exists()) {
        await signOut(auth);
        Alert.alert(
          'Cadastro não encontrado',
          'Não localizamos os dados do seu perfil no banco de dados. Realize o cadastro novamente.',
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

  async function recuperarSenha() {
    const emailFormatado = email.trim().toLowerCase();

    if (!emailFormatado) {
      Alert.alert(
        'Recuperar Senha',
        'Por favor, digite seu e-mail no campo acima e clique novamente em "Esqueci minha senha".',
      );
      return;
    }

    try {
      await sendPasswordResetEmail(auth, emailFormatado);
      Alert.alert(
        'E-mail enviado!',
        'Verifique sua caixa de entrada (e a pasta de spam) para redefinir sua senha.',
      );
    } catch {
      Alert.alert(
        'Erro',
        'Não foi possível enviar o e-mail de recuperação. Verifique se o endereço está correto.',
      );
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
        onPress={recuperarSenha}
        disabled={carregando}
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