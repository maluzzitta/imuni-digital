import { useState } from 'react';
import AuthScreen from './src/screens/AuthScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PerfilScreen from './src/screens/PerfilScreen';
import DependentesScreen from './src/screens/DependentesScreen';
import CalendarioScreen from './src/screens/CalendarioScreen';
import VacinasScreen from './src/screens/VacinaScreen';
import CadastroDependenteScreen from './src/screens/CadastroDependenteScreen';
import PerfilDependenteScreen from './src/screens/PerfilDependenteScreen';
import AlertasScreen from './src/screens/AlertasScreen';
import HistoricoScreen from './src/screens/HistoricoScreen';

import type { DependenteSelecionado } from './src/screens/PerfilDependenteScreen';

export default function App() {
  // controla qual tela está visível ('auth', 'registro', 'dashboard')
  const [telaAtual, setTelaAtual] = useState<'auth' | 'registro' | 'dashboard' | 'perfil' | 'dependentes' | 'calendario' | 'vacinas' | 'cadastroDependente' | 'perfilDependente' | 'alertas' | 'historico'>('auth');

  // controla se o botão de "a seus registros" aparece no dashboard ou não
  const [mostrarConvite, setMostrarConvite] = useState(true);

  // Guarda a pessoa escolhida antes de abrir a página individual.
  const [dependenteSelecionado, setDependenteSelecionado] =
    useState<DependenteSelecionado | null>(null);

  // cenário 1: quando o login dá certo (entra direto no dashboard com convite)
  const handleLoginSucesso = () => {
    setMostrarConvite(true);
    setTelaAtual('dashboard');
  };

  // cenário 2: quando o cadastro dá certo (vai para a tela de escanear a caderneta)
  const handleCadastroSucesso = () => {
    // AUTH/BANCO (Carol): criar a conta e salvar o perfil antes de avançar para o registro.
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
        onAbrirPerfil={() => setTelaAtual('perfil')}
        onAbrirDependentes={() => setTelaAtual('dependentes')}
        onAbrirCalendario={() => setTelaAtual('calendario')}
        onAdicionarDependente={() => setTelaAtual('cadastroDependente')}
        onAbrirDependente={dependente => {
          setDependenteSelecionado(dependente);
          setTelaAtual('perfilDependente');
        }}
        onAbrirAlertas={() => setTelaAtual('alertas')}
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
              onAdicionarDependente={() => setTelaAtual('cadastroDependente')}
              onAbrirDependente={dependente => {
                setDependenteSelecionado(dependente);
                setTelaAtual('perfilDependente');
              }}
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
            onAbrirHistorico={() => setTelaAtual('historico')}
        />
    );
  }

  if (telaAtual === 'vacinas') {
    // BANCO (Carol): passar onSalvar para gravar os dados enviados pelo formulário.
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

  if (telaAtual === 'cadastroDependente') {
    // BANCO (Carol): passar onSalvar para persistir o cadastro do dependente.
    return (
        <CadastroDependenteScreen
            onInicio={() => setTelaAtual('dashboard')}
            onAbrirCalendario={() => setTelaAtual('calendario')}
            onAbrirHistorico={() => setTelaAtual('historico')}
            onAbrirDependentes={() => setTelaAtual('dependentes')}
            onAbrirPerfil={() => setTelaAtual('perfil')}
        />
    );
  }

  if (telaAtual === 'perfilDependente' && dependenteSelecionado) {
    // BANCO (Carol): buscar o total de vacinas deste dependente em vez do número de exemplo.
    return (
        <PerfilDependenteScreen
            key={dependenteSelecionado.id}
            dependente={dependenteSelecionado}
            onVoltar={() => setTelaAtual('dependentes')}
            onInicio={() => setTelaAtual('dashboard')}
            onAbrirCalendario={() => setTelaAtual('calendario')}
            onAbrirVacinas={() => setTelaAtual('vacinas')}
            onAbrirPerfil={() => setTelaAtual('perfil')}
            totalVacinas={8} // Número fictício para testar o layout.
        />
    );
  }

  if (telaAtual === 'alertas') {
    // BANCO (Carol): buscar o histórico e enviá-lo pela propriedade notificacoes.
    return (
        <AlertasScreen
            onInicio={() => setTelaAtual('dashboard')}
            onAbrirPerfil={() => setTelaAtual('perfil')}
            onAbrirCalendario={() => setTelaAtual('calendario')}
            onAbrirVacinas={() => setTelaAtual('vacinas')}
            onAbrirDependentes={() => setTelaAtual('dependentes')}
        />
    );
  }

  if (telaAtual === 'historico') {
    return (
      <HistoricoScreen
        onVoltar={() => setTelaAtual('dashboard')}
      />
    );
  }

  return null;
}
