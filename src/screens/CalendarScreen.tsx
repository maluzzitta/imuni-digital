import { useState, useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Menu, UserRound } from 'lucide-react-native';

// Importações do Firebase
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import {
    calcularProximasVacinas,
    type SugestaoVacina,
    type VacinaHistorico,
} from '../services/motorVacinas';

import { BottomBar } from '../components/BottomBar';
import { colors } from '../theme/colors';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
};

type Evento = {
    id: string;
    pessoa: string;
    vacina: string;
    detalhe?: string;
    data: Date;
    cor: string;
    tipo: 'historico' | 'prevista';
};

type RecomendacaoExibicao = SugestaoVacina & {
    idUnico: string;
    pessoa: string;
    corPessoa: string;
    dataAlvo: Date | null;
};

type ItemLegenda = {
    nome: string;
    cor: string;
};

const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const diasSemana = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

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

function converterParaDate(valor: any): Date | null {
    if (!valor) return null;
    if (typeof valor.toDate === 'function') return valor.toDate();
    if (valor instanceof Date) return valor;
    if (typeof valor === 'string' && valor.includes('/')) {
        const [dia, mes, ano] = valor.split('/').map(Number);
        if (dia && mes && ano) return new Date(ano, mes - 1, dia);
    }
    const data = new Date(valor);
    return isNaN(data.getTime()) ? null : data;
}

