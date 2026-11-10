import { useState } from 'react';
import AuthScreen from './src/screens/AuthScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import DashboardScreen from './src/screens/DashboardScreen';

export default function App() {
  // controla qual tela está visível ('auth', 'registro', 'dashboard')
  const [telaAtual, setTelaAtual] = useState<'auth' | 'registro' | 'dashboard'>('auth');
  
  // controla se o botão de "a seus registros" aparece no dashboard ou não
  const [mostrarConvite, setMostrarConvite] = useState(true);

  // cenário 1: quando o login dá certo (entra direto no dashboard com convite)
  const handleLoginSucesso = () => {
    setMostrarConvite(true);
    setTelaAtual('dashboard');
  };

  // cenário 2: quando o cadastro dá certo (vai para a tela de escanear a caderneta)
  const handleCadastroSucesso = () => {
    setTelaAtual('registro');
  };

  // cenário 3:  sai da tela de registro para o dashboard (lógica do botão)
  const handleIrParaDashboard = (comConvite: boolean) => {
    setMostrarConvite(comConvite);
    setTelaAtual('dashboard');
  };

  // renderização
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
        onVoltar={() => setTelaAtual('auth')} 
        onIrParaDashboard={handleIrParaDashboard} 
      />
    );
  }

  if (telaAtual === 'dashboard') {
    return (
      <DashboardScreen 
        mostrarConviteRegistro={mostrarConvite}
        onRegistrarVacinas={() => setTelaAtual('registro')}
        onAbrirPerfil={() => console.log('Abrir perfil')}
      />
    );
  }

  return null;
}