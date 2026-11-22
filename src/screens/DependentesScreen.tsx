import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, Menu } from 'lucide-react-native';

import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';
import type { DependenteSelecionado } from './PerfilDependenteScreen';

type Props = {
    onInicio: () => void;
    onAbrirPerfil: () => void;
    onAbrirCalendario: () => void;
    onAbrirHistorico: () => void;
    onAdicionarDependente: () => void;
    onAbrirDependente: (dependente: DependenteSelecionado) => void;
};

// BANCO (Carol): carregar os dependentes salvos para o usuário autenticado.
const dependentesExemplo = [
    {
        id: 'ana',
        nome: 'Ana',
        iniciais: 'A',
        parentesco: 'Filha',
        idade: 5,
        cor: '#BD2200',
    },
    {
        id: 'jose',
        nome: 'José',
        iniciais: 'J',
        parentesco: 'Filho',
        idade: 1,
        cor: '#FFDD1C',
    },
];

export default function DependentesScreen({
    onInicio,
    onAbrirPerfil,
    onAbrirCalendario,
    onAbrirHistorico,
    onAdicionarDependente,
    onAbrirDependente,
}: Props) {
    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background} />
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <View style={styles.header}>
                        <View style={styles.headerCircle}>
                            <Menu size={20} color={colors.ink} />
                        </View>
                        <Text style={styles.title}>Dependentes</Text>
                        <View style={{ width: 44 }} />
                    </View>

                    <Text style={styles.sectionTitle}>
                        SEUS DEPENDENTES
                    </Text>

                    {/* A tela renderiza a lista de dependentes recebida do banco. */}
                    <View style={styles.list}>
                        {dependentesExemplo.map(dependente => (
                            <Pressable key={dependente.id} accessibilityRole="button"
                                onPress={() => onAbrirDependente(dependente)}
                                accessibilityLabel={
                                    `${dependente.nome}, ${dependente.parentesco}, ` +
                                    `${dependente.idade} ${
                                        dependente.idade === 1 ? 'ano' : 'anos'
                                    }`
                                }
                                style={[
                                    styles.card,
                                    { borderColor: dependente.cor },
                                ]} >
                                <View
                                    style={[
                                        styles.avatar,
                                        { backgroundColor: `${dependente.cor}18` },
                                    ]}>
                                    <Text style={styles.initials}>
                                        {dependente.iniciais}
                                    </Text>
                                </View>

                                <View style={styles.information}>
                                    <Text style={styles.name}>
                                        {dependente.nome}
                                    </Text>

                                    <Text style={styles.description}>
                                        {dependente.parentesco} • {dependente.idade}{' '}
                                        {dependente.idade === 1 ? 'ano' : 'anos'}
                                    </Text>
                                </View> 
                                <View
                                    style={[
                                        styles.colorMark,
                                        { backgroundColor: dependente.cor },
                                    ]}/>

                                <ChevronRight size={20} color={colors.muted} />
                            </Pressable>
                        ))}
                    </View>

                    <PrimaryButton label="Adicionar Dependente" onPress={onAdicionarDependente} style={styles.addButton} />
                </ScrollView>

                <SafeAreaView edges={['bottom']} style={styles.bottomArea} >
                    <BottomBar
                        activeTab="dependentes"
                        onNavigate={tab => {
                            if (tab === 'inicio') {
                                onInicio();
                            }

                            if (tab === 'perfil') {
                                onAbrirPerfil();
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
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    background: {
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
        gap: 12,
        paddingTop: 16,
        paddingBottom: 32,
    },

    headerCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        flex: 1,
        textAlign: 'center',
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    sectionTitle: {
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
        marginBottom: 16,
    },

    list: {
        gap: 16,
    },

    // Mantém o formato arredondado dos cards do dashboard.
    card: {
        minHeight: 88,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 14,
        borderWidth: 1.5,
        borderRadius: 22,
        backgroundColor: colors.back,
    },

    avatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },

    initials: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
    },

    information: {
        flex: 1,
    },

    name: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 5,
    },

    description: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 19,
    },

    colorMark: {
        width: 30,
        height: 10,
        borderRadius: 5,
    },

    addButton: {
        alignSelf: 'flex-start',
        width: 'auto',
        maxWidth: '100%',
        marginTop: 24,
        backgroundColor: colors.primary,
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },
});
