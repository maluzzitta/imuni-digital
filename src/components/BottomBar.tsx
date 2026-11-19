import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { House, CalendarDays, Syringe, Users, History } from 'lucide-react-native';

import { colors } from '../theme/colors';

export type BottomTab =
    | 'inicio'
    | 'calendario'
    | 'vacinas'
    | 'dependentes'
    | 'historico';

type Props = {
    activeTab?: BottomTab;
    onNavigate?: (tab: BottomTab) => void;
};

const items = [
    { id: 'inicio', label: 'Início', icon: House },
    { id: 'calendario', label: 'Calendário', icon: CalendarDays },
    { id: 'vacinas', label: 'Vacinas', icon: Syringe },
    { id: 'dependentes', label: 'Dependentes', icon: Users },
    { id: 'historico', label: 'Histórico', icon: History },
] as const;

export function BottomBar({ activeTab, onNavigate }: Props) {
    const [hoveredTab, setHoveredTab] = useState<BottomTab | null>(null);

    return (
        <View style={styles.background}>
            <View style={styles.bar}>
                {items.map(item => {
                    const Icon = item.icon;
                    const selected = activeTab === item.id;
                    const highlighted = selected || hoveredTab === item.id;

                    return (
                        <Pressable
                            key={item.id}
                            accessibilityRole="tab"
                            accessibilityLabel={item.label}
                            accessibilityState={{ selected }}
                            onPress={() => onNavigate?.(item.id)}
                            onHoverIn={() => setHoveredTab(item.id)}
                            onHoverOut={() => setHoveredTab(null)}
                            style={styles.item}
                        >
                            {({ pressed }) => (
                                <>
                                    <View
                                        style={[
                                            styles.iconContainer,
                                            (highlighted || pressed) && styles.highlight,
                                        ]}
                                    >
                                        <Icon
                                            size={21}
                                            strokeWidth={1.8}
                                            color={
                                                highlighted || pressed
                                                    ? colors.primary
                                                    : colors.muted
                                            }
                                        />
                                    </View>
                                    <Text
                                        style={[
                                            styles.label,
                                            highlighted && styles.selectedLabel,
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </>
                            )}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    background: {
        paddingHorizontal: 8,
        paddingTop: 8,
        paddingBottom: 8,
    },

    bar: {
        flexDirection: 'row',
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingHorizontal: 8,
        paddingVertical: 10,
        backgroundColor: colors.white,
        borderRadius: 44,
        shadowColor: '#1E293B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
    },

    item: {
        flex: 1,
        minHeight: 52,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
    },

    iconContainer: {
        width: 36,
        height: 30,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },

    highlight: {
        backgroundColor: colors.mint,
    },

    label: {
        color: colors.muted,
        fontSize: 10,
        textAlign: 'center',
    },

    selectedLabel: {
        color: colors.text,
        fontWeight: '700',
    },
});