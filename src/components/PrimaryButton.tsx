import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle, } from 'react-native';

import { colors } from '../theme/colors';

type Props = {
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.button, style, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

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
    textAlign: 'center',
  },

  pressed: {
    opacity: 0.8,
  },
});