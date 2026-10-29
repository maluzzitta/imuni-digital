import { useRef, useState, type ComponentRef } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AuthTabs, type AuthMode } from '../components/AuthTabs';
import { colors } from '../theme/colors';
import LoginScreen from './LoginScreen';
import CadastroScreen from './CadastroScreen';
import RegistroScreen from './RegistroScreen';

// Reúne o fundo, o logo, o seletor e os dois formulários.
export default function AuthScreen() {
  // useState guarda a aba atual. O aplicativo sempre começa no login.
  const [mode, setMode] = useState<AuthMode>('login');
  const [registroAberto, setRegistroAberto] = useState(false);

  // A referência permite controlar a rolagem pelo código.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // Troca a aba, fecha o teclado e volta ao início do conteúdo.
  function changeMode(next: AuthMode) {
    if (next === mode) {
      return;
    }

    Keyboard.dismiss();
    setMode(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function abrirRegistro() {
    Keyboard.dismiss();
    setRegistroAberto(true);
  }

  function voltarParaCadastro() {
    setMode('cadastro');
    setRegistroAberto(false);
  }
  if (registroAberto) {
    return (
      <RegistroScreen onVoltar={voltarParaCadastro} />
    );
  }

  return (
    <View style={styles.background}>
      {/* Mantém o conteúdo fora da área da câmera e das barras do sistema. */}
      <SafeAreaView style={styles.fill}>
        {/* No iPhone, ajusta o espaço quando o teclado aparece. */}
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Permite rolar formulários que não cabem inteiros na tela. */}
          <ScrollView
            ref={scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.logoSpace}>
              <Image
                source={require('../../assets/images/imuni-logo.png')}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Imuni Digital"
                accessible
              />
            </View>

            <AuthTabs value={mode} onChange={changeMode} />

            <View style={styles.forms}>
              {/* Esconde a aba inativa sem desmontar seus campos.
                  Assim, o texto digitado continua lá quando você voltar. */}
              <View style={mode !== 'login' && styles.hidden}>
                <LoginScreen />
              </View>

              <View style={mode !== 'cadastro' && styles.hidden}>
                <CadastroScreen 
                  onRegistrarVacinas={abrirRegistro} 
                  onCadastroSucesso={() => changeMode('login')} 
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// Estilos da estrutura compartilhada pelas duas telas.
const styles = StyleSheet.create({
  fill: {
    flex: 1
  },

  background: {
    flex: 1,
    backgroundColor: colors.white,
    backgroundImage: colors.background
  },

  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 32
  },

  logoSpace: {
    height: 206,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 180,
    height: 120,
  },

  forms: {
    marginTop: 34,
  },

  hidden: {
    display: 'none',
  },
});