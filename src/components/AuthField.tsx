import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';

import { colors } from '../theme/colors';

type Props = TextInputProps & {
  label: string;
};

export function AuthField({
  label,
  style,
  secureTextEntry,
  editable,
  ...props
}: Props) {
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const ehCampoSenha = Boolean(secureTextEntry);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.inputContainer}>
        <TextInput
          {...props}
          editable={editable}
          secureTextEntry={ehCampoSenha ? !senhaVisivel : false}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          style={[styles.input, style]}
        />

        {ehCampoSenha && (
          <Pressable
            onPress={() => setSenhaVisivel(atual => !atual)}
            disabled={editable === false}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              senhaVisivel ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`
            }
            style={({ pressed }) => [
              styles.eyeButton,
              pressed && styles.eyeButtonPressed,
            ]}
          >
            {senhaVisivel ? (
              <EyeOff size={20} color={colors.muted} />
            ) : (
              <Eye size={20} color={colors.muted} />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 16,
  },

  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },

  inputContainer: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
  },

  input: {
    flex: 1,
    minHeight: 60,
    color: colors.ink,
    fontSize: 16,
    paddingHorizontal: 0,
    paddingVertical: 12,
  },

  eyeButton: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  eyeButtonPressed: {
    opacity: 0.6,
  },
});