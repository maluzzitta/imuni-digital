import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

// Campo de seleção que abre uma janela sobre o formulário.
export function CampoSexo() {
  // value guarda a opção escolhida; open controla a visibilidade da janela.
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);

  // Abre a lista de opções.
  function openSelection() {
    setOpen(true);
  }

  // Fecha a lista sem alterar a seleção atual.
  function closeSelection() {
    setOpen(false);
  }

  // Guarda a opção tocada e fecha a lista.
  function selectOption(option: string) {
    setValue(option);
    setOpen(false);
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>SEXO</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sexo: ${value || 'Selecione'}`}
        accessibilityState={{ expanded: open }}
        onPress={openSelection}
        style={styles.select}
      >
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value || 'Selecione'}
        </Text>

        <View style={styles.chevron} />
      </Pressable>

      {/* Modal exibe a lista por cima da tela, sem navegar para outra página. */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={closeSelection}
      >
        <View style={styles.overlay}>
          {/* Tocar fora da lista também fecha a janela. */}
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Fechar seleção"
            onPress={closeSelection}
          />

          <View style={styles.sheet} accessibilityViewIsModal>
            <Text style={styles.title}>Sexo registrado ao nascer</Text>

            {/* Explica qual informação o campo solicita. */}
            <Text style={styles.description}>
              Informe o sexo registrado ao nascer. Este campo se refere ao
              registro de nascimento, não à identidade de gênero.
            </Text>

            {['Feminino', 'Masculino'].map(option => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ checked: value === option }}
                onPress={() => selectOption(option)}
                style={styles.option}
              >
                <Text style={styles.value}>{option}</Text>

                {/* O símbolo aparece somente na opção selecionada. */}
                {value === option && <Text style={styles.check}>✓</Text>}
              </Pressable>
            ))}

            <Pressable
              accessibilityRole="button"
              onPress={closeSelection}
              style={styles.option}
            >
              <Text style={styles.check}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Aparência do campo, da seta e da janela de seleção.
const styles = StyleSheet.create({
  field: {
    marginBottom: 16
  },

  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700'
  },

  select: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.primary
  },

  value: {
    fontSize: 16,
    color: colors.ink
  },

  placeholder: {
    color: colors.muted
  },

  chevron: {
    width: 8,
    height: 8,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.primary,
    transform: [{ rotate: '45deg' }],
    marginRight: 6
  },

  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#00000055'
  },

  sheet: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12
  },

  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12
  },

  check: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },

  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
});
