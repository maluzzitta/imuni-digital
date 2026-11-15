import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View, TextInput, Pressable, Alert } from 'react-native';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

type Props = {
  onVoltar: () => void;
  // Função para avisar o App que terminou e pode ir pro Dashboard
  onSalvarSucesso: (mostrarConvite: boolean) => void;
};

export default function RegistroManualScreen({ onVoltar, onSalvarSucesso }: Props) {
  const [vacina, setVacina] = useState('');
  const [dataAplicacao, setDataAplicacao] = useState('');
  const [lote, setLote] = useState('');
  const [local, setLocal] = useState('');

  const handleSalvar = () => {
    if (!vacina.trim() || !dataAplicacao.trim()) {
      Alert.alert("Atenção", "Por favor, preencha pelo menos o nome da vacina e a data de aplicação.");
      return;
    }

    // No futuro, ligamos isto ao Firestore da mesma forma que o escaneamento!
    Alert.alert(
      "Sucesso!", 
      `${vacina} registrada com sucesso na sua caderneta.`,
      [{ text: "OK", onPress: () => onSalvarSucesso(false) }]
    );
  };

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          
          <Pressable
            onPress={onVoltar}
            style={styles.backButton}>
            <Text style={styles.backText}>← Voltar</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={styles.title}>Registro Manual</Text>
            <Text style={styles.subtitle}>Insira os dados da vacina abaixo.</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>NOME DA VACINA</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Hepatite B"
                placeholderTextColor={colors.muted}
                value={vacina}
                onChangeText={setVacina}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>DATA DE APLICAÇÃO</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={colors.muted}
                value={dataAplicacao}
                onChangeText={setDataAplicacao}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>LOTE (Opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: AB12345"
                placeholderTextColor={colors.muted}
                value={lote}
                onChangeText={setLote}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>LOCAL DE APLICAÇÃO (Opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: UBS Vila Mariana"
                placeholderTextColor={colors.muted}
                value={local}
                onChangeText={setLocal}
              />
            </View>
          </View>

          <View style={styles.footer}>
            <PrimaryButton 
              label="Salvar Registro" 
              onPress={handleSalvar} 
            />
          </View>

        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: colors.white,
    backgroundImage: [
      'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
      'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
    ].join(', '),
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: 16,
    marginTop: 8,
  },
  backText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  header: {
    marginTop: 16,
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textTransform: 'uppercase',
  },
  input: {
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
  },
  footer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 40,
  },
});