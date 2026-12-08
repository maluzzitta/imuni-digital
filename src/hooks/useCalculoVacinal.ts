import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import {
    calcularProximasVacinas,
    type PerfilCalculo,
    type ResultadoCalculoVacinal,
    type VacinaHistorico,
} from '../services/motorVacinas';

const RESULTADO_VAZIO: ResultadoCalculoVacinal = {
    proximaVacina: null,
    pendentes: [],
    futuras: [],
};

type PerfilComId = PerfilCalculo & {
    alvoId: string;
};

function normalizarDataFirestore(valor: any): string {
    if (!valor) return '';
    if (typeof valor === 'string') return valor.trim();

    let dt: Date | null = null;
    if (typeof valor.toDate === 'function') {
        dt = valor.toDate();
    } else if (valor instanceof Date) {
        dt = valor;
    }

    if (!dt || isNaN(dt.getTime())) return '';

    const d = String(dt.getDate()).padStart(2, '0');
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${dt.getFullYear()}`;
}

export function useCalculoVacinal() {
    const { perfilAtivo } = usePerfilAtivo();
    const [userId, setUserId] = useState<string | null>(auth.currentUser?.uid || null);
    const [perfilDados, setPerfilDados] = useState<PerfilComId | null>(null);
    const [resultado, setResultado] = useState<ResultadoCalculoVacinal>(RESULTADO_VAZIO);
    const [carregandoPerfil, setCarregandoPerfil] = useState(true);
    const [carregandoVacinas, setCarregandoVacinas] = useState(true);

    const isDependente = perfilAtivo?.tipo === 'dependente';
    const alvoAtualId = isDependente ? perfilAtivo?.id || null : userId;

    useEffect(() => {
        const unsubAuth = onAuthStateChanged(auth, user => {
            setUserId(user?.uid || null);
        });
        return () => unsubAuth();
    }, []);

    useEffect(() => {
        if (!userId || !alvoAtualId) {
            setPerfilDados(null);
            setResultado(RESULTADO_VAZIO);
            setCarregandoPerfil(false);
            setCarregandoVacinas(false);
            return;
        }

        setCarregandoPerfil(true);
        setCarregandoVacinas(true);
        setPerfilDados(null);
        setResultado(RESULTADO_VAZIO);

        const ref = isDependente
            ? doc(db, 'dependentes', alvoAtualId)
            : doc(db, 'usuarios', userId);

        const unsubscribePerfil = onSnapshot(
            ref,
            snap => {
                if (snap.exists()) {
                    const d = snap.data();

                    if (isDependente && d.responsavelUID && d.responsavelUID !== userId) {
                        setPerfilDados(null);
                        setCarregandoPerfil(false);
                        return;
                    }

                    setPerfilDados({
                        alvoId: alvoAtualId,
                        dataNascimento: normalizarDataFirestore(d.dataNascimento || d.nascimento),
                        sexo: d.sexo || '',
                        gestante: Boolean(d.gestante),
                    });
                } else {
                    setPerfilDados(null);
                }
                setCarregandoPerfil(false);
            },
            erro => {
                console.error('Erro ao escutar perfil para cálculo vacinal:', erro);
                setPerfilDados(null);
                setCarregandoPerfil(false);
            },
        );

        return () => unsubscribePerfil();
    }, [userId, alvoAtualId, isDependente]);

    useEffect(() => {
        if (carregandoPerfil) return;

        if (
            !userId ||
            !alvoAtualId ||
            !perfilDados ||
            perfilDados.alvoId !== alvoAtualId ||
            !perfilDados.dataNascimento
        ) {
            setResultado(RESULTADO_VAZIO);
            setCarregandoVacinas(false);
            return;
        }

        setCarregandoVacinas(true);

        const vacinasRef = collection(db, 'usuarios', userId, 'vacinas');
        const unsubscribeVacinas = onSnapshot(
            vacinasRef,
            snapshot => {
                const historico: VacinaHistorico[] = [];

                snapshot.forEach(docSnap => {
                    const data = docSnap.data();
                    const pertenceAoPerfil = isDependente
                        ? data.pacienteId === alvoAtualId
                        : !data.pacienteId || data.pacienteId === userId;

                    if (pertenceAoPerfil) {
                        historico.push({
                            id: docSnap.id,
                            nome: data.nome || data.vacina || '',
                            dataAplicacao: normalizarDataFirestore(data.dataAplicacao || data.data),
                            criadoEm: normalizarDataFirestore(data.criadoEm),
                            dose: data.dose || '',
                            vacinaOficialSus:
                                typeof data.vacinaOficialSus === 'boolean'
                                    ? data.vacinaOficialSus
                                    : null,
                            codigoSus: data.codigoSus || null,
                        });
                    }
                });

                const calculo = calcularProximasVacinas(perfilDados, historico);
                setResultado(calculo);
                setCarregandoVacinas(false);
            },
            erro => {
                console.error('Erro ao escutar vacinas:', erro);
                setCarregandoVacinas(false);
            },
        );

        return () => unsubscribeVacinas();
    }, [userId, alvoAtualId, isDependente, perfilDados, carregandoPerfil]);

    const carregando = carregandoPerfil || carregandoVacinas;

    return {
        ...resultado,
        carregando,
        perfilIncompleto: !carregando && !perfilDados?.dataNascimento,
    };
}