function formatarDataParaMotor(valor: any): string {
    const data = converterParaDate(valor);
    if (!data) return '';
    const d = String(data.getDate()).padStart(2, '0');
    const m = String(data.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${data.getFullYear()}`;
}

export default function CalendarScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirVacinas,
    onAbrirHistorico,
}: Props) {
    const { perfilAtivo } = usePerfilAtivo();

    const [hoje] = useState(() => {
        const agora = new Date();
        return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    });

    const [mesVisivel, setMesVisivel] = useState(() => new Date(hoje.getFullYear(), hoje.getMonth(), 1));
    const [diaSelecionado, setDiaSelecionado] = useState<Date | null>(null);
    const [anosAbertos, setAnosAbertos] = useState(false);
    const [inicioAnos, setInicioAnos] = useState(hoje.getFullYear() - 5);

    const [nomePerfil, setNomePerfil] = useState('usuário');
    const [legenda, setLegenda] = useState<ItemLegenda[]>([]);
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [recomendacoes, setRecomendacoes] = useState<RecomendacaoExibicao[]>([]);
    const [carregando, setCarregando] = useState(true);

    const ehDependente = perfilAtivo?.tipo === 'dependente';
    const corPerfilAtivo =
        ehDependente && perfilAtivo?.cor ? perfilAtivo.cor : colors.primary;

    useEffect(() => {
        async function carregarDados() {
            const userId = auth.currentUser?.uid;
            if (!userId) {
                setCarregando(false);
                return;
            }

            setCarregando(true);
            try {
                // 1. Buscar dados completos do titular
                let primeiroNomeTitular = 'Você';
                let dadosTitular: any = null;

                const userSnap = await getDoc(doc(db, 'usuarios', userId));
                if (userSnap.exists()) {
                    dadosTitular = userSnap.data();
                    if (dadosTitular.nome) {
                        primeiroNomeTitular = dadosTitular.nome.split(' ')[0];
                    }
                }

                if (ehDependente && perfilAtivo) {
                    setNomePerfil(perfilAtivo.nome.split(' ')[0]);
                } else {
                    setNomePerfil(primeiroNomeTitular);
                }

                // 2. Buscar dependentes completos (com dataNascimento, sexo e gestante)
                const mapaDependentes = new Map<
                    string,
                    {
                        id: string;
                        nome: string;
                        cor: string;
                        dataNascimento: string;
                        sexo: string;
                        gestante: boolean;
                    }
                >();

                const qDep = query(
                    collection(db, 'dependentes'),
                    where('responsavelUID', '==', userId),
                );
                const depSnap = await getDocs(qDep);

                depSnap.forEach(d => {
                    const dados = d.data();
                    mapaDependentes.set(d.id, {
                        id: d.id,
                        nome: dados.nome ? dados.nome.split(' ')[0] : 'Dependente',
                        cor: dados.cor || '#BD2200',
                        dataNascimento: formatarDataParaMotor(dados.dataNascimento || dados.nascimento),
                        sexo: dados.sexo || '',
                        gestante: Boolean(dados.gestante),
                    });
                });

                // Monta a legenda conforme o perfil ativo
                if (ehDependente && perfilAtivo) {
                    setLegenda([
                        { nome: `${perfilAtivo.nome.split(' ')[0]} (Tomadas)`, cor: corPerfilAtivo },
                        { nome: 'Previstas', cor: '#BD2200' },
                    ]);
                } else {
                    const itensLegenda: ItemLegenda[] = [
                        { nome: `${primeiroNomeTitular} (Tomadas)`, cor: '#1E5F46' },
                    ];
                    mapaDependentes.forEach(dep => {
                        itensLegenda.push({ nome: dep.nome, cor: dep.cor });
                    });
                    itensLegenda.push({ nome: 'Previstas', cor: '#BD2200' });
                    setLegenda(itensLegenda);
                }

                // 3. Buscar todas as vacinas registradas no Firestore
                const qVac = query(collection(db, 'usuarios', userId, 'vacinas'));
                const querySnapshot = await getDocs(qVac);

                const todasVacinas = querySnapshot.docs.map(docSnap => ({
                    id: docSnap.id,
                    ...docSnap.data(),
                })) as any[];

                const listaEventos: Evento[] = [];

                // 3a. Adicionar histórico de vacinas tomadas no calendário
                todasVacinas.forEach(dados => {
                    if (ehDependente && dados.pacienteId !== perfilAtivo?.id) {
                        return;
                    }

                    const dataReal = converterParaDate(dados.dataAplicacao || dados.data);
                    if (!dataReal) return;

                    const depInfo = dados.pacienteId ? mapaDependentes.get(dados.pacienteId) : null;
                    const nomePessoa = depInfo ? depInfo.nome : primeiroNomeTitular;
                    const corPessoa = depInfo ? depInfo.cor : '#1E5F46';

                    listaEventos.push({
                        id: dados.id,
                        pessoa: nomePessoa,
                        vacina: dados.nome || dados.vacina || 'Vacina',
                        detalhe: dados.dose ? `Dose aplicada: ${dados.dose}` : 'Vacina registrada',
                        data: dataReal,
                        cor: corPessoa,
                        tipo: 'historico',
                    });
                });

                // 4. Rodar o motorVacinas.ts (CNV 2026) para os perfis visíveis
                const perfisParaCalcular: Array<{
                    id: string;
                    ehTitular: boolean;
                    nome: string;
                    cor: string;
                    dataNascimento: string;
                    sexo: string;
                    gestante: boolean;
                }> = [];

                if (ehDependente && perfilAtivo) {
                    const dep = mapaDependentes.get(perfilAtivo.id);
                    if (dep) {
                        perfisParaCalcular.push({
                            id: dep.id,
                            ehTitular: false,
                            nome: dep.nome,
                            cor: dep.cor,
                            dataNascimento: dep.dataNascimento,
                            sexo: dep.sexo,
                            gestante: dep.gestante,
                        });
                    }
                } else {
                    perfisParaCalcular.push({
                        id: userId,
                        ehTitular: true,
                        nome: primeiroNomeTitular,
                        cor: '#1E5F46',
                        dataNascimento: formatarDataParaMotor(
                            dadosTitular?.dataNascimento || dadosTitular?.nascimento,
                        ),
                        sexo: dadosTitular?.sexo || '',
                        gestante: Boolean(dadosTitular?.gestante),
                    });

                    mapaDependentes.forEach(dep => {
                        perfisParaCalcular.push({
                            id: dep.id,
                            ehTitular: false,
                            nome: dep.nome,
                            cor: dep.cor,
                            dataNascimento: dep.dataNascimento,
                            sexo: dep.sexo,
                            gestante: dep.gestante,
                        });
                    });
                }

                const todasRecomendacoes: RecomendacaoExibicao[] = [];

                perfisParaCalcular.forEach(perfil => {
                    if (!perfil.dataNascimento) return;

                    const historicoDoPerfil: VacinaHistorico[] = todasVacinas
                        .filter(v =>
                            perfil.ehTitular
                                ? !v.pacienteId || v.pacienteId === userId
                                : v.pacienteId === perfil.id,
                        )
                        .map(v => ({
                            id: v.id,
                            nome: v.nome || v.vacina || '',
                            dataAplicacao: formatarDataParaMotor(v.dataAplicacao || v.data),
                            dose: v.dose || '',
                        }));

                    const calculo = calcularProximasVacinas(
                        {
                            dataNascimento: perfil.dataNascimento,
                            sexo: perfil.sexo,
                            gestante: perfil.gestante,
                        },
                        historicoDoPerfil,
                    );

                    const sugestoesPerfil = [...calculo.pendentes, ...calculo.futuras];

                    sugestoesPerfil.forEach((sug, idx) => {
                        const idUnico = `${perfil.id}-${sug.codigo}-${sug.doseRecomendada}-${idx}`;
                        const dataPrevistaObj = converterParaDate(sug.dataPrevista);

                        // Atrasadas ou pendentes sem data futura aparecem marcadas hoje para alerta imediato
                        const dataNoCalendario =
                            sug.status === 'proxima' && dataPrevistaObj
                                ? dataPrevistaObj
                                : hoje;

                        listaEventos.push({
                            id: `prev-${idUnico}`,
                            pessoa: perfil.nome,
                            vacina: `${sug.nome} (${sug.doseRecomendada})`,
                            detalhe:
                                sug.status === 'atrasada'
                                    ? 'Em atraso — atualizar no posto de saúde'
                                    : sug.status === 'pendente'
                                      ? `Disponível agora • ${sug.idadeRecomendadaTexto}`
                                      : `Prevista • ${sug.idadeRecomendadaTexto}`,
                            data: dataNoCalendario,
                            cor: '#BD2200',
                            tipo: 'prevista',
                        });

                        todasRecomendacoes.push({
                            ...sug,
                            idUnico,
                            pessoa: perfil.nome,
                            corPessoa: perfil.cor,
                            dataAlvo: dataPrevistaObj,
                        });
                    });
                });

                // Ordena: atrasadas/pendentes primeiro por prioridade, depois futuras por data
                todasRecomendacoes.sort((a, b) => {
                    const pesoStatus = { atrasada: 0, pendente: 1, proxima: 2 };
                    if (pesoStatus[a.status] !== pesoStatus[b.status]) {
                        return pesoStatus[a.status] - pesoStatus[b.status];
                    }
                    if (a.prioridade !== b.prioridade) {
                        return a.prioridade - b.prioridade;
                    }
                    return (a.dataAlvo?.getTime() || 0) - (b.dataAlvo?.getTime() || 0);
                });

                setEventos(listaEventos);
                setRecomendacoes(todasRecomendacoes);
            } catch (error) {
                console.error('Erro ao buscar vacinas: ', error);
            } finally {
                setCarregando(false);
            }
        }

        carregarDados();
    }, [perfilAtivo]);

    const ano = mesVisivel.getFullYear();
    const mes = mesVisivel.getMonth();
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const quantidadeDias = new Date(ano, mes + 1, 0).getDate();
    const quantidadeCelulas = Math.ceil((primeiroDiaSemana + quantidadeDias) / 7) * 7;
    const dias = Array.from({ length: quantidadeCelulas }, (_, indice) => new Date(ano, mes, indice - primeiroDiaSemana + 1));

    const eventosDoDia = diaSelecionado ? eventos.filter(evento => mesmoDia(evento.data, diaSelecionado)) : [];

    const principalSugestao = recomendacoes[0] || null;
    const diasRestantesPrincipal =
        principalSugestao?.dataAlvo ? diferencaEmDias(principalSugestao.dataAlvo, hoje) : null;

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

    function textoPrazoSugestao(item: RecomendacaoExibicao, diasRestantes: number | null) {
        if (item.status === 'atrasada') {
            return `Em atraso • ${item.idadeRecomendadaTexto}`;
        }
        if (item.status === 'pendente') {
            return `Disponível agora • ${item.idadeRecomendadaTexto}`;
        }
        if (item.dataAlvo && diasRestantes !== null) {
            const contagem =
                diasRestantes <= 0
                    ? 'Hoje'
                    : `Daqui a ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`;
            return `Prevista para ${formatarData(item.dataAlvo)} (${contagem})`;
        }
        return item.idadeRecomendadaTexto;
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

                    <Text style={styles.contextTitle}>
                        CALENDÁRIO DE{' '}
                        <Text style={{ color: corPerfilAtivo }}>
                            {nomePerfil.toUpperCase()}
                        </Text>
                        {!ehDependente && ' E SEUS DEPENDENTES'}
                    </Text>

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
                                {legenda.map(item => (
                                    <View key={item.nome} style={styles.legendItem}>
                                        <View style={[styles.indicator, { backgroundColor: item.cor }]} />
                                        <Text style={styles.secondaryText}>{item.nome}</Text>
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
                                                <Text style={styles.secondaryText}>
                                                    {evento.detalhe ? `${evento.detalhe} • ` : ''}
                                                    {formatarData(evento.data)}
                                                </Text>
                                            </View>
                                        ))
                                    )}
                                </View>
                            )}

                            <View style={styles.nextCard}>
                                <Text style={styles.sectionTitle}>SUGESTÃO DA INTELIGÊNCIA IMUNI</Text>
                                {principalSugestao ? (
                                    <>
                                        <Text style={[styles.person, { color: principalSugestao.corPessoa }]}>
                                            {principalSugestao.pessoa}
                                        </Text>
                                        <Text style={[styles.vaccineName, { color: '#BD2200' }]}>
                                            {principalSugestao.nome} ({principalSugestao.doseRecomendada})
                                        </Text>
                                        <Text style={styles.secondaryText}>
                                            {textoPrazoSugestao(principalSugestao, diasRestantesPrincipal)}
                                            {'\n'}
                                            {principalSugestao.motivo}
                                        </Text>
                                    </>
                                ) : (
                                    <Text style={styles.emptyText}>
                                        Você está com todas as vacinas em dia! Nenhuma dose pendente segundo o Calendário Nacional de Vacinação.
                                    </Text>
                                )}
                            </View>

                            {recomendacoes.length > 0 && (
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle}>PRÓXIMAS VACINAS RECOMENDADAS</Text>
                                    {recomendacoes.map(item => {
                                        const badgeStyle =
                                            item.status === 'atrasada'
                                                ? styles.badgeAtrasada
                                                : item.status === 'pendente'
                                                  ? styles.badgePendente
                                                  : styles.badgeProxima;
                                        const badgeTexto =
                                            item.status === 'atrasada'
                                                ? 'Atrasada'
                                                : item.status === 'pendente'
                                                  ? 'Disponível agora'
                                                  : 'Próxima';

                                        return (
                                            <View
                                                key={item.idUnico}
                                                style={[styles.eventCard, { borderLeftColor: item.corPessoa }]}
                                            >
                                                <View style={styles.recHeader}>
                                                    <Text style={[styles.person, { color: item.corPessoa }]}>
                                                        {item.pessoa}
                                                    </Text>
                                                    <View style={[styles.badge, badgeStyle]}>
                                                        <Text style={styles.badgeText}>{badgeTexto}</Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.vaccineName}>
                                                    {item.nome} — {item.doseRecomendada}
                                                </Text>
                                                <Text style={styles.secondaryText}>
                                                    {item.dataPrevista
                                                        ? `Previsão: ${item.dataPrevista} • `
                                                        : ''}
                                                    {item.idadeRecomendadaTexto}
                                                </Text>
                                                <Text style={styles.secondaryText}>{item.motivo}</Text>
                                            </View>
                                        );
                                    })}
                                </View>
                            )}
                        </>
                    )}
                </ScrollView>

                <SafeAreaView edges={['bottom']}>
                    <BottomBar
                        activeTab="calendario"
                        onNavigate={tab => {
                            if (tab === 'inicio') onInicio();
                            if (tab === 'historico') onAbrirHistorico?.();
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    background: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#FFFFFF', backgroundImage: ['radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)', 'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)'].join(', ') },
    content: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 24 },
    headerCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
    pageTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
    contextTitle: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, marginBottom: 14 },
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
    recHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    badgeAtrasada: { backgroundColor: '#FDE8E8' },
    badgePendente: { backgroundColor: '#FEF3C7' },
    badgeProxima: { backgroundColor: '#E0F2FE' },
    badgeText: { fontSize: 11, fontWeight: '700', color: colors.ink },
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