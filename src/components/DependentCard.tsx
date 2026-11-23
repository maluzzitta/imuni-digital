import { StyleSheet, Text, View } from 'react-native';

import { useAcessibilidade } from '../contexts/AcessibilidadeContext';
import { type NextVaccineStatus } from './NextVaccineCard';

type Props = {
    name: string;
    vaccine: string;
    days: number;
    color: string;
    status?: NextVaccineStatus;
};

export function DependentCard({
    name,
    vaccine,
    days,
    color,
    status = 'proxima',
}: Props) {
    const { palette, fs } = useAcessibilidade();
    const semPendencia = status === 'em-dia' || status === 'incompleto';

    return (
        <View
            style={[
                styles.card,
                {
                    backgroundColor: palette.back,
                    borderColor: palette.border,
                    borderWidth: palette.borderWidth,
                },
            ]}
        >
            <View style={styles.content}>
                <Text style={[styles.name, { color: palette.text, fontSize: fs(18) }]}>
                    {name}
                </Text>

                <Text style={[styles.caption, { color: palette.muted, fontSize: fs(14) }]}>
                    {semPendencia ? 'Situação vacinal' : 'Próxima vacina'}
                </Text>
                <Text style={[styles.vaccine, { color: palette.ink, fontSize: fs(19) }]}>
                    {vaccine}
                </Text>

                <View style={styles.countdown}>
                    {status === 'atrasada' ? (
                        <Text style={[styles.statusText, { color: palette.danger, fontSize: fs(17) }]}>
                            Em atraso
                        </Text>
                    ) : status === 'em-dia' ? (
                        <Text style={[styles.statusText, { color: palette.primarySolid, fontSize: fs(17) }]}>
                            Em dia
                        </Text>
                    ) : status === 'incompleto' ? (
                        <Text style={[styles.statusMuted, { color: palette.muted, fontSize: fs(14) }]}>
                            Atualize o perfil
                        </Text>
                    ) : status === 'pendente' || days <= 0 ? (
                        <Text style={[styles.statusText, { color: palette.text, fontSize: fs(17) }]}>
                            Hoje
                        </Text>
                    ) : (
                        <>
                            <Text style={[styles.number, { color: palette.ink, fontSize: fs(26) }]}>
                                {days}
                            </Text>
                            <Text style={[styles.days, { color: palette.muted, fontSize: fs(13) }]}>
                                {days === 1 ? 'dia' : 'dias'}
                            </Text>
                        </>
                    )}
                </View>
            </View>
            <View style={[styles.colorStrip, { backgroundColor: color }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        width: 230,
        minHeight: 180,
        flexDirection: 'row',
        borderRadius: 22,
        overflow: 'hidden',
    },
    content: {
        flex: 1,
        padding: 18,
    },
    caption: {
        marginBottom: 6,
    },
    vaccine: {
        fontWeight: '700',
        marginBottom: 0,
    },
    name: {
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
        fontWeight: '700',
    },
    days: {},
    statusText: {
        fontWeight: '700',
    },
    statusMuted: {
        fontWeight: '600',
    },
    colorStrip: {
        width: 42,
        backgroundImage: [
            'linear-gradient(to bottom, #00000020 0%, #00000008 55%, #FFFFFF18 100%)',
            'linear-gradient(to right, #00000028 0%, #00000000 40%, #FFFFFF30 100%)',
        ].join(', '),
    },
});