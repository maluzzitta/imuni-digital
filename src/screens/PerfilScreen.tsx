import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Menu } from 'lucide-react-native';

import { BottomBar } from '../components/BottomBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { colors } from '../theme/colors';

type Props = {
    onInicio: () => void;
    onAbrirDependentes: () => void;
    onAbrirCalendario: () => void;
    onAbrirHistorico: () => void;
};

// BANCO (Carol): preencher os dados do perfil usando o UID do usuário autenticado.
const usuarioExemplo = {
    nome: 'Nome usuário',
    email: 'nome.usuario@email.com',
    nascimento: '01/01/1990',
    sexo: 'Feminino',
    senha: '••••••••',
};

// A senha não deve ser carregada do Firestore; a alteração pertence ao Firebase Auth.
const informacoes = [
    { label: 'NOME', value: usuarioExemplo.nome },
    { label: 'EMAIL', value: usuarioExemplo.email },
    { label: 'DATA DE NASCIMENTO', value: usuarioExemplo.nascimento },
    { label: 'SEXO', value: usuarioExemplo.sexo },
    { label: 'SENHA', value: '••••••••' },
];

export default function PerfilScreen({ onInicio, onAbrirDependentes, onAbrirCalendario, onAbrirHistorico }: Props) {
    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
                <View pointerEvents="none" style={styles.background}/>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    <View style={styles.header}>
                        <View style={styles.headerCircle}>
                            <Menu size={20} color={colors.ink} />
                        </View>
                        <Text style={styles.headerTitle}>Seu Perfil</Text>
                        <View style={{ width: 44 }} />
                    </View>

                    <View style={styles.identity}>
                        <View style={styles.avatar}>
                            <Text style={styles.initials}>NU</Text>
                        </View>

                        <Text style={styles.userName}>
                            {usuarioExemplo.nome}
                        </Text>
                    </View>

                    <View style={styles.infoCard}>
                        {informacoes.map((item, index) => (
                            <View
                                key={item.label}
                                style={[
                                    styles.infoRow,
                                    index < informacoes.length - 1
                                        && styles.rowDivider,
                                ]}
                            >
                                <Text style={styles.infoLabel}>
                                    {item.label}
                                </Text>

                                <Text style={styles.infoValue}>
                                    {item.value}
                                </Text>
                            </View>
                        ))}
                    </View>

                    <PrimaryButton
                        label="Editar Perfil"
                        style={styles.editButton}
                    />
                </ScrollView>
                <SafeAreaView edges={['bottom']} style={styles.bottomArea}>
                    <BottomBar activeTab="perfil"
                        onNavigate={tab => {
                            if (tab === 'inicio') {
                                onInicio();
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

    headerTitle: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
    },

    identity: {
        alignItems: 'center',
        marginTop: 8,
        marginBottom: 28,
    },

    avatar: {
        width: 92,
        height: 92,
        borderRadius: 46,
        borderWidth: 2,
        borderColor: colors.primary,
        backgroundColor: colors.mint,
        alignItems: 'center',
        justifyContent: 'center',
    },

    initials: {
        color: colors.text,
        fontSize: 34,
        fontWeight: '700',
    },

    userName: {
        color: colors.ink,
        fontSize: 20,
        fontWeight: '700',
        marginTop: 14,
        textAlign: 'center',
    },

    infoCard: {
        backgroundColor: colors.back,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        overflow: 'hidden',
    },

    infoRow: {
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
    },

    rowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    infoLabel: {
        flexShrink: 1,
        maxWidth: '45%',
        color: colors.muted,
        fontSize: 12,
        fontWeight: '700',
    },

    infoValue: {
        flex: 1,
        color: colors.ink,
        fontSize: 15,
        fontWeight: '600',
        textAlign: 'right',
    },

    editButton: {
        marginTop: 24,
        backgroundColor: colors.primary,
    },

    bottomArea: {
        backgroundColor: 'transparent',
    },
});
