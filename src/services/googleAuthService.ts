import { Platform } from 'react-native';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from './firebaseConfig';

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '';

let googleSigninConfigurado = false;

function carregarModuloNativoGoogle() {
  try {
    // Carregamento sob demanda para não quebrar o app no Expo Go ou na Web
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const modulo = require('@react-native-google-signin/google-signin');
    if (!modulo?.GoogleSignin) return null;
    return modulo;
  } catch {
    return null;
  }
}

export async function entrarComGoogle(): Promise<User | null> {
  // 1. Fluxo Web (funciona direto no navegador)
  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const resultado = await signInWithPopup(auth, provider);
      return resultado.user;
    } catch (erro: any) {
      if (
        erro?.code === 'auth/popup-closed-by-user' ||
        erro?.code === 'auth/cancelled-popup-request'
      ) {
        return null;
      }
      throw erro;
    }
  }

  // 2. Fluxo Nativo (Android APK / iOS Build via EAS)
  const modulo = carregarModuloNativoGoogle();
  if (!modulo) {
    throw new Error(
      'O Login com Google no celular funciona no APK/build instalado (não está disponível dentro do Expo Go). Você pode testar agora no navegador ou no APK gerado pelo EAS.',
    );
  }

  if (!GOOGLE_WEB_CLIENT_ID) {
    throw new Error(
      'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID não configurado no arquivo .env.',
    );
  }

  const { GoogleSignin, statusCodes } = modulo;

  if (!googleSigninConfigurado) {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
    });
    googleSigninConfigurado = true;
  }

  try {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const resposta = await GoogleSignin.signIn();

    if (resposta?.type === 'cancelled') {
      return null;
    }

    const idToken: string | null =
      resposta?.data?.idToken ?? resposta?.idToken ?? null;

    if (!idToken) {
      throw new Error(
        'Não foi possível obter o token do Google. Verifique o Web Client ID e o SHA-1 no Firebase.',
      );
    }

    const credencial = GoogleAuthProvider.credential(idToken);
    const resultado = await signInWithCredential(auth, credencial);
    return resultado.user;
  } catch (erro: any) {
    if (
      erro?.code === statusCodes?.SIGN_IN_CANCELLED ||
      erro?.code === 'SIGN_IN_CANCELLED'
    ) {
      return null;
    }
    if (erro?.code === statusCodes?.IN_PROGRESS) {
      return null;
    }
    if (erro?.code === statusCodes?.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('Google Play Services indisponível neste aparelho.');
    }
    throw erro;
  }
}