import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

type Props = {
    name: string;
    vaccine: string;
    days: number;
    color: string;
    onPress: () => void;
};

export function DependenteCard({ name, vaccine, days, color, onPress }: Props) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`Abrir perfil de ${name}`}
            style={({ pressed }) => [
                styles.card,
                pressed && { opacity: 0.85 },
            ]}
        >
        <View style={styles.card}>
            <View style={styles.content}>
                <Text style={styles.name}>{name}</Text>

                <Text style={styles.caption}>Próxima vacina</Text>
                <Text style={styles.vaccine}>{vaccine}</Text>

                <View style={styles.countdown}>
                    <Text style={styles.number}>{days}</Text>
                    <Text style={styles.days}>dias</Text>
                </View>
            </View>
            <View style={[styles.colorStrip, { backgroundColor: color }]} />
        </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        width: 230,
        minHeight: 180,
        flexDirection: 'row',
        backgroundColor: colors.back,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },

    content: {
        flex: 1,
        padding: 18,
    },

    caption: {
        color: colors.muted,
        fontSize: 15,
        marginBottom: 6,
    },

    vaccine: {
        color: colors.ink,
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 0,
    },

    name: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 12,
    },

    countdown: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 6,
        marginTop: 16,
    },

    number: {
        color: colors.ink,
        fontSize: 28,
        fontWeight: '700',
    },

    days: {
        color: colors.muted,
        fontSize: 13,
    },

    colorStrip: {
        width: 42,
        backgroundImage: [
            'linear-gradient(to bottom, #00000020 0%, #00000008 55%, #FFFFFF18 100%)',
            'linear-gradient(to right, #00000028 0%, #00000000 40%, #FFFFFF30 100%)',
        ].join(', '),
    },
});