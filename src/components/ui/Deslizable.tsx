import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { Text } from '../Texto';
import { Pulsa } from './Pulsa';

export type AccionDeslizable = { texto: string; icono: keyof typeof Ionicons.glyphMap; color: string; onPress: () => void };

const ANCHO_ACCION = 80;

/** Fila que se desliza a la izquierda para mostrar acciones (marcar leído, borrar…). */
export function Deslizable({ children, acciones }: { children: ReactNode; acciones: AccionDeslizable[] }) {
  const x = useState(() => new Animated.Value(0))[0];
  const total = acciones.length * ANCHO_ACCION;
  const [abierto, setAbierto] = useState(false);

  const mover = (destino: number) => {
    setAbierto(destino !== 0);
    Animated.spring(x, { toValue: destino, useNativeDriver: Platform.OS !== 'web', bounciness: 6, speed: 16 }).start();
  };

  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => x.extractOffset(),
      onPanResponderMove: Animated.event([null, { dx: x }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        x.flattenOffset();
        // @ts-expect-error _value es interno pero estable en Animated.Value
        const actual = x._value as number;
        mover(actual < -total / 2 || g.vx < -0.5 ? -total : 0);
      },
      onPanResponderTerminate: () => {
        x.flattenOffset();
        mover(0);
      },
    }),
  );

  const desplazamiento = x.interpolate({ inputRange: [-total - 40, 0, 1], outputRange: [-total - 12, 0, 0], extrapolate: 'clamp' });

  return (
    <View className="rounded-tarjeta overflow-hidden">
      <View className="absolute right-0 top-0 bottom-0 flex-row" style={{ width: total }}>
        {acciones.map((a) => (
          <Pulsa
            key={a.texto}
            accessibilityLabel={a.texto}
            onPress={() => {
              mover(0);
              a.onPress();
            }}
            className="h-full items-center justify-center gap-[4px]" style={[estilos.accion, { backgroundColor: a.color }]}
          >
            <Ionicons name={a.icono} size={22} color={colores.blanco} />
            <Text className="text-white text-[12px] font-extra">{a.texto}</Text>
          </Pulsa>
        ))}
      </View>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: desplazamiento }] }} accessibilityActions={acciones.map((a) => ({ name: a.texto, label: a.texto }))} onAccessibilityAction={(e) => acciones.find((a) => a.texto === e.nativeEvent.actionName)?.onPress()}>
        {children}
        {abierto ? <Pulsa accessibilityLabel="Cerrar acciones" onPress={() => mover(0)} style={StyleSheet.absoluteFill}><View /></Pulsa> : null}
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  accion: { width: ANCHO_ACCION },
});
