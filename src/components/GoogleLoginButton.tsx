import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
  onPress?: () => void;
  loading?: boolean;
};

export function GoogleLoginButton({ onPress, loading = false }: Props) {
  const desabilitado = !onPress || loading;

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
        accessibilityState={{ disabled: desabilitado }}
        disabled={desabilitado}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          (pressed || loading) && styles.pressed,
        ]}
      >
        <Image
          source={require('../../assets/images/logo google.png')}
          style={styles.googleLogo}
          resizeMode="contain"
          accessibilityLabel="Google"
        />
        <Text style={styles.label}>
          {loading ? 'Conectando com Google...' : 'Continuar com Google'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
    gap: 20,
    alignItems: 'center',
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
    backgroundColor: colors.white,
    flexDirection: 'row',
    gap: 10,
  },

  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },

  pressed: {
    opacity: 0.75,
  },

  googleLogo: {
    width: 20,
    height: 20,
  },
});

