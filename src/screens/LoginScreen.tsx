import { useState } from 'react';
import { View, Alert } from 'react-native';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

// Importações do motor do Firebase
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';

export default function LoginScreen() {
  // 1. A "memória" para guardar o que o utilizador digita
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  // 2. A função que envia os dados para o Firebase verificar
  const fazerLogin = () => {
    // Validação simples
    if (!email || !senha) {
      Alert.alert('Atenção', 'Preencha o e-mail e a senha para entrar.');
      return;
    }

    // Tenta fazer o login no Firebase Auth
    signInWithEmailAndPassword(auth, email, senha)
      .then((resultado) => {
        // Limpa os campos após o sucesso
        setEmail('');
        setSenha('');
        
        // Alerta provisório de sucesso (antes de configurarmos a ida para o Dashboard)
        console.log("Login feito com sucesso! Utilizador:", resultado.user.email);
        Alert.alert('Bem-vindo', 'Login efetuado com sucesso!');
      })
      .catch((erro) => {
        console.error(erro);
        Alert.alert('Erro', 'E-mail ou senha incorretos.');
      });
  };

  return (
    <View>
      {/* Os campos agora estão ligados à memória (value e onChangeText) */}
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
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        value={senha}
        onChangeText={setSenha}
      />

      {/* O botão agora dispara a função de login ao ser clicado */}
      <PrimaryButton label="Entrar" onPress={fazerLogin} />

      <GoogleLoginButton />
    </View>
  );
}