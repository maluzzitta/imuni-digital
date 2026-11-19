import { useState, useEffect, useRef } from 'react';
import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, Bell } from 'lucide-react-native';

import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';

import { colors } from '../theme/colors';
import { DependentCard } from '../components/DependentCard';
import { BottomBar } from '../components/BottomBar';
import { NextVaccineCard } from '../components/NextVaccineCard';
import { useCalculoVacinal } from '../hooks/useCalculoVacinal';
import { calcularProximasVacinas, type SugestaoVacina } from '../services/motorVacinas';

type Props = {
    onRegistrarVacinas: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirVacinas: () => void;
    onAbrirHistorico?: () => void;
    mostrarConviteRegistro?: boolean;
};

type DependenteDashboard = {
    id: string;
    nome: string;
    dataNascimento?: Date;
    sexo?: string;
    cor: string;
    proximaVacina: string;
    diasProxima: number;
};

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
    const a = data.getFullYear();
    return `${d}/${m}/${a}`;
}

function calcularDiasRestantes(dataAlvo: Date): number {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const alvo = new Date(dataAlvo);
    alvo.setHours(0, 0, 0, 0);
    const diffMs = alvo.getTime() - hoje.getTime();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function resumirSugestao(sugestao: SugestaoVacina | null): { vaccine: string; days: number } {
    if (!sugestao) {
        return { vaccine: 'Vacinas em dia', days: 0 };
    }

    const dataPrevista = converterParaDate(sugestao.dataPrevista);
    const days = dataPrevista ? calcularDiasRestantes(dataPrevista) : 0;

    return {
        vaccine: `${sugestao.nome} (${sugestao.doseRecomendada})`,
        days,
    };
}

export default function DashboardScreen({
    onRegistrarVacinas,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirVacinas,
    onAbrirHistorico,
    mostrarConviteRegistro = true,
}: Props) {
    const { perfilAtivo, selecionarPerfil, voltarParaUsuario } = usePerfilAtivo();

    // 👇 É AQUI QUE ENTRA O HOOK DO MOTOR DE VACINAS
    const {
        proximaVacina: proximaCalculada,
        carregando: carregandoCalculo,
        perfilIncompleto,
    } = useCalculoVacinal();

    const scrollRef = useRef<any>(null);

    const [nomeUsuario, setNomeUsuario] = useState('usuário');
    const [dependentes, setDependentes] = useState<DependenteDashboard[]>([]);
    const [carregando, setCarregando] = useState(true);

    const corPerfilAtivo =
        perfilAtivo?.tipo === 'dependente' && perfilAtivo.cor
            ? perfilAtivo.cor
            : colors.primary;

    // Resumo pronto para o NextVaccineCard
    const resumoProxima = perfilIncompleto
        ? { vaccine: 'Complete a data de nascimento', days: 0 }
        : resumirSugestao(proximaCalculada);

    useEffect(() => {
        async function carregarDashboard() {
            const user = auth.currentUser;
            if (!user) {
                setCarregando(false);
                return;
            }

            setCarregando(true);
            try {
                // 1. Nome do perfil (titular ou dependente ativo)
                if (perfilAtivo?.tipo === 'dependente') {
                    setNomeUsuario(perfilAtivo.nome.split(' ')[0]);
                } else {
                    const userSnap = await getDoc(doc(db, 'usuarios', user.uid));
                    if (userSnap.exists()) {
                        const dados = userSnap.data();
                        if (dados.nome) {
                            setNomeUsuario(dados.nome.split(' ')[0]);
                        }
                    }
                }

                // 2. Buscar vacinas do usuário para calcular o resumo dos dependentes
                const vacinasSnap = await getDocs(collection(db, 'usuarios', user.uid, 'vacinas'));
                const todasVacinas = vacinasSnap.docs.map(d => ({
                    id: d.id,
                    ...d.data(),
                })) as any[];

                // 3. Buscar dependentes reais na coleção raiz 'dependentes'
                const qDep = query(
                    collection(db, 'dependentes'),
                    where('responsavelUID', '==', user.uid),
                );
                const depSnap = await getDocs(qDep);

                const listaDep: DependenteDashboard[] = depSnap.docs.map(d => {
                    const dados = d.data();
                    const vacinasDep = todasVacinas
                        .filter(v => v.pacienteId === d.id)
                        .map(v => ({
                            id: v.id,
                            nome: v.nome || v.vacina || '',
                            dataAplicacao: formatarDataParaMotor(v.dataAplicacao || v.data),
                            dose: v.dose || '',
                        }));

                    const calculoDep = calcularProximasVacinas(
                        {
                            dataNascimento: formatarDataParaMotor(dados.dataNascimento),
                            sexo: dados.sexo || '',
                            gestante: Boolean(dados.gestante),
                        },
                        vacinasDep,
                    );
                    const proxDep = resumirSugestao(calculoDep.proximaVacina);

                    return {
                        id: d.id,
                        nome: dados.nome || 'Dependente',
                        dataNascimento: converterParaDate(dados.dataNascimento) || undefined,
                        sexo: dados.sexo || '',
                        cor: dados.cor || '#BD2200',
                        proximaVacina: proxDep.vaccine,
                        diasProxima: proxDep.days,
                    };
                });

                setDependentes(listaDep);
            } catch (error) {
                console.error('Erro ao carregar dados do Dashboard:', error);
            } finally {
                setCarregando(false);
            }
        }

        carregarDashboard();
    }, [perfilAtivo]);

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.dashboardBackground} />
                <ScrollView
                    ref={scrollRef}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        <View style={styles.headerCircle}>
                            <View style={styles.menuIcon}>
                                <View style={styles.menuLine} />
                                <View style={styles.menuLine} />
                                <View style={styles.menuLine} />
                            </View>
                        </View>

                        {perfilAtivo?.tipo === 'dependente' && (
                            <Pressable onPress={voltarParaUsuario} style={styles.voltarPerfilBtn}>
                                <Text style={styles.voltarPerfilText}>Voltar para meu perfil</Text>
                            </Pressable>
                        )}
                    </View>

                    <View style={styles.introduction}>
                        <View style={styles.introductionText}>
                            <Text style={styles.hello}>
                                Olá, <Text style={[styles.helloName, { color: corPerfilAtivo }]}>{nomeUsuario}</Text>
                            </Text>
                            <Text style={styles.introductionTitle}>
                                Bem-vindo à{'\n'}
                                <Text>ImuniDigital!</Text>
                            </Text>
                            <Text style={styles.slogan}>
                                Vacina em dia, saúde tranquila
                            </Text>
                        </View>

                        <Image
                            source={require('../../assets/images/imuni-4.png')}
                            style={styles.introductionLogo}
                            resizeMode="contain"
                            accessible
                            accessibilityLabel="Imuni Digital"
                        />
                    </View>

                    {mostrarConviteRegistro && (
                        <Pressable
                            onPress={onRegistrarVacinas}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                                styles.vaccineRegisterCard,
                                pressed && styles.pressed,
                            ]}
                        >
                            <View style={styles.registerTextContainer}>
                                <Text style={styles.vaccineRegisterTitle}>
                                    Adicione seus registros
                                </Text>

                                <Text style={styles.vaccineRegisterDescription}>
                                    Registre suas vacinas
                                </Text>
                            </View>

                            <View style={styles.registerArrow}>
                                <ArrowRight size={22} color="#8C3535" />
                            </View>
                        </Pressable>
                    )}

                    {/* SUAS VACINAS (conectado ao motorVacinas + Firestore em tempo real) */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>SUAS VACINAS</Text>
                        {carregando || carregandoCalculo ? (
                            <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
                        ) : (
                            <NextVaccineCard
                                name={nomeUsuario}
                                color={corPerfilAtivo}
                                vaccine={resumoProxima.vaccine}
                                days={resumoProxima.days}
                                onPress={onAbrirCalendario}
                            />
                        )}
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Alertas e lembretes"
                        accessibilityState={{ disabled: true }}
                        disabled
                        style={styles.alertCard}
                    >
                        <View style={styles.alertIcon}>
                            <Bell size={24} color={colors.text} />
                        </View>

                        <View style={styles.registerTextContainer}>
                            <Text style={styles.alertTitle}>
                                Alertas e lembretes
                            </Text>

                            <Text style={styles.registerDescription}>
                                Confira os avisos sobre suas vacinas.
                            </Text>
                        </View>

                        <ArrowRight size={22} color={colors.text} />
                    </Pressable>

                    {/* DEPENDENTES */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>DEPENDENTES</Text>

                        {carregando ? (
                            <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
                        ) : dependentes.length === 0 ? (
                            <Text style={styles.registerDescription}>
                                Nenhum dependente cadastrado ainda.
                            </Text>
                        ) : (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.dependentList}
                            >
                                {dependentes.map(dependente => (
                                    <Pressable
                                        key={dependente.id}
                                        accessibilityRole="button"
                                        onPress={() => {
                                            selecionarPerfil({
                                                tipo: 'dependente',
                                                id: dependente.id,
                                                nome: dependente.nome,
                                                dataNascimento: dependente.dataNascimento,
                                                sexo: dependente.sexo,
                                                cor: dependente.cor,
                                            });
                                            scrollRef.current?.scrollTo({ y: 0, animated: true });
                                        }}
                                        style={({ pressed }) => [pressed && styles.pressed]}
                                    >
                                        <DependentCard
                                            name={dependente.nome}
                                            vaccine={dependente.proximaVacina}
                                            days={dependente.diasProxima}
                                            color={dependente.cor}
                                        />
                                    </Pressable>
                                ))}
                            </ScrollView>
                        )}

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Adicionar dependentes"
                            onPress={onAbrirDependentes}
                            style={({ pressed }) => [
                                styles.registerCard,
                                pressed && styles.pressed,
                            ]}
                        >
                            <View style={styles.registerTextContainer}>
                                <Text style={styles.registerTitle}>
                                    Adicionar dependentes
                                </Text>

                                <Text style={styles.registerDescription}>
                                    Acompanhe também as vacinas de quem você cuida.
                                </Text>
                            </View>

                            <ArrowRight size={22} color={colors.text} />
                        </Pressable>
                    </View>
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                    <BottomBar
                        activeTab="inicio"
                        onNavigate={tab => {
                            if (tab === 'historico') onAbrirHistorico?.();
                            if (tab === 'dependentes') onAbrirDependentes();
                            if (tab === 'calendario') onAbrirCalendario();
                            if (tab === 'vacinas') onAbrirVacinas();
                        }}
                    />
                </SafeAreaView>
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    introduction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingTop: 0,
        paddingBottom: 20,
    },

    introductionText: {
        flex: 1,
    },

    hello: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 8,
    },

    helloName: {
        fontWeight: '700',
    },

    introductionTitle: {
        color: colors.ink,
        fontSize: 26,
        lineHeight: 32,
        fontWeight: '700',
    },

    brandName: {
        color: colors.text,
    },

    slogan: {
        color: colors.ink,
        fontSize: 16,
        lineHeight: 24,
        marginTop: 12,
    },

    introductionLogo: {
        width: '32%',
        aspectRatio: 1,
    },

    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    dashboardBackground: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: '#FFFFFF',
        backgroundImage: [
            'radial-gradient(ellipse at 0% 0%, #dff3d7 15%, #99d5be00 75%)',
            'radial-gradient(ellipse at 100% 100%, #dff3d7 15%, #99d5be00 75%)',
        ].join(', '),
    },

    content: {
        flexGrow: 1,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 24,
        paddingBottom: 24,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16,
        paddingBottom: 24,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },

    voltarPerfilBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.inactive,
    },

    voltarPerfilText: {
        color: colors.ink,
        fontSize: 12,
        fontWeight: '600',
    },

    brandSymbol: {
        width: 44,
        height: 44,
    },

    menuIcon: {
        gap: 4,
    },

    menuLine: {
        width: 16,
        height: 2,
        borderRadius: 1,
        backgroundColor: colors.ink,
    },

    profileIcon: {
        alignItems: 'center',
        gap: 3,
    },

    profileHead: {
        width: 8,
        height: 8,
        borderWidth: 2,
        borderColor: colors.ink,
        borderRadius: 4,
    },

    profileShoulders: {
        width: 14,
        height: 8,
        borderWidth: 2,
        borderBottomWidth: 0,
        borderColor: colors.ink,
        borderTopLeftRadius: 7,
        borderTopRightRadius: 7,
    },

    welcomeCard: {
        backgroundColor: colors.text,
        borderRadius: 16,
        padding: 18,
    },

    greeting: {
        color: colors.inactive,
        fontSize: 13,
        marginBottom: 4,
    },

    welcomeTitle: {
        color: colors.black,
        fontSize: 17,
        fontWeight: '700',
    },

    registerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 16,
        padding: 16,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.inactive,
        backgroundColor: colors.back,
    },

    registerTextContainer: {
        flex: 1,
    },

    registerTitle: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 4,
    },

    registerDescription: {
        color: colors.muted,
        fontSize: 12,
        lineHeight: 18,
    },

    section: {
        marginTop: 24,
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.6,
        marginBottom: 12,
    },

    dependentList: {
        gap: 12,
    },

    pressed: {
        opacity: 0.8,
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },

    alertCard: {
        minHeight: 80,
        marginTop: 16,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#FFFFFF80',
        borderWidth: 1,
        borderColor: colors.inactive,
        borderRadius: 18,
    },

    alertIcon: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: colors.inactive,
        alignItems: 'center',
        justifyContent: 'center',
    },

    alertTitle: {
        color: colors.ink,
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 4,
    },

    vaccineRegisterCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 100,
        marginTop: 16,
        padding: 18,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#E9B9B4',
        backgroundColor: '#FBE8E5',
    },

    vaccineRegisterTitle: {
        color: '#8C3535',
        fontSize: 17,
        fontWeight: '700',
        marginBottom: 6,
    },

    vaccineRegisterDescription: {
        color: '#785653',
        fontSize: 13,
        lineHeight: 19,
    },

    registerArrow: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: '#FFFFFFA6',
        alignItems: 'center',
        justifyContent: 'center',
    },
});