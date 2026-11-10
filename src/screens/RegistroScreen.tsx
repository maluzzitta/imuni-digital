import {
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from '../components/PrimaryButton';
import {colors} from '../theme/colors';

//recebe a função de voltar
type Props = {
  onVoltar: () => void;
  onCadastrar: () => void;
};

//organiza a tela
export default function RegistroScreen({ onVoltar, onCadastrar }: Props) {
  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>

          <Pressable
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar para o cadastro"
            style={styles.backButton}>
            <Text style={styles.backText}>← Voltar</Text>
          </Pressable>

          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/images/imuni-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="ImuniDigital"/>
          </View>

          <View style={styles.scanArea}>
            <View style={styles.cameraIcon} accessible={false}>
              <View style={styles.cameraTop}/>
              <View style={styles.cameraLens}/>
            </View>
            <Text style={styles.scanText}>
              Escaneamento
            </Text>
          </View>

          <View style={styles.noticeCard}>
            <View style={styles.noticeIconBackground}>
              <Text style={styles.noticeIcon}>!</Text>
            </View>
            <Text style={styles.noticeText}>
              Aponte seu celular para sua caderneta física ou baixe do seu celular,
              para seu histórico ser registrado.
            </Text>
          </View>

          <View style={styles.footer}>
            <PrimaryButton label="Cadastrar" onPress={onCadastrar}/>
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
    backgroundImage: colors.background,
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
    paddingBottom: 24,
  },

  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: 16,
  },

  backText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },

  logoContainer: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 180,
    height: 120,
  },

  scanArea: {
    height: 260,
    marginTop: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

    cameraIcon: {
    width: 22,
    height: 16,
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cameraTop: {
    position: 'absolute',
    top: -5,
    width: 10,
    height: 5,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: colors.text,
  },

  cameraLens: {
    width: 8,
    height: 8,
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 4,
  },

  scanText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },

  // Card branco com o aviso amarelo do protótipo.
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.white,
  },

  noticeIconBackground: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF3C4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  noticeIcon: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: '#F5A000',
    borderRadius: 10,
    color: '#F5A000',
    fontSize: 14,
    lineHeight: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  noticeText: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },

  footer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 32,
  },
});