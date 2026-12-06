import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing,  Pressable, StyleSheet, Text, View, } from 'react-native';

import { colors } from '../theme/colors';

export type AuthMode = 'login' | 'cadastro';

type Props = {
  value: AuthMode;
  onChange: (value: AuthMode) => void;
  labels?: Record<AuthMode, string>;
};

export function AuthTabs({
  value,
  onChange,
  labels = { login: 'Login', cadastro: 'Cadastro' },
}: Props) {
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const position = useRef(new Animated.Value(value === 'login' ? 0 : 1)).current;

  useEffect(() => {
    let mounted = true;

    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted) {
        setReduceMotion(enabled);
      }
    });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: value === 'login' ? 0 : 1,
      duration: reduceMotion ? 0 : 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [value, position, reduceMotion]);

  const tabWidth = (width - 4) / 2;

  const translateX = position.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  return (
    <View
      style={styles.track}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: tabWidth,
              transform: [{ translateX }],
            },
          ]}
        />
      )}

      {(['login', 'cadastro'] as const).map(mode => (
        <Pressable
          key={mode}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === mode }}
          onPress={() => onChange(mode)}
          style={styles.tab}
        >
          <Text style={[styles.label, value === mode && styles.selected]}>
            {labels[mode]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.inactive,
    borderRadius: 28,
    padding: 2,
    minHeight: 46
  },

  indicator: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 2,
    borderRadius: 26,
    backgroundColor: colors.primary
  },

  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10
  },

  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text
  },

  selected: {
    color: colors.black
  },
});