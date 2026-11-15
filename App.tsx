import { useState } from 'react';
import AuthScreen from './src/screens/AuthScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import DashboardScreen from './src/screens/DashboardScreen';
// Importações atualizadas com os novos nomes da equipe
import PerfilScreen from './src/screens/ProfileScreen';
import DependentesScreen from './src/screens/DependentesScreen';
import CalendarioScreen from './src/screens/CalendarScreen';
import VacinasScreen from './src/screens/VacinaScreen'; 
import RegistroManualScreen from './src/screens/RegistroManualScreen';

export default function App() {
  const [telaAtual, setTelaAtual] = useState<'auth' | 'registro' | 'registro-manual' | 'dashboard'| 'perfil'| 'dependentes'| 'calendario'| 'vacinas'>('auth');
  
  const [mostrarConvite, setMostrarConvite] = useState(true);

  // MEMÓRIA DA NAVEGAÇÃO: Lembra de onde o utilizador veio antes de abrir o Registro
  const [origemRegistro, setOrigemRegistro] = useState<'auth' | 'dashboard'>('auth');

  const handleLoginSucesso = () => {
    setMostrarConvite(true);
    setTelaAtual('dashboard');
  };

  const handleCadastroSucesso = () => {
    setOrigemRegistro('auth'); // Veio do cadastro
    setTelaAtual('registro');
  };

  const handleIrParaDashboard = (comConvite: boolean) => {
    setMostrarConvite(comConvite);
    setTelaAtual('dashboard');
  };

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

  if (telaAtual === 'registro-manual') {
    return (
      <RegistroManualScreen
        onVoltar={() => setTelaAtual('registro')}
        onSalvarSucesso={handleIrParaDashboard}
      />
    );
  }

  if (telaAtual === 'dashboard') {
    return (
      <DashboardScreen 
        mostrarConviteRegistro={mostrarConvite}
        onRegistrarVacinas={() => {
          setOrigemRegistro('dashboard'); // Veio do dashboard
          setTelaAtual('registro');
        }}
        onAbrirPerfil={() => setTelaAtual('perfil')}
        onAbrirDependentes={() => setTelaAtual('dependentes')}
        onAbrirCalendario={() => setTelaAtual('calendario')}
        onAbrirVacinas={() => setTelaAtual('vacinas')}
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
        />
    );
  }

  return null;
}