import { useState } from 'react';
import { PerfilAtivoProvider } from './src/contexts/PerfilAtivoContext';
import AuthScreen from './src/screens/AuthScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PerfilScreen from './src/screens/ProfileScreen';
import DependentesScreen from './src/screens/DependentesScreen';
import CalendarioScreen from './src/screens/CalendarScreen';
import VacinasScreen from './src/screens/VacinaScreen';
import HistoricoScreen from './src/screens/HistoricoScreen';

export default function App() {
  const [telaAtual, setTelaAtual] = useState<
    'auth' | 'registro' | 'registro-manual' | 'dashboard' | 'perfil' | 'dependentes' | 'calendario' | 'vacinas' | 'historico'
  >('auth');

  const [mostrarConvite, setMostrarConvite] = useState(true);
  const [origemRegistro, setOrigemRegistro] = useState<'auth' | 'dashboard'>('auth');

  const handleLoginSucesso = () => {
    setMostrarConvite(true);
    setTelaAtual('dashboard');
  };

  const handleCadastroSucesso = () => {
    setOrigemRegistro('auth');
    setTelaAtual('registro');
  };

  const handleIrParaDashboard = (comConvite: boolean) => {
    setMostrarConvite(comConvite);
    setTelaAtual('dashboard');
  };

  function renderizarTela() {
    if (telaAtual === 'auth') {
      return (
        <AuthScreen
          onLoginSucesso={handleLoginSucesso}
          onCadastroSucesso={handleCadastroSucesso}
        />
      );
    }

    if (telaAtual === 'registro') {
      return (
        <RegistroScreen
          onVoltar={() => setTelaAtual(origemRegistro)}
          onIrParaDashboard={handleIrParaDashboard}
          onAbrirRegistroManual={() => setTelaAtual('registro-manual')}
        />
      );
    }

    if (telaAtual === 'dashboard') {
      return (
        <DashboardScreen
          mostrarConviteRegistro={mostrarConvite}
          onRegistrarVacinas={() => {
            setOrigemRegistro('dashboard');
            setTelaAtual('registro');
          }}
          onAbrirPerfil={() => setTelaAtual('perfil')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirCalendario={() => setTelaAtual('calendario')}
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
          onAbrirCalendario={() => setTelaAtual('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'dependentes') {
      return (
        <DependentesScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setTelaAtual('perfil')}
          onAbrirCalendario={() => setTelaAtual('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'calendario') {
      return (
        <CalendarioScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setTelaAtual('perfil')}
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
          onAbrirCalendario={() => setTelaAtual('calendario')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirPerfil={() => setTelaAtual('perfil')}
          onAbrirHistorico={() => setTelaAtual('historico')}
        />
      );
    }

    if (telaAtual === 'historico') {
      return (
        <HistoricoScreen
          onInicio={() => setTelaAtual('dashboard')}
          onAbrirPerfil={() => setTelaAtual('perfil')}
          onAbrirDependentes={() => setTelaAtual('dependentes')}
          onAbrirCalendario={() => setTelaAtual('calendario')}
          onAbrirVacinas={() => setTelaAtual('vacinas')}
        />
      );
    }

    return null;
  }

  return (
    <PerfilAtivoProvider>
      {renderizarTela()}
    </PerfilAtivoProvider>
  );
}