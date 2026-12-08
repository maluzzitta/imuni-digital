import { useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { onAuthStateChanged, signOut } from 'firebase/auth';

import { auth } from './src/services/firebaseConfig';
import {
  AcessibilidadeProvider,
  useAcessibilidade,
} from './src/contexts/AcessibilidadeContext';
import {
  PerfilAtivoProvider,
  usePerfilAtivo,
} from './src/contexts/PerfilAtivoContext';
import { MenuContaModal } from './src/components/MenuContaModal';

import AuthScreen from './src/screens/AuthScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PerfilScreen from './src/screens/ProfileScreen';
import DependentesScreen from './src/screens/DependentesScreen';
import CalendarioScreen, {
  type AbaCalendario,
} from './src/screens/CalendarScreen';
import VacinasScreen from './src/screens/VacinaScreen';
import HistoricoScreen from './src/screens/HistoricoScreen';

type TelaApp =
  | 'auth'
  | 'registro'
  | 'registro-manual'
  | 'dashboard'
  | 'perfil'
  | 'dependentes'
  | 'calendario'
  | 'vacinas'
  | 'historico';

function AppContent() {
  const { voltarParaUsuario } = usePerfilAtivo();
  const { palette } = useAcessibilidade();

  const [telaAtual, setTelaAtual] = useState<TelaApp>('auth');
  const [autenticado, setAutenticado] = useState(false);
  const [mostrarConvite, setMostrarConvite] = useState(true);
  const [origemRegistro, setOrigemRegistro] = useState<'auth' | 'dashboard'>('auth');
  const [registrouManualNoFluxo, setRegistrouManualNoFluxo] = useState(false);
  const [abaCalendario, setAbaCalendario] = useState<AbaCalendario>('calendario');
  const [menuContaAberto, setMenuContaAberto] = useState(false);

  // Garante que qualquer encerramento de sessão no Firebase invalide acesso às rotas protegidas
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) {
        setAutenticado(false);
        setMenuContaAberto(false);
        setTelaAtual('auth');
      }
    });
    return () => unsub();
  }, []);

  // Impede retorno às páginas protegidas pelo botão Voltar do navegador após logout
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const win = globalThis as any;
    if (!win?.window || !win?.history) return;

    const handlePopState = () => {
      if (!autenticado || !auth.currentUser) {
        setTelaAtual('auth');
        win.history.replaceState({ tela: 'auth' }, '', win.location.pathname);
        win.history.pushState({ tela: 'auth' }, '', win.location.pathname);
      }
    };

    win.window.addEventListener('popstate', handlePopState);
    return () => win.window.removeEventListener('popstate', handlePopState);
  }, [autenticado]);

  // Controla botão físico Voltar do Android
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (telaAtual === 'registro-manual') {
        setTelaAtual('registro');
        return true;
      }
      if (!autenticado || telaAtual === 'auth') {
        return true;
      }
      if (telaAtual !== 'dashboard') {
        setTelaAtual('dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [autenticado, telaAtual]);

  const abrirCalendario = (aba: AbaCalendario = 'calendario') => {
    setAbaCalendario(aba);
    setTelaAtual('calendario');
  };

  const handleLoginSucesso = () => {
    voltarParaUsuario();
    setAutenticado(true);
    setTelaAtual('dashboard');
  };

  const handleCadastroSucesso = () => {
    voltarParaUsuario();
    setAutenticado(false);
    setOrigemRegistro('auth');
    setRegistrouManualNoFluxo(false);
    setTelaAtual('registro');
  };

  const handleConcluirEtapaCadastro = async (registrouVacinas: boolean) => {
    setMostrarConvite(!registrouVacinas);
    setAutenticado(false);
    setRegistrouManualNoFluxo(false);
    voltarParaUsuario();
    try {
      await signOut(auth);
    } catch (erro) {
      console.error('Erro ao encerrar sessão temporária de cadastro:', erro);
    }
    setTelaAtual('auth');
  };

  const handleLogout = async () => {
    setMenuContaAberto(false);
    setAutenticado(false);
    setRegistrouManualNoFluxo(false);
    voltarParaUsuario();
    setTelaAtual('auth');

    try {
      await signOut(auth);
    } catch (erro) {
      console.error('Erro ao encerrar sessão:', erro);
    }

    if (Platform.OS === 'web') {
      const win = globalThis as any;
      if (win?.history && win?.location) {
        win.history.replaceState({ tela: 'auth' }, '', win.location.pathname);
        win.history.pushState({ tela: 'auth' }, '', win.location.pathname);
      }
    }
  };

  const handleIrParaDashboard = (comConvite: boolean) => {
    if (!autenticado || !auth.currentUser) {
      setTelaAtual('auth');
      return;
    }
    setMostrarConvite(comConvite);
    setRegistrouManualNoFluxo(false);
    setTelaAtual('dashboard');
  };

  function renderizarTela() {
    if (telaAtual === 'auth') {
      return (
        <AuthScreen
          modoInicial="login"
          onLoginSucesso={handleLoginSucesso}
          onCadastroSucesso={handleCadastroSucesso}
        />
      );
    }

    if (telaAtual === 'registro') {
      const veioDoCadastro = origemRegistro === 'auth';
      return (
        <RegistroScreen
          origemCadastro={veioDoCadastro}
          registrouManual={registrouManualNoFluxo}
          onVoltar={() => {
            if (veioDoCadastro) {
              handleConcluirEtapaCadastro(registrouManualNoFluxo);
            } else {
              setTelaAtual('dashboard');
            }
          }}
          onConcluirCadastro={handleConcluirEtapaCadastro}
          onIrParaDashboard={handleIrParaDashboard}
          onAbrirRegistroManual={() => setTelaAtual('registro-manual')}
        />
      );
    }

    if (telaAtual === 'registro-manual') {
      if (!auth.currentUser) {
        return (
          <AuthScreen
            modoInicial="login"
            onLoginSucesso={handleLoginSucesso}
            onCadastroSucesso={handleCadastroSucesso}
          />
        );
      }

      return (
        <VacinasScreen
          modoCadastro
          onVoltar={() => setTelaAtual('registro')}
          onSalvar={() => {
            setRegistrouManualNoFluxo(true);
            setTelaAtual('registro');
          }}
          onInicio={() =>
            setTelaAtual(origemRegistro === 'auth' ? 'registro' : 'dashboard')
          }
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    // Guarda de acesso: nenhuma tela interna abre sem login válido
    if (!autenticado || !auth.currentUser) {
      return (
        <AuthScreen
          modoInicial="login"
          onLoginSucesso={handleLoginSucesso}
          onCadastroSucesso={handleCadastroSucesso}
        />
      );
    }

    if (telaAtual === 'dashboard') {
      return (
        <DashboardScreen
          mostrarConviteRegistro={mostrarConvite}
          onRegistrarVacinas={() => {
            setOrigemRegistro('dashboard');
            setRegistrouManualNoFluxo(false);
            setTelaAtual('registro');
          }}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirLembretes={() => abrirCalendario('lembretes')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'perfil') {
      return (
        <PerfilScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'dependentes') {
      return (
        <DependentesScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'calendario') {
      return (
        <CalendarioScreen
          abaInicial={abaCalendario}
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'vacinas') {
      return (
        <VacinasScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'historico') {
      return (
        <HistoricoScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setMenuContaAberto(true)}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirCalendario={() => abrirCalendario('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
        />
      );
    }

    return null;
  }

  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      {renderizarTela()}

      <MenuContaModal
        visible={menuContaAberto && autenticado}
        onClose={() => setMenuContaAberto(false)}
        onMeuPerfil={() => setTelaAtual('perfil')}
        onGerenciarDependentes={() => setTelaAtual('dependentes')}
        onSair={handleLogout}
      />
    </>
  );
}

export default function App() {
  return (
    <AcessibilidadeProvider>
      <PerfilAtivoProvider>
        <AppContent />
      </PerfilAtivoProvider>
    </AcessibilidadeProvider>
  );
}