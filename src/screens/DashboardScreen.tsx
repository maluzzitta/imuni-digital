import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

import { ArrowRight, Bell } from 'lucide-react-native';

import { DependentCard} from '../components/DependentCard';
import { BottomBar } from '../components/BottomBar';
import { NextVaccineCard } from '../components/NextVaccineCard';

type Props = {
  onRegistrarVacinas: () => void;
  mostrarConviteRegistro?: boolean;
};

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
  mostrarConviteRegistro = true,
}: Props) {
    return (
        <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.headerCircle}>
                        <View style={styles.menuIcon}>
                            <View style={styles.menuLine} />
                            <View style={styles.menuLine} />
                            <View style={styles.menuLine} />
                        </View>
                    </View>
                    <View style={styles.headerCircle}>
                        <View style={styles.profileIcon}>
                            <View style={styles.profileHead} />
                            <View style={styles.profileShoulders} />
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
                <Pressable
                    onPress={onRegistrarVacinas}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                        styles.registerCard,
                        pressed && styles.pressed,
                    ]}>
                    <View style={styles.registerTextContainer}>
                        <Text style={styles.registerTitle}> Adicione seus registros </Text>
                        <Text style={styles.registerDescription}> Registre suas vacinas </Text>
                    </View>

                    <ArrowRight size={22} color={colors.text} />
                </Pressable>
            )}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>SUAS VACINAS</Text>
                    <NextVaccineCard
                        vaccine="Hepatite B"
                        days={15}
                    />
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

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>DEPENDENTES</Text>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dependentList}>
                        {dependentesExemplo.map(dependente => (
                            <DependentCard
                                key={dependente.id}
                                name={dependente.name}
                                vaccine={dependente.vaccine}
                                days={dependente.days}
                                color={dependente.color}
                            />
                        ))}
                    </ScrollView>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Adicionar dependentes"
                        disabled
                        accessibilityState={{ disabled: true }}
                        style={styles.registerCard}>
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
                <BottomBar activeTab="inicio" />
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
        width: '28%',
        aspectRatio: 1,
    },

    container: {
        flex: 1,
        backgroundColor: '#DCEFE5',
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
        backgroundColor: colors.white,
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
        backgroundColor: colors.white,
    },

    alertCard: {
        minHeight: 112,
        marginTop: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 26,
    },

    alertIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
    },

    alertTitle: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 6,
    },
})