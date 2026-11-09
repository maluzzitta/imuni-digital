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
import DashboardScreen from './DashboardScreen';

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [registroAberto, setRegistroAberto] = useState(false);
  const [dashboardAberto, setDashboardAberto] = useState(false);

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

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
  
  function abrirDashboard() {
    Keyboard.dismiss();
    setRegistroAberto(false);
    setDashboardAberto(true);
  }

  function registrarPeloDashboard() {
    Keyboard.dismiss();
    setDashboardAberto(false);
    setRegistroAberto(true);
  }

  if (dashboardAberto) {
    return (
      <DashboardScreen
        onRegistrarVacinas={registrarPeloDashboard}
      />
    );
  }

  if (registroAberto) {
    return (
      <RegistroScreen 
        onVoltar={voltarParaCadastro}  
        onCadastrar={abrirDashboard}
      />
    );
  }

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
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
              <View style={mode !== 'login' && styles.hidden}>
                <LoginScreen onEntrar={abrirDashboard} />
              </View>

              <View style={mode !== 'cadastro' && styles.hidden}>
                <CadastroScreen onRegistrarVacinas={abrirRegistro} onCadastrar={abrirDashboard} />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1
  },

  background: {
    flex: 1,
    backgroundColor: colors.mint,
    backgroundImage: [
        'radial-gradient(ellipse at 20% 15%, #FAFBEDEB 0%, #FAFBED00 65%)',
        'radial-gradient(ellipse at 75% 65%, #48B78C70 0%, #F9FBED00 65%)',
        'radial-gradient(ellipse at 0% 100%, #78C878 0%, #78C87800 75%)',
        'radial-gradient(ellipse at 100% 0%, #eeffe8 0%, #D9EEA300 65%)',
    ].join(', '),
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