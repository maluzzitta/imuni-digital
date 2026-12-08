import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowLeft, MailCheck } from 'lucide-react-native';
import { sendPasswordResetEmail } from 'firebase/auth';

import { AuthField } from '../components/AuthField';
import { PrimaryButton } from '../components/PrimaryButton';
import { auth } from '../services/firebaseConfig';
import { colors } from '../theme/colors';

type Props = {
  emailInicial?: string;
  onVoltarLogin: () => void;
};

function validarFormatoEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function mapearErroRecuperacao(code?: string): { titulo: string; mensagem: string } {
  switch (code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return {
        titulo: 'E-mail inválido',
        mensagem: 'O endereço de e-mail informado não possui um formato válido.',
      };
    case 'auth/user-not-found':
      return {
        titulo: 'Conta não encontrada',
        mensagem: 'Não encontramos uma conta cadastrada com este endereço de e-mail.',
      };
    case 'auth/network-request-failed':
      return {
        titulo: 'Sem conexão',
        mensagem: 'Falha de conexão com a internet. Verifique sua rede e tente novamente.',
      };
    case 'auth/too-many-requests':
      return {
        titulo: 'Muitas tentativas',
        mensagem: 'Aguarde alguns minutos antes de solicitar um novo e-mail de redefinição.',
      };
    default:
      return {
        titulo: 'Não foi possível enviar',
        mensagem: 'Ocorreu um erro ao solicitar a redefinição de senha. Tente novamente em instantes.',
      };
  }
}

export default function RecuperarSenhaScreen({
  emailInicial = '',
  onVoltarLogin,
}: Props) {
  const [email, setEmail] = useState(emailInicial);
  const [carregando, setCarregando] = useState(false);
  const [erroInline, setErroInline] = useState<string | null>(null);
  const [emailEnviado, setEmailEnviado] = useState<string | null>(null);

  function handleAlterarEmail(texto: string) {
    setEmail(texto);
    if (erroInline) setErroInline(null);
  }

  async function handleEnviarRecuperacao() {
    const emailFormatado = email.trim().toLowerCase();

    if (!emailFormatado) {
      const msg = 'Informe o endereço de e-mail associado à sua conta.';
      setErroInline(msg);
      Alert.alert('Campo obrigatório', msg);
      return;
    }

    if (!validarFormatoEmail(emailFormatado)) {
      const msg = 'Informe um endereço de e-mail válido (ex: nome@email.com).';
      setErroInline(msg);
      Alert.alert('E-mail inválido', msg);
      return;
    }

    setErroInline(null);
    setCarregando(true);

    try {
      auth.languageCode = 'pt';
      await sendPasswordResetEmail(auth, emailFormatado);
      setEmailEnviado(emailFormatado);

      Alert.alert(
        'Instruções enviadas!',
        'Enviamos as instruções para redefinir sua senha. Verifique sua caixa de entrada e a pasta de spam.',
      );
    } catch (error: any) {
      const detalhe = mapearErroRecuperacao(error?.code);
      setErroInline(detalhe.mensagem);
      Alert.alert(detalhe.titulo, detalhe.mensagem);
    } finally {
      setCarregando(false);
    }
  }

  function handleTentarOutroEmail() {
    setEmailEnviado(null);
    setErroInline(null);
  }

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onVoltarLogin}
        disabled={carregando}
        accessibilityRole="button"
        accessibilityLabel="Voltar para o login"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <ArrowLeft size={18} color={colors.text} />
        <Text style={styles.backText}>Voltar para o login</Text>
      </Pressable>

      <Text style={styles.title}>Recuperar senha</Text>

      {emailEnviado ? (
        <View style={styles.successCard}>
          <View style={styles.successIconBox}>
            <MailCheck size={28} color={colors.text} />
          </View>

          <Text style={styles.successTitle}>Instruções enviadas!</Text>
          <Text style={styles.successDescription}>
            Se existir uma conta associada a{' '}
            <Text style={styles.emailHighlight}>{emailEnviado}</Text>, você receberá um e-mail do Firebase com o link oficial para criar uma nova senha.
          </Text>
          <Text style={styles.spamHint}>
            Confira também a pasta de spam ou lixo eletrônico caso não encontre a mensagem em alguns minutos.
          </Text>

          <PrimaryButton
            label="Voltar para o login"
            onPress={onVoltarLogin}
            style={styles.actionButton}
          />

          <Pressable
            onPress={handleTentarOutroEmail}
            accessibilityRole="button"
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Informar outro e-mail</Text>
          </Pressable>
        </View>
      ) : (
        <View>
          <Text style={styles.description}>
            Informe o endereço de e-mail cadastrado na sua conta. Enviaremos as instruções para você redefinir sua senha.
          </Text>

          <AuthField
            label="EMAIL"
            placeholder="seuemail@exemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            value={email}
            onChangeText={handleAlterarEmail}
            editable={!carregando}
          />

          {erroInline && <Text style={styles.errorText}>{erroInline}</Text>}

          {carregando ? (
            <ActivityIndicator
              size="large"
              color={colors.primary}
              style={styles.loader}
            />
          ) : (
            <PrimaryButton
              label="Enviar instruções"
              onPress={handleEnviarRecuperacao}
              style={styles.actionButton}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 40,
    marginBottom: 14,
  },
  backText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 22,
  },
  errorText: {
    color: '#8C3535',
    fontSize: 12,
    fontWeight: '600',
    marginTop: -8,
    marginBottom: 14,
  },
  loader: {
    marginVertical: 20,
  },
  actionButton: {
    marginTop: 8,
  },
  successCard: {
    backgroundColor: colors.back,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
  },
  successIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.mint,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  successDescription: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 10,
  },
  emailHighlight: {
    color: colors.ink,
    fontWeight: '700',
  },
  spamHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 16,
  },
  secondaryButton: {
    minHeight: 42,
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});