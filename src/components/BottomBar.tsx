import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { House, CalendarDays, Syringe, Users, History } from 'lucide-react-native';

import { useAcessibilidade } from '../contexts/AcessibilidadeContext';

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
    const { palette, ts } = useAcessibilidade();

    return (
        <View style={styles.background}>
            <View
                style={[
                    styles.bar,
                    {
                        backgroundColor: palette.white,
                        borderColor: palette.border,
                        borderWidth: palette.isHighContrast ? 2 : palette.isDark || palette.isDyslexia ? 1 : 0,
                    },
                ]}
            >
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
                                            (highlighted || pressed) && {
                                                backgroundColor: palette.mint,
                                            },
                                        ]}
                                    >
                                        <Icon
                                            size={21}
                                            strokeWidth={1.8}
                                            color={
                                                highlighted || pressed
                                                    ? palette.primarySolid
                                                    : palette.muted
                                            }
                                        />
                                    </View>
                                    <Text
                                        style={[
                                            styles.label,
                                            ts(10),
                                            {
                                                color: highlighted ? palette.text : palette.muted,
                                                fontWeight: highlighted ? '700' : '400',
                                            },
                                        ]}
                                        numberOfLines={1}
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

    label: {
        textAlign: 'center',
    },
});