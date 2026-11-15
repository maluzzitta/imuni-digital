import { useState, useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Menu, UserRound } from 'lucide-react-native';

// Importações do Firebase
import { collection, query, getDocs } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';

import { BottomBar } from '../components/BottomBar';
import { colors } from '../theme/colors';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirVacinas: () => void;
};

type Evento = {
    id: string;
    pessoa: string;
    vacina: string;
    data: Date;
    cor: string;
    tipo: 'historico' | 'prevista'; // Define se já tomou ou se é uma sugestão do app
};

const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const diasSemana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const pessoas = [
    { nome: 'Você (Tomadas)', cor: '#1E5F46' },
    { nome: 'Você (Previstas)', cor: '#BD2200' }, // Vermelho para chamar a atenção para a próxima dose
];

function mesmoDia(primeira: Date, segunda: Date) {
    return (
        primeira.getFullYear() === segunda.getFullYear() &&
        primeira.getMonth() === segunda.getMonth() &&
        primeira.getDate() === segunda.getDate()
    );
}

function diferencaEmDias(data: Date, referencia: Date) {
    const destino = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
    const origem = Date.UTC(referencia.getFullYear(), referencia.getMonth(), referencia.getDate());
    return Math.round((destino - origem) / 86400000);
}

function formatarData(data: Date) {
    return data.toLocaleDateString('pt-BR');
}

// MOTOR DE INTELIGÊNCIA: Calcula a próxima dose baseada no nome da vacina
function calcularProximaDose(nomeVacina: string, dataUltimaDose: Date): Date | null {
    const vacina = nomeVacina.toLowerCase();
    const proximaData = new Date(dataUltimaDose);

    if (vacina.includes('hepatite b')) {
        // Exemplo: 2ª dose 30 dias após a 1ª
        proximaData.setDate(proximaData.getDate() + 30);
        return proximaData;
    } 
    if (vacina.includes('hpv')) {
        // Exemplo: 2ª dose 6 meses após a 1ª
        proximaData.setMonth(proximaData.getMonth() + 6);
        return proximaData;
    }
    if (vacina.includes('dt') || vacina.includes('tétano')) {
        // Exemplo: Reforço a cada 10 anos
        proximaData.setFullYear(proximaData.getFullYear() + 10);
        return proximaData;
    }
    
    // Se não tiver regra matemática definida, não sugere próxima dose.
    return null;
}

