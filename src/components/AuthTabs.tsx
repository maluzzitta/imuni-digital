import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '../theme/colors';

export type AuthMode = 'login' | 'cadastro';
// Props são as informações que este componente recebe de AuthScreen.
type Props = {
  value: AuthMode; // Aba selecionada neste momento.
  onChange: (value: AuthMode) => void; // Avisa a tela principal sobre a escolha.
};

// Desenha as duas abas e movimenta o indicador verde entre elas.
export function AuthTabs({ value, onChange }: Props) {
  // A largura é medida na tela, para o indicador se adaptar ao celular.
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  // useRef mantém o mesmo valor animado entre renderizações.
  // 0 representa Login (esquerda); 1 representa Cadastro (direita).
  const position = useRef(new Animated.Value(value === 'login' ? 0 : 1)).current;

  // Consulta e acompanha a preferência de acessibilidade do aparelho.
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

    // Remove o acompanhamento quando o componente sai da tela.
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  // Executa a transição quando a aba ou a preferência de movimento muda.
  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: value === 'login' ? 0 : 1,
      duration: reduceMotion ? 0 : 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });

    animation.start();

    // Interrompe a animação anterior se a pessoa trocar de aba rapidamente.
    return () => animation.stop();
  }, [value, position, reduceMotion]);

  // Desconta os 2 pontos de espaço interno de cada lado do seletor.
  const tabWidth = (width - 4) / 2;

  // Converte a posição de 0 a 1 em uma distância horizontal na tela.
  const translateX = position.interpolate({
    inputRange: [0, 1],
    outputRange: [0, tabWidth],
  });

  return (
    <View
      style={styles.track}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {/* Só desenha o indicador depois de conhecer a largura do seletor. */}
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

      {/* Cria um botão para cada aba, na ordem Login e Cadastro. */}
      {(['login', 'cadastro'] as const).map(mode => (
        <Pressable
          key={mode}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === mode }}
          onPress={() => onChange(mode)}
          style={styles.tab}
        >
          <Text style={[styles.label, value === mode && styles.selected]}>
            {mode === 'cadastro' ? 'Cadastro' : 'Login'}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// Aparência do seletor: trilho, indicador, botões e textos.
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
