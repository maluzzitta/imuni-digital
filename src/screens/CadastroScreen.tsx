import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {colors} from '../theme/colors';

import { AuthField } from '../components/AuthField';
import { SexField } from '../components/SexField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

//função que será chamada ao tocar no botão
type Props = {
  onRegistrarVacinas: () => void;
};

// Monta o formulário de cadastro. Ainda não envia os dados ao servidor.
export default function CadastroScreen({ onRegistrarVacinas }: Props) {
  // Guarda o texto da data para controlar a máscara enquanto a pessoa digita.
  const [birthDate, setBirthDate] = useState('');

  // Mantém até 8 números e insere as barras no formato DD/MM/AAAA.
  // Esta máscara formata o texto; ela não verifica se a data é válida.
  function handleBirthDateChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 8);

    const formattedDate = digits
      .replace(/^(\d{2})(\d)/, '$1/$2')
      .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2');

    setBirthDate(formattedDate);
  }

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
      />

      <AuthField
        label="EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />

      <AuthField
        label="CONFIRMAÇÃO DE EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />

      <AuthField
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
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
      <PrimaryButton label="Cadastrar" />

      <GoogleLoginButton />
    </View>
)};