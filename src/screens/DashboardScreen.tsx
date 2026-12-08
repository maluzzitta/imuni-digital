import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ArrowRight, Bell, Menu, UserRound } from 'lucide-react-native';

import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db } from '../services/firebaseConfig';
import { usePerfilAtivo } from '../contexts/PerfilAtivoContext';
import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

import { DependentCard } from '../components/DependentCard';
import { BottomBar } from '../components/BottomBar';
import { NextVaccineCard, type NextVaccineStatus } from '../components/NextVaccineCard';
import { useCalculoVacinal } from '../hooks/useCalculoVacinal';
import { calcularProximasVacinas, type SugestaoVacina } from '../services/motorVacinas';

type Props = {
    onRegistrarVacinas: () => void;
    onAbrirPerfil: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirLembretes?: () => void;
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
    statusProxima: NextVaccineStatus;
};

type ResumoProximaCard = {
    vaccine: string;
    days: number;
    status: NextVaccineStatus;
    subtitle?: string;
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

function resumirSugestao(
    sugestao: SugestaoVacina | null,
    perfilIncompleto = false,
): ResumoProximaCard {
    if (perfilIncompleto) {
        return {
            vaccine: 'Complete a data de nascimento',
            days: 0,
            status: 'incompleto',
            subtitle: 'Atualize o perfil para calcular as próximas vacinas.',
        };
    }

    if (!sugestao) {
        return {
            vaccine: 'Nenhuma vacina pendente',
            days: 0,
            status: 'em-dia',
            subtitle: 'Carteirinha em dia segundo o Calendário Nacional.',
        };
    }

    const dataPrevista = converterParaDate(sugestao.dataPrevista);
    const days = dataPrevista ? calcularDiasRestantes(dataPrevista) : 0;

    let subtitle: string | undefined;
    if (sugestao.status === 'proxima' && sugestao.dataPrevista) {
        subtitle = `Prevista para ${sugestao.dataPrevista}`;
    } else if (sugestao.status === 'atrasada') {
        subtitle = 'Atualizar o quanto antes na UBS';
    } else {
        subtitle = sugestao.idadeRecomendadaTexto;
    }

    return {
        vaccine: `${sugestao.nome} (${sugestao.doseRecomendada})`,
        days,
        status: sugestao.status,
        subtitle,
    };
}

export default function DashboardScreen({
    onRegistrarVacinas,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirLembretes,
    onAbrirVacinas,
    onAbrirHistorico,
    mostrarConviteRegistro = true,
}: Props) {
    const { perfilAtivo, selecionarPerfil, voltarParaUsuario } = usePerfilAtivo();
    const { palette, fs, reduzirAnimacoes, abrirAcessibilidade } = useAcessibilidade();

    const {
        proximaVacina: proximaCalculada,
        carregando: carregandoCalculo,
        perfilIncompleto,
    } = useCalculoVacinal();

    const scrollRef = useRef<any>(null);

    const [userId, setUserId] = useState<string | null>(auth.currentUser?.uid || null);
    const [nomeTitular, setNomeTitular] = useState('usuário');
    const [todasVacinas, setTodasVacinas] = useState<any[]>([]);
    const [dependentesDocs, setDependentesDocs] = useState<any[]>([]);
    const [carregandoVacinas, setCarregandoVacinas] = useState(true);
    const [carregandoDependentes, setCarregandoDependentes] = useState(true);

    const nomePerfilAtivo =
        perfilAtivo?.tipo === 'dependente'
            ? perfilAtivo.nome.split(' ')[0]
            : nomeTitular;

    const corPerfilAtivo =
        perfilAtivo?.tipo === 'dependente' && perfilAtivo.cor
            ? perfilAtivo.cor
            : palette.primarySolid;

    const resumoProxima = resumirSugestao(proximaCalculada, perfilIncompleto);

    // 1. Mantém o UID sincronizado mesmo após recarregar a página na Web
    useEffect(() => {
        const unsubAuth = onAuthStateChanged(auth, user => {
            setUserId(user?.uid || null);
        });
        return () => unsubAuth();
    }, []);

    // 2. Escuta o perfil titular em tempo real (funciona com cache offline)
    useEffect(() => {
        if (!userId) {
            setNomeTitular('usuário');
            return;
        }

        const unsubUsuario = onSnapshot(
            doc(db, 'usuarios', userId),
            snap => {
                if (snap.exists()) {
                    const dados = snap.data();
                    if (dados.nome) {
                        setNomeTitular(String(dados.nome).trim().split(' ')[0]);
                    }
                }
            },
            erro => {
                console.error('Erro ao escutar perfil no Dashboard:', erro);
            },
        );

        return () => unsubUsuario();
    }, [userId]);

    // 3. Escuta as vacinas da conta em tempo real (funciona com cache offline)
    useEffect(() => {
        if (!userId) {
            setTodasVacinas([]);
            setCarregandoVacinas(false);
            return;
        }

        setCarregandoVacinas(true);
        const unsubVacinas = onSnapshot(
            collection(db, 'usuarios', userId, 'vacinas'),
            snap => {
                setTodasVacinas(
                    snap.docs.map(d => ({
                        id: d.id,
                        ...d.data(),
                    })),
                );
                setCarregandoVacinas(false);
            },
            erro => {
                console.error('Erro ao escutar vacinas no Dashboard:', erro);
                setTodasVacinas([]);
                setCarregandoVacinas(false);
            },
        );

        return () => unsubVacinas();
    }, [userId]);

    // 4. Escuta os dependentes em tempo real (funciona com cache offline)
    useEffect(() => {
        if (!userId) {
            setDependentesDocs([]);
            setCarregandoDependentes(false);
            return;
        }

        setCarregandoDependentes(true);
        const qDep = query(
            collection(db, 'dependentes'),
            where('responsavelUID', '==', userId),
        );

        const unsubDep = onSnapshot(
            qDep,
            snap => {
                setDependentesDocs(
                    snap.docs.map(d => ({
                        id: d.id,
                        ...d.data(),
                    })),
                );
                setCarregandoDependentes(false);
            },
            erro => {
                console.error('Erro ao escutar dependentes no Dashboard:', erro);
                setDependentesDocs([]);
                setCarregandoDependentes(false);
            },
        );

        return () => unsubDep();
    }, [userId]);

    const dependentes = useMemo<DependenteDashboard[]>(() => {
        return dependentesDocs.map(dados => {
            const dataNascStr = formatarDataParaMotor(
                dados.dataNascimento || dados.nascimento,
            );
            const vacinasDep = todasVacinas
                .filter(v => v.pacienteId === dados.id)
                .map(v => ({
                    id: v.id,
                    nome: v.nome || v.vacina || '',
                    dataAplicacao: formatarDataParaMotor(v.dataAplicacao || v.data),
                    dose: v.dose || '',
                    vacinaOficialSus:
                        typeof v.vacinaOficialSus === 'boolean'
                            ? v.vacinaOficialSus
                            : null,
                    codigoSus: v.codigoSus || null,
                }));

            const calculoDep = calcularProximasVacinas(
                {
                    dataNascimento: dataNascStr,
                    sexo: dados.sexo || '',
                    gestante: Boolean(dados.gestante),
                },
                vacinasDep,
            );
            const proxDep = resumirSugestao(calculoDep.proximaVacina, !dataNascStr);

            return {
                id: dados.id,
                nome: dados.nome || 'Dependente',
                dataNascimento: converterParaDate(dados.dataNascimento) || undefined,
                sexo: dados.sexo || '',
                cor: dados.cor || '#BD2200',
                proximaVacina: proxDep.vaccine,
                diasProxima: proxDep.days,
                statusProxima: proxDep.status,
            };
        });
    }, [dependentesDocs, todasVacinas]);

    const carregando = carregandoVacinas || carregandoDependentes;

    return (
        <SafeAreaProvider>
            <SafeAreaView
                style={[styles.container, { backgroundColor: palette.pageBg }]}
                edges={['top', 'left', 'right']}
            >
                <View
                    pointerEvents="none"
                    style={[
                        styles.dashboardBackground,
                        {
                            backgroundColor: palette.pageBg,
                            backgroundImage: palette.pageGradient,
                        },
                    ]}
                />
                <ScrollView
                    ref={scrollRef}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        {/* Menu hambúrguer -> Configurações de acessibilidade */}
                        <Pressable
                            onPress={abrirAcessibilidade}
                            accessibilityRole="button"
                            accessibilityLabel="Abrir configurações de acessibilidade"
                            style={({ pressed }) => [
                                styles.headerCircle,
                                {
                                    backgroundColor: palette.white,
                                    borderColor: palette.border,
                                    borderWidth: palette.isHighContrast ? 2 : 0,
                                },
                                pressed && styles.pressed,
                            ]}
                        >
                            <Menu size={20} color={palette.ink} />
                        </Pressable>

                        <View style={styles.headerRight}>
                            {perfilAtivo?.tipo === 'dependente' && (
                                <Pressable
                                    onPress={voltarParaUsuario}
                                    accessibilityRole="button"
                                    style={[
                                        styles.voltarPerfilBtn,
                                        {
                                            backgroundColor: palette.back,
                                            borderColor: palette.isHighContrast
                                                ? palette.border
                                                : palette.inactive,
                                            borderWidth: palette.borderWidth,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.voltarPerfilText,
                                            { color: palette.ink, fontSize: fs(12) },
                                        ]}
                                    >
                                        Meu perfil
                                    </Text>
                                </Pressable>
                            )}

                            {/* Botão de perfil -> Gerenciamento da conta */}
                            <Pressable
                                onPress={onAbrirPerfil}
                                accessibilityRole="button"
                                accessibilityLabel="Abrir opções da conta"
                                style={({ pressed }) => [
                                    styles.headerCircle,
                                    {
                                        backgroundColor: palette.white,
                                        borderColor: palette.border,
                                        borderWidth: palette.isHighContrast ? 2 : 0,
                                    },
                                    pressed && styles.pressed,
                                ]}
                            >
                                <UserRound size={20} color={palette.ink} />
                            </Pressable>
                        </View>
                    </View>

                    <View style={styles.introduction}>
                        <View style={styles.introductionText}>
                            <Text style={[styles.hello, { color: palette.ink, fontSize: fs(18) }]}>
                                Olá,{' '}
                                <Text style={[styles.helloName, { color: corPerfilAtivo }]}>
                                    {nomePerfilAtivo}
                                </Text>
                            </Text>
                            <Text
                                style={[
                                    styles.introductionTitle,
                                    {
                                        color: palette.ink,
                                        fontSize: fs(26),
                                        lineHeight: fs(32),
                                    },
                                ]}
                            >
                                Bem-vindo à{'\n'}
                                <Text>ImuniDigital!</Text>
                            </Text>
                            <Text
                                style={[
                                    styles.slogan,
                                    {
                                        color: palette.ink,
                                        fontSize: fs(16),
                                        lineHeight: fs(24),
                                    },
                                ]}
                            >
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
                                {
                                    borderColor: palette.dangerBorder,
                                    borderWidth: palette.borderWidth,
                                    backgroundColor: palette.dangerBg,
                                },
                                pressed && styles.pressed,
                            ]}
                        >
                            <View style={styles.registerTextContainer}>
                                <Text
                                    style={[
                                        styles.vaccineRegisterTitle,
                                        { color: palette.danger, fontSize: fs(17) },
                                    ]}
                                >
                                    Adicione seus registros
                                </Text>

                                <Text
                                    style={[
                                        styles.vaccineRegisterDescription,
                                        {
                                            color: palette.dangerSubtext,
                                            fontSize: fs(13),
                                            lineHeight: fs(19),
                                        },
                                    ]}
                                >
                                    Registre suas vacinas
                                </Text>
                            </View>

                            <View
                                style={[
                                    styles.registerArrow,
                                    {
                                        backgroundColor: palette.isDark
                                            ? '#00000044'
                                            : '#FFFFFFA6',
                                    },
                                ]}
                            >
                                <ArrowRight size={22} color={palette.danger} />
                            </View>
                        </Pressable>
                    )}

                    {/* SUAS VACINAS (considerando exclusivamente o perfil ativo) */}
                    <View style={styles.section}>
                        <Text
                            style={[
                                styles.sectionTitle,
                                { color: palette.muted, fontSize: fs(12) },
                            ]}
                        >
                            SUAS VACINAS
                        </Text>
                        {carregandoCalculo ? (
                            <ActivityIndicator
                                color={palette.primarySolid}
                                style={{ marginVertical: 16 }}
                            />
                        ) : (
                            <NextVaccineCard
                                name={nomePerfilAtivo}
                                color={corPerfilAtivo}
                                vaccine={resumoProxima.vaccine}
                                days={resumoProxima.days}
                                status={resumoProxima.status}
                                subtitle={resumoProxima.subtitle}
                                onPress={perfilIncompleto ? onAbrirPerfil : onAbrirCalendario}
                            />
                        )}
                    </View>

                    {/* ALERTAS E LEMBRETES -> abre diretamente a seção de lembretes do Calendário */}
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Alertas e lembretes"
                        onPress={onAbrirLembretes ?? onAbrirCalendario}
                        style={({ pressed }) => [
                            styles.alertCard,
                            {
                                backgroundColor: palette.isDark
                                    ? palette.cardBg
                                    : '#FFFFFFCC',
                                borderColor: palette.isHighContrast
                                    ? palette.border
                                    : palette.inactive,
                                borderWidth: palette.borderWidth,
                            },
                            pressed && styles.pressed,
                        ]}
                    >
                        <View
                            style={[
                                styles.alertIcon,
                                { backgroundColor: palette.mint },
                            ]}
                        >
                            <Bell size={24} color={palette.text} />
                        </View>

                        <View style={styles.registerTextContainer}>
                            <Text
                                style={[
                                    styles.alertTitle,
                                    { color: palette.ink, fontSize: fs(15) },
                                ]}
                            >
                                Alertas e lembretes
                            </Text>

                            <Text
                                style={[
                                    styles.registerDescription,
                                    {
                                        color: palette.muted,
                                        fontSize: fs(12),
                                        lineHeight: fs(18),
                                    },
                                ]}
                            >
                                Confira os avisos sobre suas vacinas.
                            </Text>
                        </View>

                        <ArrowRight size={22} color={palette.text} />
                    </Pressable>

                    {/* DEPENDENTES */}
                    <View style={styles.section}>
                        <Text
                            style={[
                                styles.sectionTitle,
                                { color: palette.muted, fontSize: fs(12) },
                            ]}
                        >
                            DEPENDENTES
                        </Text>

                        {carregando ? (
                            <ActivityIndicator
                                color={palette.primarySolid}
                                style={{ marginVertical: 16 }}
                            />
                        ) : dependentes.length === 0 ? (
                            <Text
                                style={[
                                    styles.registerDescription,
                                    { color: palette.muted, fontSize: fs(13) },
                                ]}
                            >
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
                                            scrollRef.current?.scrollTo({
                                                y: 0,
                                                animated: !reduzirAnimacoes,
                                            });
                                        }}
                                        style={({ pressed }) => [pressed && styles.pressed]}
                                    >
                                        <DependentCard
                                            name={dependente.nome}
                                            vaccine={dependente.proximaVacina}
                                            days={dependente.diasProxima}
                                            status={dependente.statusProxima}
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
                                {
                                    borderColor: palette.isHighContrast
                                        ? palette.border
                                        : palette.inactive,
                                    borderWidth: palette.borderWidth,
                                    backgroundColor: palette.back,
                                },
                                pressed && styles.pressed,
                            ]}
                        >
                            <View style={styles.registerTextContainer}>
                                <Text
                                    style={[
                                        styles.registerTitle,
                                        { color: palette.text, fontSize: fs(14) },
                                    ]}
                                >
                                    Adicionar dependentes
                                </Text>

                                <Text
                                    style={[
                                        styles.registerDescription,
                                        {
                                            color: palette.muted,
                                            fontSize: fs(12),
                                            lineHeight: fs(18),
                                        },
                                    ]}
                                >
                                    Acompanhe também as vacinas de quem você cuida.
                                </Text>
                            </View>

                            <ArrowRight size={22} color={palette.text} />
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
        fontWeight: '600',
        marginBottom: 8,
    },
    helloName: {
        fontWeight: '700',
    },
    introductionTitle: {
        fontWeight: '700',
    },
    slogan: {
        marginTop: 12,
    },
    introductionLogo: {
        width: '32%',
        aspectRatio: 1,
    },
    container: {
        flex: 1,
    },
    dashboardBackground: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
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
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    voltarPerfilBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
    },
    voltarPerfilText: {
        fontWeight: '600',
    },
    registerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 16,
        padding: 16,
        borderRadius: 18,
    },
    registerTextContainer: {
        flex: 1,
    },
    registerTitle: {
        fontWeight: '700',
        marginBottom: 4,
    },
    registerDescription: {},
    section: {
        marginTop: 24,
    },
    sectionTitle: {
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
        borderRadius: 18,
    },
    alertIcon: {
        width: 36,
        height: 36,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    alertTitle: {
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
    },
    vaccineRegisterTitle: {
        fontWeight: '700',
        marginBottom: 6,
    },
    vaccineRegisterDescription: {},
    registerArrow: {
        width: 42,
        height: 42,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
});