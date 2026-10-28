import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { colors } from '../theme/colors';

// Aceita as opções do TextInput e acrescenta o rótulo acima do campo.
type Props = TextInputProps & {
  label: string;
};

// Campo reutilizado para nome, email, senha e data de nascimento.
// ...props repassa opções como teclado, máscara e ocultação de senha.
export function AuthField({ label, style, ...props }: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        style={[styles.input, style]}
      />
    </View>
  );
}

// O campo usa apenas uma linha inferior, como no protótipo.
const styles = StyleSheet.create({
  field: {
    marginBottom: 16
  },

  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700'
  },

  input: {
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
    color: colors.ink,
    fontSize: 16,
    paddingHorizontal: 0,
    paddingVertical: 12,
  },
});
