import { useState, useEffect } from 'react';
import { Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, Alert, ActivityIndicator } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// importações do firebase
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

type Props = {
  onVoltar: () => void;
  // função que avisa o dashboard se deve mostrar o convite (registro de caderneta depois do cadastro)
  onIrParaDashboard: (mostrarConvite: boolean) => void;
  onAbrirRegistroManual: () => void;
};

export default function RegistroScreen({ onVoltar, onIrParaDashboard, onAbrirRegistroManual }: Props) {
  // O espião agora está no lugar certo, dentro da função única!
  const [usuarioLogado, setUsuarioLogado] = useState<any>(null);
  

  useEffect(() => {
    const inscrito = onAuthStateChanged(auth, (user) => {
      setUsuarioLogado(user);
    });
    return () => inscrito();
  }, []);

  const [imagemTirada, setImagemTirada] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  // estado para saber se o utilizador já leu uma vacina
  const [vacinaLida, setVacinaLida] = useState(false); 

  // mudar para 'true' ativa a api google vision
  const USAR_API_REAL = false;
  const GOOGLE_VISION_API_KEY = 'AIzaSyBtWFbIrko2NouddW13rXAu0nml6HK0sew';

  // Função 2: Agora com dupla personalidade (Simulação e Real)
  const analisarImagemComGoogleVision = async (base64Image: string) => {
    setCarregando(true);
    try {
      
      // MODO SIMULAÇÃO --------- (para desenvolvimento e inserção no firestore)
      if (!USAR_API_REAL) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Agora usamos a variável do nosso espião que esperou a memória carregar
        if (!usuarioLogado) {
          Alert.alert("Aguarde", "Carregando a sua sessão. Tente clicar novamente em um segundo.");
          setCarregando(false);
          return;
        }

        // pacote de dados - walter
        const dadosVacina = {
          pessoaId: usuarioLogado.uid,         // Usa o uid do utilizador confirmado
          responsavelUID: usuarioLogado.uid,
          tipo: "usuario",                     // Por enquanto é o titular
          vacinaId: "Hepatite B",              // Nome extraído da vacina
          dose: 1,                             // Opcional/Fixo por agora
          dataAplicacao: new Date(),           // Data atual simulando a data da vacina
          criadoEm: serverTimestamp(),         // Regra do relatório: usar serverTimestamp()
          origemRegistro: "ocr",               // Regra: "ocr" ou "manual"
          conferencia: "pendente",             // Regra: "pendente"
          ambiente: "desenvolvimento",         // Ambiente de testes
          lote: "AB12345"
        };

        // comando que envia para a coleção 'aplicacaoVacinal' no firestore
        await addDoc(collection(db, 'aplicacaoVacinal'), dadosVacina);

        console.log("--- VACINA SALVA NO BANCO DE DADOS! ---", dadosVacina.vacinaId);
        Alert.alert("Sucesso", "A vacina foi lida e guardada no seu histórico!");
        
        setVacinaLida(true); 
        return; 
      }

      // MODO API REAL --------- (para o futuro)
      const resposta = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_VISION_API_KEY}`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{ image: { content: base64Image }, features: [{ type: 'TEXT_DETECTION' }] }],
        }),
      });

      const dados = await resposta.json();

      if (dados.error) {
        console.error("Motivo da recusa da Google:", dados.error.message);
        Alert.alert("Erro na Chave/API", dados.error.message);
        return;
      }

      const textoExtraido = dados?.responses?.[0]?.textAnnotations?.[0]?.description;

      if (textoExtraido) {
        console.log("--- TEXTO LIDO DA CADERNETA (REAL) ---");
        console.log(textoExtraido);
        Alert.alert("Sucesso!", "Caderneta lida de verdade! Verifique o console.");
        
        // muda para true pois a leitura deu certo
        setVacinaLida(true);
      } else {
        Alert.alert("Aviso", "Não conseguimos identificar texto nesta imagem.");
      }
    } catch (erro) {
      console.error(erro);
      Alert.alert("Erro", "Falha de rede ao contactar a API.");
    } finally {
      setCarregando(false);
    }
  };

  // Função 1: abre a galeria/câmera e pega a imagem
  const escolherImagem = async () => {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      // Voltamos ao MediaTypeOptions (pode ignorar o aviso amarelo no terminal)
      mediaTypes: ImagePicker.MediaTypeOptions.Images, 
      base64: true,
      quality: 0.8,
    });

    if (!resultado.canceled && resultado.assets[0].base64) {
      setImagemTirada(resultado.assets[0].uri);
      analisarImagemComGoogleVision(resultado.assets[0].base64);
    }
  };

  // função que ocorrerá ao clicar no texto de registro manual
  const abrirRegistroManual = () => {
    onAbrirRegistroManual();

    return;
  };

  return (
    <View style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>

          <Pressable
            onPress={onVoltar}
            accessibilityRole="button"
            accessibilityLabel="Voltar para o cadastro"
            style={styles.backButton}>
            <Text style={styles.backText}>← Voltar</Text>
          </Pressable>

          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/images/imuni-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessible
              accessibilityLabel="ImuniDigital"/>
          </View>

          {/* O container de escaneamento agora é um botão clicável */}
          <Pressable style={styles.scanArea} onPress={escolherImagem}>
            {carregando ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : imagemTirada ? (
              <Image source={{ uri: imagemTirada }} style={styles.scanImage} />
            ) : (
              <>
                <View style={styles.cameraIcon} accessible={false}>
                  <View style={styles.cameraTop}/>
                  <View style={styles.cameraLens}/>
                </View>
                <Text style={styles.scanText}>Escaneamento</Text>
              </>
            )}
          </Pressable>

          <View style={styles.noticeCard}>
            <View style={styles.noticeIconBackground}>
              <Text style={styles.noticeIcon}>!</Text>
            </View>
            <Text style={styles.noticeText}>
              Aponte seu celular para sua caderneta física ou baixe do seu celular,
              para seu histórico ser registrado.
            </Text>
          </View>

          {/* botão de registro manual da caderneta */}
          <Pressable style={styles.manualButton} onPress={abrirRegistroManual}>
            <Text style={styles.manualButtonText}>Ou insira os dados manualmente</Text>
          </Pressable>

          <View style={styles.footer}>
            {/* agora botão muda de texto e de ação dependendo se a vacina já foi lida ou não. @MALU PODE MUDAR O TEXTO AQUI SE VOCÊ QUISER*/}
            <PrimaryButton 
              label={vacinaLida ? "Concluir e Ir para Início" : "Pular por agora"}
              onPress={() => onIrParaDashboard(!vacinaLida)} 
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

    // Mantém o acesso ao registro manual adicionado pela Carol.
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