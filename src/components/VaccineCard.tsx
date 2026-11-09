import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

import { colors } from '../theme/colors';

type Props = {
    person: string,
    vaccine: string,
    days: number,
    compact?: boolean,
    onPress?: () => void,
};

export function VaccineCard({ person, vaccine, days, compact = false, onPress }: Props) {
    return (
        <Pressable 
            onPress={onPress} 
            disabled={!onPress} 
            accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }}
            accessibilityLabel={`${person}. ${vaccine}. Faltam ${days} dias para a próxima vacina.`}
            style={({ pressed }) => [
                styles.card,
                compact ? styles.compactCard : styles.mainCard,
                pressed && styles.pressed,]}>

            <View style={styles.information}>
                <Text style={styles.person}>{person}</Text>
                <Text style={styles.caption}>Próxima vacina</Text>
                {compact && (
                    <Text style={styles.compactVaccine}>
                        {vaccine}
                    </Text>
                )}
            </View>
            <View style={compact ? styles.compactCountdown : styles.countdown}>
                <Text style={compact ? styles.smallNumber : styles.largeNumber}>
                    {days}
                </Text>

                <Text style={styles.daysLabel}>dias</Text>
            </View>

            {compact ? (
                <View style={styles.smallArrow}>
                    <ArrowRight size={18} color={colors.text} />
                </View>
            ) : (
                <View style={styles.details}>
                    <View style={styles.vaccineInformation}>
                        <Text style={styles.caption}>Vacina</Text>
                        <Text style={styles.vaccineName}>{vaccine}</Text>
                    </View>

                    <View style={styles.arrow}>
                        <ArrowRight size={22} color={colors.text} />
                    </View>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 26,
  },

  mainCard: {
    minHeight: 290,
    padding: 22,
    justifyContent: 'space-between',
  },

  compactCard: {
    minHeight: 112,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  information: {
    flex: 1,
  },

  person: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },

  caption: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },

  countdown: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginVertical: 18,
  },

  compactCountdown: {
    alignItems: 'center',
    minWidth: 44,
  },

  largeNumber: {
    color: colors.text,
    fontSize: 76,
    fontWeight: '700',
    letterSpacing: -3,
  },

  smallNumber: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '700',
  },

  daysLabel: {
    color: colors.muted,
    fontSize: 13,
  },

  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.mint,
  },

  vaccineInformation: {
    flex: 1,
  },

  vaccineName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },

  compactVaccine: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },

  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  smallArrow: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.8,
  },
});