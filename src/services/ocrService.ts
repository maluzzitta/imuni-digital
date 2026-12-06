import * as ImagePicker from 'expo-image-picker';

export type VacinaExtraida = {
    nome: string;
    fabricante: string;
    lote: string;
    dataAplicacao: string;
    dose: string;
};

const VACINAS_CONHECIDAS = [
    'Hepatite B',
    'Hepatite A',
    'COVID-19',
    'Covid',
    'Febre Amarela',
    'Tríplice Viral',
    'Tetra Viral',
    'Influenza',
    'Gripe',
    'HPV',
    'BCG',
    'Pentavalente',
    'Pneumocócica',
    'Meningocócica',
    'Rotavírus',
    'Varicela',
    'Dengue',
    'dTpa',
    'dT',
    'Tétano',
    'VIP',
    'VOP',
    'Poliomielite',
];

const FABRICANTES_CONHECIDOS = [
    'Butantan',
    'Fiocruz',
    'Bio-Manguinhos',
    'Pfizer',
    'AstraZeneca',
    'Janssen',
    'Moderna',
    'Coronavac',
    'Sanofi',
    'GSK',
    'Merck',
    'MSD',
    'Serum',
    'Takeda',
];

export async function capturarFotoBase64(usarCamera: boolean): Promise<string | null> {
    if (usarCamera) {
        const permissao = await ImagePicker.requestCameraPermissionsAsync();
        if (!permissao.granted) {
            throw new Error('Permissão de câmera negada.');
        }
    } else {
        const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permissao.granted) {
            throw new Error('Permissão de galeria negada.');
        }
    }

    const resultado = usarCamera
        ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.6,
              base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.6,
              base64: true,
          });

    if (resultado.canceled || !resultado.assets?.[0]?.base64) {
        return null;
    }

    return resultado.assets[0].base64;
}

function normalizarData(texto: string): string {
    const match = texto.match(/(\d{2})[\/.-](\d{2})[\/.-](\d{2,4})/);
    if (!match) return '';
    const [, dia, mes, ano] = match;
    const anoCompleto = ano.length === 2 ? `20${ano}` : ano;
    return `${dia}/${mes}/${anoCompleto}`;
}

function extrairDose(texto: string): string {
    const t = texto.toLowerCase();
    if (t.includes('única') || t.includes('unica') || /\bdu\b/.test(t)) return 'Dose única';
    if (t.includes('1ª') || t.includes('1a') || t.includes('primeira') || /\bd1\b/.test(t)) return '1ª dose';
    if (t.includes('2ª') || t.includes('2a') || t.includes('segunda') || /\bd2\b/.test(t)) return '2ª dose';
    if (t.includes('3ª') || t.includes('3a') || t.includes('terceira') || /\bd3\b/.test(t)) return '3ª dose';
    if (t.includes('reforço') || t.includes('reforco') || /\bref\b/.test(t)) return 'Reforço';
    return 'Outra';
}

function extrairLote(texto: string): string {
    const match = texto.match(/lote[:\s#-]*([A-Z0-9-]{3,15})/i);
    return match ? match[1].toUpperCase() : '';
}

function extrairFabricante(texto: string): string {
    const encontrado = FABRICANTES_CONHECIDOS.find(fab =>
        texto.toLowerCase().includes(fab.toLowerCase()),
    );
    return encontrado || '';
}

function interpretarTextoOCR(textoBruto: string): VacinaExtraida[] {
    const linhas = textoBruto
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    const vacinas: VacinaExtraida[] = [];
    const dataGlobal = normalizarData(textoBruto);
    const loteGlobal = extrairLote(textoBruto);
    const fabricanteGlobal = extrairFabricante(textoBruto);
    const doseGlobal = extrairDose(textoBruto);

    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i];
        const vacinaEncontrada = VACINAS_CONHECIDAS.find(v =>
            linha.toLowerCase().includes(v.toLowerCase()),
        );

        if (vacinaEncontrada) {
            const contexto = [
                linhas[i - 1] || '',
                linha,
                linhas[i + 1] || '',
                linhas[i + 2] || '',
            ].join(' ');

            vacinas.push({
                nome: vacinaEncontrada,
                fabricante: extrairFabricante(contexto) || fabricanteGlobal,
                lote: extrairLote(contexto) || loteGlobal,
                dataAplicacao: normalizarData(contexto) || dataGlobal,
                dose: extrairDose(contexto) !== 'Outra' ? extrairDose(contexto) : doseGlobal,
            });
        }
    }

    if (vacinas.length === 0 && (dataGlobal || loteGlobal || fabricanteGlobal)) {
        vacinas.push({
            nome: linhas[0]?.slice(0, 40) || 'Vacina',
            fabricante: fabricanteGlobal,
            lote: loteGlobal,
            dataAplicacao: dataGlobal,
            dose: doseGlobal,
        });
    }

    return vacinas;
}

export async function extrairVacinasDaImagem(base64: string): Promise<VacinaExtraida[]> {
    const apiKey = process.env.EXPO_PUBLIC_OCRSPACE_API_KEY;
    if (!apiKey) {
        throw new Error('Chave EXPO_PUBLIC_OCRSPACE_API_KEY não configurada no .env');
    }

    const formData = new FormData();
    formData.append('base64Image', `data:image/jpeg;base64,${base64}`);
    formData.append('language', 'por');
    formData.append('isOverlayRequired', 'false');
    formData.append('OCREngine', '2');

    const resposta = await fetch('https://api.ocr.space/parse/image', {
        method: 'POST',
        headers: {
            apikey: apiKey,
        },
        body: formData,
    });

    const dados = await resposta.json();

    if (dados.IsErroredOnProcessing) {
        const mensagem = Array.isArray(dados.ErrorMessage)
            ? dados.ErrorMessage.join(' ')
            : dados.ErrorMessage || 'Erro ao processar imagem na OCR.space.';
        throw new Error(mensagem);
    }

    const textoExtraido = dados?.ParsedResults?.[0]?.ParsedText;
    if (!textoExtraido) {
        return [];
    }

    console.log('--- TEXTO EXTRAÍDO PELA OCR.SPACE ---\n', textoExtraido);
    return interpretarTextoOCR(textoExtraido);
}