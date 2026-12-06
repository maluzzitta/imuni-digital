import { useState, useEffect } from 'react';
import {
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { capturarFotoBase64, extrairVacinasDaImagem } from '../services/ocrService';

import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

type Props = {
  origemCadastro?: boolean;
  onVoltar: () => void;
  onIrParaDashboard: (mostrarConvite: boolean) => void;
  onConcluirCadastro?: (registrouVacinas: boolean) => void;
  onAbrirRegistroManual: () => void;
};

export default function RegistroScreen({
  origemCadastro = false,
  onVoltar,
  onIrParaDashboard,
  onConcluirCadastro,
  onAbrirRegistroManual,
}: Props) {
  const { perfilAtivo } = usePerfilAtivo();

  const [usuarioLogado, setUsuarioLogado] = useState<any>(auth.currentUser);
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [vacinaLida, setVacinaLida] = useState(false);
  const [quantidadeSalva, setQuantidadeSalva] = useState(0);

  useEffect(() => {
    const inscrito = onAuthStateChanged(auth, user => {
      setUsuarioLogado(user);
    });
    return () => inscrito();
  }, []);

  const processarCaderneta = async (usarCamera: boolean) => {
    const userId = usuarioLogado?.uid || auth.currentUser?.uid;
    if (!userId) {
      Alert.alert('Aguarde', 'Carregando a sua sessão. Tente novamente em um segundo.');
      return;
    }

    try {
      const base64 = await capturarFotoBase64(usarCamera);
      if (!base64) return;

      setImagemPreview(`data:image/jpeg;base64,${base64}`);
      setCarregando(true);

      const vacinasEncontradas = await extrairVacinasDaImagem(base64);

      if (vacinasEncontradas.length === 0) {
        Alert.alert(
          'Nenhuma vacina encontrada',
          'Não conseguimos identificar vacinas legíveis nessa imagem. Tente tirar uma foto mais nítida e iluminada.',
        );
        return;
      }

      const pacienteId =
        !origemCadastro && perfilAtivo?.tipo === 'dependente' ? perfilAtivo.id : userId;

      for (const vacina of vacinasEncontradas) {
        await addDoc(collection(db, 'usuarios', userId, 'vacinas'), {
          nome: vacina.nome || 'Vacina',
          fabricante: vacina.fabricante || '',
          lote: vacina.lote || '',
          dataAplicacao: vacina.dataAplicacao || '',
          dose: vacina.dose || 'Outra',
          pacienteId,
          origemRegistro: 'ocr',
          criadoEm: serverTimestamp(),
        });
      }

      setQuantidadeSalva(prev => prev + vacinasEncontradas.length);
      setVacinaLida(true);

      Alert.alert(
        'Caderneta digitalizada!',
        `${vacinasEncontradas.length} ${
          vacinasEncontradas.length === 1 ? 'vacina foi identificada e salva' : 'vacinas foram identificadas e salvas'
        } no histórico.`,
      );
    } catch (erro: any) {
      console.error('Erro no OCR da caderneta:', erro);
      Alert.alert('Erro', erro?.message || 'Não foi possível analisar a imagem.');
    } finally {
      setCarregando(false);
    }
  };

  const escolherOrigemFoto = () => {
    if (carregando) return;

    Alert.alert(
      'Digitalizar caderneta',
      'Como deseja enviar a foto da sua caderneta?',
      [
        { text: 'Tirar foto (Câmera)', onPress: () => processarCaderneta(true) },
        { text: 'Escolher da galeria', onPress: () => processarCaderneta(false) },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  };

  const handleAvancar = () => {
    if (origemCadastro) {
      onConcluirCadastro?.(vacinaLida);
      return;
    }
    onIrParaDashboard(!vacinaLida);
  };

  const labelBotaoPrincipal = origemCadastro
    ? vacinaLida
      ? 'Concluir e Ir para Login'
      : 'Pular e Ir para Login'
    : vacinaLida
      ? 'Concluir e Ir para Início'
      : 'Pular por agora';

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel={origemCadastro ? 'Ir para o login' : 'Voltar para o início'}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Voltar</Text>
          </Pressable>

          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/images/imuni-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="ImuniDigital"
            />
          </View>

          <Pressable style={styles.scanArea} onPress={escolherOrigemFoto}>
            {carregando ? (
              <>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.scanText}>Lendo caderneta...</Text>
              </>
            ) : imagemPreview ? (
              <Image source={{ uri: imagemPreview }} style={styles.scanImage} />
            ) : (
              <>
                <View style={styles.cameraIcon} accessible={false}>
                  <View style={styles.cameraTop} />
                  <View style={styles.cameraLens} />
                </View>
                <Text style={styles.scanText}>Escaneamento</Text>
              </>
            )}
          </Pressable>

          {quantidadeSalva > 0 && (
            <Text style={styles.successCount}>
              {quantidadeSalva} {quantidadeSalva === 1 ? 'vacina registrada' : 'vacinas registradas'}. Toque na imagem acima se quiser escanear outra página.
            </Text>
          )}

          <View style={styles.noticeCard}>
            <View style={styles.noticeIconBackground}>
              <Text style={styles.noticeIcon}>!</Text>
            </View>
            <Text style={styles.noticeText}>
              Aponte seu celular para sua caderneta física ou escolha uma foto da galeria
              para seu histórico ser registrado automaticamente.
            </Text>
          </View>

          <Pressable style={styles.manualButton} onPress={onAbrirRegistroManual}>
            <Text style={styles.manualButtonText}>Ou insira os dados manualmente</Text>
          </Pressable>

          <View style={styles.footer}>
            <PrimaryButton
              label={labelBotaoPrincipal}
              onPress={carregando ? undefined : handleAvancar}
            />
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
    backgroundImage: [
      'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
      'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
    ].join(', '),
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
    overflow: 'hidden',
  },

  scanImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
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

  successCount: {
    marginTop: 12,
    textAlign: 'center',
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },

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

  manualButton: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },

  manualButtonText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  footer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 32,
  },
});