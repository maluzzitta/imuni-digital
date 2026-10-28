import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme/colors';

type Props = {
  label: string;
  onPress?: () => void;
};

// Botão compartilhado por "Entrar" e "Cadastrar vacinas".
// label define o texto; onPress define o que acontece ao tocar.
// Sem onPress, fica inativo até a responsável conectar a integração.
export function PrimaryButton({ label, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

// O estilo pressed reduz a opacidade durante o toque, quando houver uma ação.
const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: 28,
    minHeight: 50,
    width: '100%',
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  label: {
    color: colors.black,
    fontSize: 16,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.8,
  },
});
