import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

type Props = {
  onPress?: () => void;
};

// Exibe o separador e o botão Google. O login real será ligado pelo onPress.
// O ponto de interrogação torna a ação opcional; sem ela, o botão fica inativo.
export function GoogleLoginButton({ onPress }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={styles.line} />

        <Text style={styles.caption}>ou entre com</Text>

        <View style={styles.line} />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continuar com Google"
        accessibilityState={{ disabled: !onPress }}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.label}>Continuar com Google</Text>
      </Pressable>
    </View>
  );
}

// Estilos do separador, do botão e do efeito de toque.
const styles = StyleSheet.create({
  container: {
    marginTop: 24,
    gap: 20,
    alignItems: 'center'
  },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border
  },

  caption: {
    color: colors.muted,
    fontSize: 12
  },

  button: {
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    backgroundColor: colors.white
  },

  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.75,
  },
});
