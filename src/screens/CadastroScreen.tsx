import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {colors} from '../theme/colors';

import { AuthField } from '../components/AuthField';
import { CampoSexo } from '../components/CampoSexo';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  onRegistrarVacinas: () => void;
  onCadastrar: () => void;
};

export default function CadastroScreen({ onRegistrarVacinas, onCadastrar }: Props) {
  const [birthDate, setBirthDate] = useState('');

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

  // AUTH/BANCO (Carol): conectar os campos à criação da conta e ao perfil do usuário.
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
        cadastrar e registrá-las depois.
      </Text>

      <View style={styles.buttonRow}>
        <PrimaryButton label="Registrar vacinas" onPress={onRegistrarVacinas} style={styles.halfButton} />
        <PrimaryButton label="Cadastrar" onPress={onCadastrar} style={styles.halfButton} />
      </View>

      <GoogleLoginButton />
    </View>
  );};
