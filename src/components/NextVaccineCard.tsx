import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

export type NextVaccineStatus = 'atrasada' | 'pendente' | 'proxima' | 'em-dia' | 'incompleto';

type Props = {
    name?: string;
    color?: string;
    vaccine: string;
    days: number;
    status?: NextVaccineStatus;
    subtitle?: string;
    onPress?: () => void;
};

export function NextVaccineCard({
    name = 'Você',
    color,
    vaccine,
    days,
    status = 'proxima',
    subtitle,
    onPress,
}: Props) {
    const { palette, fs } = useAcessibilidade();
    const semPendencia = status === 'em-dia' || status === 'incompleto';
    const corBadge = color || palette.text;

    const textoAcessibilidade = semPendencia
        ? `Situação vacinal de ${name}: ${vaccine}`
        : status === 'atrasada'
          ? `Próxima vacina de ${name}: ${vaccine}, em atraso`
          : status === 'pendente' || days <= 0
            ? `Próxima vacina de ${name}: ${vaccine}, disponível hoje`
            : `Próxima vacina de ${name}: ${vaccine}, em ${days} ${days === 1 ? 'dia' : 'dias'}`;

    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }}
            accessibilityLabel={textoAcessibilidade}
            style={({ pressed }) => [
                styles.card,
                {
                    borderColor: palette.isHighContrast ? palette.border : palette.inactive,
                    borderWidth: palette.borderWidth,
                    backgroundColor: palette.mint,
                    backgroundImage: palette.nextCardGradient,
                },
                pressed && styles.pressed,
            ]}
        >
            <Text style={[styles.title, { color: palette.text, fontSize: fs(19) }]}>
                Próxima vacina de
            </Text>

            <View
                style={[
                    styles.badge,
                    {
                        backgroundColor: palette.isDark ? '#00000055' : '#FFFFFFB3',
                        borderColor: palette.border,
                        borderWidth: palette.isHighContrast ? 1 : 0,
                    },
                ]}
            >
                <Text style={[styles.badgeText, { color: corBadge, fontSize: fs(14) }]}>
                    {name}
                </Text>
            </View>

            {semPendencia ? (
                <View style={styles.details}>
                    <View style={styles.emptyInfo}>
                        <Text style={[styles.vaccineName, { color: palette.ink, fontSize: fs(15) }]}>
                            {vaccine}
                        </Text>
                        {subtitle ? (
                            <Text style={[styles.subtitleText, { color: palette.text, fontSize: fs(12) }]}>
                                {subtitle}
                            </Text>
                        ) : null}
                    </View>

                    <View
                        style={[
                            styles.arrow,
                            { backgroundColor: palette.isDark ? palette.white : '#FFFFFFB3' },
                        ]}
                    >
                        <ArrowRight size={22} color={palette.text} />
                    </View>
                </View>
            ) : (
                <View style={styles.details}>
                    <View style={styles.countdown}>
                        {status === 'atrasada' ? (
                            <Text
                                style={[
                                    styles.statusHighlight,
                                    { color: palette.danger, fontSize: fs(19) },
                                ]}
                            >
                                Em atraso
                            </Text>
                        ) : status === 'pendente' || days <= 0 ? (
                            <Text
                                style={[
                                    styles.statusHighlight,
                                    { color: palette.text, fontSize: fs(20) },
                                ]}
                            >
                                Hoje
                            </Text>
                        ) : (
                            <>
                                <Text style={[styles.number, { color: palette.text, fontSize: fs(46) }]}>
                                    {days}
                                </Text>
                                <Text style={[styles.days, { color: palette.text, fontSize: fs(14) }]}>
                                    {days === 1 ? 'dia' : 'dias'}
                                </Text>
                            </>
                        )}
                    </View>

                    <View style={[styles.vaccine, { borderLeftColor: palette.border }]}>
                        <Text style={[styles.caption, { color: palette.text, fontSize: fs(12) }]}>
                            Vacina
                        </Text>
                        <Text style={[styles.vaccineName, { color: palette.ink, fontSize: fs(15) }]}>
                            {vaccine}
                        </Text>
                        {subtitle ? (
                            <Text style={[styles.subtitleText, { color: palette.text, fontSize: fs(12) }]}>
                                {subtitle}
                            </Text>
                        ) : null}
                    </View>

                    <View
                        style={[
                            styles.arrow,
                            { backgroundColor: palette.isDark ? palette.white : '#FFFFFFB3' },
                        ]}
                    >
                        <ArrowRight size={22} color={palette.text} />
                    </View>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        padding: 18,
        borderRadius: 26,
        overflow: 'hidden',
    },
    badge: {
        alignSelf: 'flex-start',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 5,
        marginBottom: 8,
    },
    badgeText: {
        fontWeight: '700',
    },
    title: {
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
        fontWeight: '700',
        letterSpacing: -2,
    },
    days: {},
    statusHighlight: {
        fontWeight: '700',
    },
    vaccine: {
        flex: 1,
        borderLeftWidth: 1,
        paddingLeft: 12,
    },
    emptyInfo: {
        flex: 1,
        paddingVertical: 6,
    },
    caption: {
        marginBottom: 4,
    },
    vaccineName: {
        fontWeight: '700',
    },
    subtitleText: {
        marginTop: 4,
    },
    arrow: {
        width: 40,
        height: 40,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pressed: {
        opacity: 0.85,
    },
});