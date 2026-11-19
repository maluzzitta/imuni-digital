import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowRight } from "lucide-react-native";

import { colors } from "../theme/colors";

type Props = {
    name?: string;
    color?: string;
    vaccine: string;
    days: number;
    onPress?: () => void;
};

export function NextVaccineCard({
    name = 'Você',
    color = colors.primary,
    vaccine,
    days,
    onPress,
}: Props) {
    return (
        <Pressable 
            onPress={onPress} 
            disabled={!onPress}
            accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }}
            accessibilityLabel={`Próxima vacina: ${vaccine}, em ${days} dias`}
            style= {({ pressed }) => [
                styles.card,
                pressed && styles.pressed,
            ]}>
            
            <Text style={styles.title}>Próxima vacina de</Text>
            
            <View style={styles.badge}>
                <Text style={[styles.badgeText, { color }]}>{name}</Text>
            </View>

            <View style={styles.details}>
                <View style={styles.countdown}>
                    <Text style={styles.number}>{days}</Text>
                    <Text style={styles.days}>dias</Text>
                </View>

                <View style={styles.vaccine}>
                    <Text style={styles.caption}>Vacina</Text>
                    <Text style={styles.vaccineName}>{vaccine}</Text>
                </View>

                <View style={styles.arrow}>
                    <ArrowRight size={22} color={colors.text} />
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    card: {
        padding: 18,
        borderRadius: 26,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.inactive,
        backgroundColor: colors.mint,

        backgroundImage: [
            'radial-gradient(ellipse at 80% 50%, #00bf633b 0%, #00bf6303 65%)',
            'radial-gradient(ellipse at 70% 5%, #bef3be 0%, #b8f0a200 65%)',
            'radial-gradient(ellipse at 0% 100%, #ddf8d2 0%, #d3ffc200 75%)',
            'radial-gradient(ellipse at 100% 0%, #eeffe8 0%, #eeffe800 65%)',
        ].join(', '),
    },

    badge: {
        alignSelf: 'flex-start',
        backgroundColor: '#FFFFFF80',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 5,
        marginBottom: 8,
    },

    badgeText: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '700',
    },

    title: {
        color: colors.text,
        fontSize: 19,
        fontWeight: '700',
        marginBottom: 12,
    },

    details: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },

    countdown: {
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        maxWidth: '42%',
        columnGap: 5,
    },

    number: {
        color: colors.text,
        fontSize: 48,
        fontWeight: '700',
        letterSpacing: -2,
    },

    days: {
        color: colors.text,
        fontSize: 14,
    },

    vaccine: {
        flex: 1,
        borderLeftWidth: 1,
        borderLeftColor: '#1E5F4640',
        paddingLeft: 12,
    },

    caption: {
        color: colors.text,
        fontSize: 12,
        marginBottom: 4,
    },

    vaccineName: {
        color: colors.ink,
        fontSize: 15,
        fontWeight: '700',
    },

    arrow: {
        width: 40,
        height: 40,
        borderRadius: 14,
        backgroundColor: '#FFFFFFB3',
        alignItems: 'center',
        justifyContent: 'center',
    },

    pressed: {
        opacity: 0.85,
    },
});