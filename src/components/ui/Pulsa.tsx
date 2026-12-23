import { useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useReducirMovimiento } from './movimiento';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Claves de ubicación que van en el Pressable para que el botón ocupe su lugar en la fila. */
const UBICACION = [
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'width', 'minWidth', 'maxWidth',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'position', 'top', 'bottom', 'left', 'right', 'zIndex',
] as const;

function separar(style: StyleProp<ViewStyle>) {
  const plano = { ...(StyleSheet.flatten(style) || {}) } as Record<string, unknown>;
  const fuera: Record<string, unknown> = {};
  for (const clave of UBICACION) {
    if (clave in plano) {
      fuera[clave] = plano[clave];
      delete plano[clave];
    }
  }
  // Si el botón se estira (flex o ancho), el contenido lo acompaña, pero sin aplicar `flex`
  // a la vista interna (en web eso la colapsaba a alto cero).
  if ('flex' in fuera || 'width' in fuera || 'flexGrow' in fuera) plano.flexGrow = 1;
  return { fuera: fuera as ViewStyle, dentro: plano as ViewStyle };
}

/** Botón que se achica un 4 % al presionarlo; respeta «reducir movimiento». */
export function Pulsa({ children, style, onPressIn, onPressOut, ...resto }: Props) {
  const reducir = useReducirMovimiento();
  const escala = useState(() => new Animated.Value(1))[0];
  const animar = (valor: number) =>
    Animated.spring(escala, { toValue: valor, useNativeDriver: Platform.OS !== 'web', speed: 40, bounciness: 6 }).start();

  const { fuera, dentro } = separar(style);
  return (
    <Pressable
      accessibilityRole="button"
      style={fuera}
      {...resto}
      onPressIn={(e) => {
        if (!reducir) animar(0.96);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reducir) animar(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[dentro, { transform: [{ scale: escala }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
