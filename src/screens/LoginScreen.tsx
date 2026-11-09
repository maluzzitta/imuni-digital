import { View } from 'react-native';

import { AuthField } from '../components/AuthField';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = {
  onEntrar: () => void;
}

// Monta os campos e botões do login. A autenticação será conectada depois.
export default function LoginScreen({ onEntrar }: Props) {
  return (
    <View>
      {/* Usa teclado de email, sem maiúsculas automáticas ou corretor. */}
      <AuthField
        label="EMAIL"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />

      {/* secureTextEntry esconde os caracteres digitados. */}
      <AuthField
        label="SENHA"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
      />

      <PrimaryButton 
        label="Entrar" 
        onPress={onEntrar}
      />

      <GoogleLoginButton />
    </View>
  );
}