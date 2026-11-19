import { useEffect, useState } from 'react';
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore';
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
    const [perfilDados, setPerfilDados] = useState<PerfilCalculo | null>(null);
    const [resultado, setResultado] = useState<ResultadoCalculoVacinal>(RESULTADO_VAZIO);
    const [carregandoPerfil, setCarregandoPerfil] = useState(true);
    const [carregandoVacinas, setCarregandoVacinas] = useState(true);

    // 1. Busca dataNascimento, sexo e gestante do titular ou do dependente ativo
    useEffect(() => {
        let ativo = true;

        async function carregarPerfil() {
            const userId = auth.currentUser?.uid;
            if (!userId) {
                if (ativo) {
                    setPerfilDados(null);
                    setCarregandoPerfil(false);
                }
                return;
            }

            setCarregandoPerfil(true);
            try {
                const ref =
                    perfilAtivo?.tipo === 'dependente'
                        ? doc(db, 'dependentes', perfilAtivo.id)
                        : doc(db, 'usuarios', userId);

                const snap = await getDoc(ref);
                if (!ativo) return;

                if (snap.exists()) {
                    const d = snap.data();
                    setPerfilDados({
                        dataNascimento: normalizarDataFirestore(d.dataNascimento || d.nascimento),
                        sexo: d.sexo || '',
                        gestante: Boolean(d.gestante),
                    });
                } else {
                    setPerfilDados(null);
                }
            } catch (erro) {
                console.error('Erro ao buscar perfil para cálculo vacinal:', erro);
                if (ativo) setPerfilDados(null);
            } finally {
                if (ativo) setCarregandoPerfil(false);
            }
        }

        carregarPerfil();
        return () => {
            ativo = false;
        };
    }, [perfilAtivo]);

    // 2. Escuta as vacinas do Firestore em tempo real e recalcula automaticamente
    useEffect(() => {
        if (carregandoPerfil) return;

        const userId = auth.currentUser?.uid;
        if (!userId || !perfilDados || !perfilDados.dataNascimento) {
            setResultado(RESULTADO_VAZIO);
            setCarregandoVacinas(false);
            return;
        }

        setCarregandoVacinas(true);
        const isDependente = perfilAtivo?.tipo === 'dependente';
        const pacienteId = isDependente ? perfilAtivo.id : userId;

        const vacinasRef = collection(db, 'usuarios', userId, 'vacinas');
        const unsubscribe = onSnapshot(
            vacinasRef,
            snapshot => {
                const historico: VacinaHistorico[] = [];

                snapshot.forEach(docSnap => {
                    const data = docSnap.data();
                    const pertenceAoPerfil = isDependente
                        ? data.pacienteId === pacienteId
                        : !data.pacienteId || data.pacienteId === userId;

                    if (pertenceAoPerfil) {
                        historico.push({
                            id: docSnap.id,
                            nome: data.nome || data.vacina || '',
                            dataAplicacao: normalizarDataFirestore(data.dataAplicacao || data.data),
                            dose: data.dose || '',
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

        return () => unsubscribe();
    }, [perfilDados, perfilAtivo, carregandoPerfil]);

    const carregando = carregandoPerfil || carregandoVacinas;

    return {
        ...resultado, // proximaVacina, pendentes, futuras
        carregando,
        perfilIncompleto: !carregando && !perfilDados?.dataNascimento,
    };
}