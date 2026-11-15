import { useState } from 'react';
import { StyleSheet, Text, View, Alert, ActivityIndicator } from 'react-native';
import { colors } from '../theme/colors';

// Importações do Firebase
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';

import { AuthField } from '../components/AuthField';
import { SexField } from '../components/SexField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  // avisa o App.tsx se o usuário quer escanear (onRegistrarVacinas) ou pular direto (onCadastrar)
  onRegistrarVacinas: () => void;
  onCadastrar: () => void;
};

export default function CadastroScreen({ onRegistrarVacinas, onCadastrar }: Props) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [birthDate, setBirthDate] = useState('');
  
  const [carregando, setCarregando] = useState(false);

  function handleBirthDateChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    const formattedDate = digits
      .replace(/^(\d{2})(\d)/, '$1/$2')
      .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
    setBirthDate(formattedDate);
  }

  const handleCriarConta = async (acao: 'registrar' | 'pular') => {
    if (!nome || !email || !senha || !birthDate) {
      Alert.alert("Atenção", "Por favor, preencha todos os campos.");
      return;
    }

    if (email !== confirmEmail) {
      Alert.alert("Atenção", "Os emails digitados não coincidem.");
      return;
    }

    if (senha.length < 6) {
      Alert.alert("Atenção", "A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setCarregando(true);

    try {
      // 1. Cria a conta no cofre de Autenticação
      const credenciais = await createUserWithEmailAndPassword(auth, email, senha);
      const user = credenciais.user;

      // 2. Salva o perfil do usuário no banco de dados Firestore
      await setDoc(doc(db, 'usuarios', user.uid), {
        nome: nome,
        email: email,
        dataNascimento: birthDate,
        criadoEm: new Date(),
      });

      Alert.alert("Sucesso!", "Conta criada! Seja bem-vinda à ImuniDigital.");
      
      if (acao === 'registrar') {
        onRegistrarVacinas();
      } else {
        onCadastrar();
      }

    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/email-already-in-use') {
        Alert.alert("Erro", "Este email já possui uma conta.");
      } else {
        Alert.alert("Erro", "Falha ao criar conta. Verifique sua conexão.");
      }
    } finally {
      setCarregando(false);
    }
  };

  const styles = StyleSheet.create({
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

      <SexField />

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
          <PrimaryButton label="Registrar vacinas" onPress={() => handleCriarConta('registrar')} style={styles.halfButton} />  
          <PrimaryButton label="Cadastrar" onPress={() => handleCriarConta('pular')} style={styles.halfButton} />
        </View>
      )}

      <GoogleLoginButton />
    </View>
  );
}