import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

import { ArrowRight, Bell } from 'lucide-react-native';

import { DependenteCard} from '../components/DependenteCard';
import { BottomBar } from '../components/BottomBar';
import { ProximaVacinaCard } from '../components/ProximaVacinaCard';
import type { DependenteSelecionado } from './PerfilDependenteScreen';

type Props = {
  onRegistrarVacinas: () => void;
  onAbrirPerfil: () => void;
  onAbrirDependentes: () => void;
  onAbrirCalendario: () => void;
  onAbrirHistorico: () => void;
  onAdicionarDependente: () => void;
  mostrarConviteRegistro?: boolean;
  onAbrirDependente: (dependente: DependenteSelecionado) => void;
  onAbrirAlertas: () => void;
};

// BANCO (Carol): trocar estes exemplos pela lista de dependentes do usuário autenticado.
const dependentesExemplo = [
  {
    id: 'ana',
    name: 'Ana',
    vaccine: 'HPV',
    days: 8,
    color: '#BD2200',
  },
  {
    id: 'jose',
    name: 'José',
    vaccine: 'dT',
    days: 20,
    color: '#FFDD1C',
  },
];

export default function DashboardScreen({
    onRegistrarVacinas,
    onAbrirPerfil,
    onAbrirDependentes,
    onAbrirCalendario,
    onAbrirHistorico,
    onAdicionarDependente,
    mostrarConviteRegistro = true,
    onAbrirDependente,
    onAbrirAlertas
}: Props) {
    return (
        <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View pointerEvents="none" style={styles.dashboardBackground}/>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.headerCircle}>
                        <View style={styles.menuIcon}>
                            <View style={styles.menuLine} />
                            <View style={styles.menuLine} />
                            <View style={styles.menuLine} />
                        </View>
                    </View>
                </View>
                <View style={styles.introduction}>
                    <View style={styles.introductionText}>
                        <Text style={styles.hello}>Olá, usuário.</Text>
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
                <Pressable onPress={onRegistrarVacinas} accessibilityRole="button"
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

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>SUAS VACINAS</Text>
                    <ProximaVacinaCard
                        vaccine="Hepatite B"
                        days={15}
                        onPress={onAbrirCalendario}
                    />
                </View>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Alertas e lembretes"
                    onPress={onAbrirAlertas}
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

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>DEPENDENTES</Text>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dependentList}>
                        {dependentesExemplo.map(dependente => (
                            <DependenteCard
                                key={dependente.id}
                                name={dependente.name}
                                vaccine={dependente.vaccine}
                                days={dependente.days}
                                color={dependente.color}
                                onPress={() => {
                                    // Converte os nomes usados no card para os dados do perfil.
                                    onAbrirDependente({
                                        id: dependente.id,
                                        nome: dependente.name,
                                        cor: dependente.color,
                                    });
                                }}
                            />
                        ))}
                    </ScrollView>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Adicionar dependentes"
                        onPress={onAdicionarDependente}
                        style={({ pressed }) => [
                            styles.registerCard,
                            pressed && styles.pressed,
                        ]}>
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
            </ScrollView >
            <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                <BottomBar 
                    activeTab="inicio"
                    onNavigate={tab => {
                        if (tab === 'perfil') {
                            onAbrirPerfil();
                        }

                        if (tab === 'dependentes') {
                            onAbrirDependentes();
                        }

                        if (tab === 'calendario') {
                            onAbrirCalendario();
                        }

                        if (tab === 'historico') {
                            onAbrirHistorico();
                        }
                    }} 
                />
            </SafeAreaView>
        </SafeAreaView >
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
        color: colors.muted,
        fontSize: 15,
        marginBottom: 8,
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

    content:{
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
})
