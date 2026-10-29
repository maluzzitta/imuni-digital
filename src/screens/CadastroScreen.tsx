import { useState } from 'react';
import { StyleSheet, Text, View, Alert } from 'react-native';
import { colors } from '../theme/colors';

import { AuthField } from '../components/AuthField';
import { SexField } from '../components/SexField';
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
    console.log("Botão clicado! A testar os dados:", email, birthDate); 

    if (!email || !senha || !birthDate) 
    // Validações simples de segurança
    if (!email || !senha || !birthDate) {
      Alert.alert('Atenção', 'Preencha pelo menos o e-mail, senha e data de nascimento!');
      return;
    }

    if (email !== confirmacaoEmail) {
      Alert.alert('Erro', 'Os endereços de e-mail não coincidem.');
      return;
    }

    // cria o utilizador no firebase auth
    createUserWithEmailAndPassword(auth, email, senha)
      .then((resultado) => {
        // limpa os campos preenchidos
        setEmail('');
        setConfirmacaoEmail('');
        setSenha('');
        
        // avisa o AuthScreen.tsx para mudar pra pg de login
        onCadastroSucesso();
      })
      .catch((erro) => {
        Alert.alert('Erro', 'Não foi possível criar a conta. A senha deve ter no mínimo 6 caracteres.');
        console.error(erro);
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
        cadastrar e fazer isso depois.
      </Text>

      <PrimaryButton label="Registrar vacinas" onPress={onRegistrarVacinas} />  
      
      <PrimaryButton label="Cadastrar" onPress={fazerCadastro} />

      <GoogleLoginButton />
    </View>
  );
}