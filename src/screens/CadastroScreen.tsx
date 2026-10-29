import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

import { AuthField } from '../components/AuthField';
import { CampoSexo } from '../components/CampoSexo';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

// firebase e expo
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebaseConfig';

type Props = {
  onRegistrarVacinas: () => void;
  onCadastroSucesso: () => void; 
};

export default function CadastroScreen({ onRegistrarVacinas, onCadastroSucesso }: Props) { 
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [confirmacaoEmail, setConfirmacaoEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [birthDate, setBirthDate] = useState('');

  function handleBirthDateChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 8);
    const formattedDate = digits
      .replace(/^(\d{2})(\d)/, '$1/$2')
      .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');
    setBirthDate(formattedDate);
  }

  const fazerCadastro = () => {
    if (!email.trim() || !senha || !birthDate) {
      Alert.alert('Atenção', 'Preencha pelo menos o e-mail, senha e data de nascimento!');
      return;
    }

    const emailNormalizado = email.trim();

    if (emailNormalizado !== confirmacaoEmail.trim()) {
      Alert.alert('Erro', 'Os endereços de e-mail não coincidem.');
      return;
    }

    // cria o utilizador no firebase auth
    createUserWithEmailAndPassword(auth, emailNormalizado, senha)
      .then(() => {
        // limpa os campos preenchidos
        setEmail('');
        setConfirmacaoEmail('');
        setSenha('');
        
        // avisa o AuthScreen.tsx para mudar pra pg de login
        onCadastroSucesso();
      })
      .catch((erro: unknown) => {
        const codigo =
          typeof erro === 'object' && erro !== null && 'code' in erro
            ? String(erro.code)
            : '';
        const mensagemOriginal =
          typeof erro === 'object' && erro !== null && 'message' in erro
            && typeof erro.message === 'string'
            ? erro.message
            : '';

        const mensagens: Record<string, string> = {
          'auth/email-already-in-use': 'Este e-mail já tem uma conta. Entre pela aba Login.',
          'auth/invalid-email': 'Digite um endereço de e-mail válido.',
          'auth/weak-password': 'A senha não atende aos requisitos do Firebase.',
          'auth/operation-not-allowed': 'O cadastro por e-mail e senha está desativado no Firebase Authentication.',
          'auth/network-request-failed': 'Não foi possível conectar ao Firebase. Verifique sua internet e tente novamente.',
          'auth/too-many-requests': 'Houve muitas tentativas. Aguarde um pouco e tente novamente.',
          'auth/app-not-authorized': 'Este aplicativo não está autorizado na configuração do Firebase.',
          'auth/invalid-api-key': 'A chave do Firebase não foi aceita. Confira a configuração do projeto.',
        };

        Alert.alert(
          'Erro no cadastro',
          mensagens[codigo] || mensagemOriginal || 'Não foi possível criar a conta.',
        );
        console.error('Erro ao criar conta no Firebase:', erro);
      });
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
        value={confirmacaoEmail}
        onChangeText={setConfirmacaoEmail}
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

      <CampoSexo />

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
        cadastrar e fazer isso depois.
      </Text>

      <View style={styles.buttonRow}>
        <PrimaryButton
          label="Registrar vacinas"
          onPress={onRegistrarVacinas}
          style={styles.halfButton}
        />
        <PrimaryButton
          label="Cadastrar"
          onPress={fazerCadastro}
          style={styles.halfButton}
        />
      </View>

      <GoogleLoginButton />
    </View>
  );
}