export default function CalendarScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirVacinas,
}: Props) {
    const [hoje] = useState(() => {
        const agora = new Date();
        return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    });

    const [mesVisivel, setMesVisivel] = useState(() => new Date(hoje.getFullYear(), hoje.getMonth(), 1));
    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [anosAbertos, setAnosAbertos] = useState(false);
    const [inicioAnos, setInicioAnos] = useState(hoje.getFullYear() - 5);
    
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [carregando, setCarregando] = useState(true);

    // BUSTA OS DADOS REAIS DO FIREBASE
    useEffect(() => {
        async function carregarVacinas() {
            const userId = auth.currentUser?.uid;
            if (!userId) {
                setCarregando(false);
                return;
            }

            try {
                const q = query(collection(db, 'usuarios', userId, 'vacinas'));
                const querySnapshot = await getDocs(q);
                
                let vacinasReais: Evento[] = [];

                querySnapshot.forEach((doc) => {
                    const dados = doc.data();
                    // Converte a string "DD/MM/AAAA" que salvamos para formato Date real
                    const partesData = dados.dataAplicacao.split('/');
                    const dataReal = new Date(Number(partesData[2]), Number(partesData[1]) - 1, Number(partesData[0]));

                    // 1. Adiciona a vacina que a pessoa JÁ TOMOU ao calendário (Cor verde)
                    vacinasReais.push({
                        id: doc.id,
                        pessoa: 'Você',
                        vacina: dados.nome,
                        data: dataReal,
                        cor: '#1E5F46',
                        tipo: 'historico'
                    });

                    // 2. INTELIGÊNCIA: Verifica se essa vacina exige uma próxima dose
                    const dataProximaDose = calcularProximaDose(dados.nome, dataReal);
                    if (dataProximaDose) {
                        vacinasReais.push({
                            id: `prev-${doc.id}`,
                            pessoa: 'Você',
                            vacina: `Próxima: ${dados.nome}`,
                            data: dataProximaDose,
                            cor: '#BD2200', // Vermelho para alertar
                            tipo: 'prevista'
                        });
                    }
                });

                setEventos(vacinasReais);
            } catch (error) {
                console.error("Erro ao buscar vacinas: ", error);
            } finally {
                setCarregando(false);
            }
        }

        carregarVacinas();
    }, []);

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const quantidadeDias = new Date(ano, mes + 1, 0).getDate();
    const quantidadeCelulas = Math.ceil((primeiroDiaSemana + quantidadeDias) / 7) * 7;
    const dias = Array.from({ length: quantidadeCelulas }, (_, indice) => new Date(ano, mes, indice - primeiroDiaSemana + 1));

    const eventosDoDia = diaSelecionado ? eventos.filter(evento => mesmoDia(evento.data, diaSelecionado)) : [];
    
    const proximoEvento = [...eventos]
        .filter(evento => diferencaEmDias(evento.data, hoje) >= 0 && evento.tipo === 'prevista')
        .sort((a, b) => a.data.getTime() - b.data.getTime())[0];

    const diasRestantes = proximoEvento ? diferencaEmDias(proximoEvento.data, hoje) : null;

    function mudarMes(direcao: number) {
        setMesVisivel(new Date(ano, mes + direcao, 1));
        setDiaSelecionado(null);
    }

    function abrirAnos() {
        setInicioAnos(ano - 5);
        setAnosAbertos(true);
    }

    function escolherAno(novoAno: number) {
        setMesVisivel(new Date(novoAno, mes, 1));
        setDiaSelecionado(null);
        setAnosAbertos(false);
    }

    function selecionarDia(data: Date) {
        setDiaSelecionado(data);
        setMesVisivel(new Date(data.getFullYear(), data.getMonth(), 1));
    }

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />

                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <View style={styles.header}>
                        <View style={styles.headerCircle}><Menu size={20} color={colors.ink} /></View>
                        <Text style={styles.pageTitle}>Calendário Inteligente</Text>
                        <Pressable onPress={onAbrirPerfil} style={styles.headerCircle}>
                            <UserRound size={20} color={colors.ink} />
                        </Pressable>
                    </View>

                    {carregando ? (
                        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
                    ) : (
                        <>
                            <View style={styles.calendar}>
                                <View style={styles.monthHeader}>
                                    <Pressable onPress={() => mudarMes(-1)} style={styles.arrowButton}>
                                        <ChevronLeft size={22} color={colors.ink} />
                                    </Pressable>
                                    <Pressable onPress={abrirAnos} style={styles.monthButton}>
                                        <Text style={styles.monthTitle}>{meses[mes]} {ano}</Text>
                                    </Pressable>
                                    <Pressable onPress={() => mudarMes(1)} style={styles.arrowButton}>
                                        <ChevronRight size={22} color={colors.ink} />
                                    </Pressable>
                                </View>

                                <View style={styles.week}>
                                    {diasSemana.map((dia, indice) => (
                                        <Text key={indice} style={styles.weekLabel}>{dia}</Text>
                                    ))}
                                </View>

                                <View style={styles.grid}>
                                    {dias.map(data => {
                                        const selecionado = diaSelecionado !== null && mesmoDia(data, diaSelecionado);
                                        const atual = mesmoDia(data, hoje);
                                        const foraDoMes = data.getMonth() !== mes;
                                        const eventosDaData = eventos.filter(evento => mesmoDia(evento.data, data));
                                        const cores = [...new Set(eventosDaData.map(evento => evento.cor))];

                                        return (
                                            <Pressable key={data.getTime()} onPress={() => selecionarDia(data)} style={styles.dayCell}>
                                                <View style={[styles.dayCircle, atual && styles.today, selecionado && styles.selectedDay]}>
                                                    <Text style={[styles.dayText, foraDoMes && styles.outsideDay, selecionado && styles.selectedText]}>
                                                        {data.getDate()}
                                                    </Text>
                                                </View>
                                                <View style={styles.indicators}>
                                                    {cores.map(cor => (
                                                        <View key={cor} style={[styles.indicator, { backgroundColor: cor }]} />
                                                    ))}
                                                </View>
                                            </Pressable>
                                        );
                                    })}
                                </View>
                            </View>

                            <View style={styles.legend}>
                                {pessoas.map(pessoa => (
                                    <View key={pessoa.nome} style={styles.legendItem}>
                                        <View style={[styles.indicator, { backgroundColor: pessoa.cor }]} />
                                        <Text style={styles.secondaryText}>{pessoa.nome}</Text>
                                    </View>
                                ))}
                            </View>

                            {diaSelecionado && (
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>{formatarData(diaSelecionado)}</Text>
                                    {eventosDoDia.length === 0 ? (
                                        <Text style={styles.emptyText}>Nenhuma vacina prevista para este dia.</Text>
                                    ) : (
                                        eventosDoDia.map(evento => (
                                            <View key={evento.id} style={[styles.eventCard, { borderLeftColor: evento.cor }]}>
                                                <Text style={styles.person}>{evento.pessoa}</Text>
                                                <Text style={styles.vaccineName}>{evento.vacina}</Text>
                                                <Text style={styles.secondaryText}>{formatarData(evento.data)}</Text>
                                            </View>
                                        ))
                                    )}
                                </View>
                            )}

                            <View style={styles.nextCard}>
                                <Text style={styles.sectionTitle}>SUGESTÃO DA INTELIGÊNCIA IMUNI</Text>
                                {proximoEvento ? (
                                    <>
                                        <Text style={styles.person}>{proximoEvento.pessoa}</Text>
                                        <Text style={[styles.vaccineName, {color: '#BD2200'}]}>{proximoEvento.vacina}</Text>
                                        <Text style={styles.secondaryText}>
                                            Prevista para {formatarData(proximoEvento.data)}
                                            {'\n'}
                                            {diasRestantes === 0 ? 'Hoje' : `Daqui a ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`}
                                        </Text>
                                    </>
                                ) : (
                                    <Text style={styles.emptyText}>Você está com todas as vacinas em dia! Nenhuma dose prevista baseada no seu histórico.</Text>
                                )}
                            </View>
                        </>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']}>
                    <BottomBar
                        activeTab="calendario"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'perfil') onAbrirPerfil();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>

                {/* MODAL DE ANOS INTACTO */}
                <Modal visible={anosAbertos} transparent animationType="fade" onRequestClose={() => setAnosAbertos(false)}>
                    <View style={styles.overlay}>
                        <Pressable style={styles.modalBackdrop} onPress={() => setAnosAbertos(false)} />
                        <View style={styles.yearSheet} accessibilityViewIsModal>
                            <Text style={styles.pageTitle}>Escolher ano</Text>
                            <View style={styles.monthHeader}>
                                <Pressable onPress={() => setInicioAnos(inicioAnos - 12)} style={styles.arrowButton}><ChevronLeft size={22} color={colors.ink} /></Pressable>
                                <Text style={styles.person}>{inicioAnos}–{inicioAnos + 11}</Text>
                                <Pressable onPress={() => setInicioAnos(inicioAnos + 12)} style={styles.arrowButton}><ChevronRight size={22} color={colors.ink} /></Pressable>
                            </View>
                            <View style={styles.grid}>
                                {Array.from({ length: 12 }, (_, i) => {
                                    const opcao = inicioAnos + i;
                                    return (
                                        <Pressable key={opcao} onPress={() => escolherAno(opcao)} style={[styles.yearOption, opcao === ano && styles.selectedDay]}>
                                            <Text style={styles.person}>{opcao}</Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                            <Pressable onPress={() => setAnosAbertos(false)} style={styles.closeButton}><Text style={styles.person}>Fechar</Text></Pressable>
                        </View>
                    </View>
                </Modal>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

// Mantenha os seus styles intactos exatamente como estavam no original
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    background: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF', backgroundImage: ['radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)', 'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)'].join(', ') },
    content: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 24 },
    headerCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
    pageTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    calendar: { padding: 12, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.back },
    monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 12 },
    arrowButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
    monthButton: { flex: 1, minHeight: 44, justifyContent: 'center' },
    monthTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    week: { flexDirection: 'row', marginBottom: 8 },
    weekLabel: { width: '14.285714%', color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: { width: '14.285714%', minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    dayCircle: { minWidth: 32, minHeight: 32, borderRadius: 16, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
    today: { borderColor: colors.text },
    selectedDay: { backgroundColor: colors.primary },
    dayText: { color: colors.ink, fontSize: 13, fontWeight: '600' },
    outsideDay: { color: colors.border },
    selectedText: { color: colors.ink, fontWeight: '700' },
    indicators: { minHeight: 8, flexDirection: 'row', justifyContent: 'center', gap: 2 },
    indicator: { width: 8, height: 4, borderRadius: 2 },
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 14 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    section: { marginTop: 24 },
    sectionTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 12 },
    eventCard: { backgroundColor: colors.back, borderRadius: 16, borderLeftWidth: 5, padding: 16, marginBottom: 10, gap: 5 },
    person: { color: colors.text, fontSize: 14, fontWeight: '600' },
    vaccineName: { color: colors.ink, fontSize: 17, fontWeight: '700' },
    secondaryText: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    nextCard: { marginTop: 24, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.back, gap: 6 },
    emptyText: { color: colors.muted, fontSize: 14, lineHeight: 21 },
    overlay: { flex: 1, backgroundColor: '#00000055', justifyContent: 'center', padding: 24 },
    modalBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
    yearSheet: { width: '100%', maxWidth: 400, alignSelf: 'center', backgroundColor: colors.back, padding: 20, borderRadius: 24 },
    yearOption: { width: '33.333333%', minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    closeButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});