import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { espacios } from '../../ui/tokens';
import { Hoja } from './Hoja';
import { useReducirMovimiento } from './movimiento';
import { useTema } from '../../ui/tema';

/** Bloque gris con un brillo que lo recorre (shimmer); con «reducir movimiento» queda quieto. */
export function Esqueleto({ ancho = '100%', alto = 13, radio = 7, style }: { ancho?: DimensionValue; alto?: number; radio?: number; style?: StyleProp<ViewStyle> }) {
  const { c, oscuro } = useTema();
  const reducir = useReducirMovimiento();
  const avance = useState(() => new Animated.Value(0))[0];
  const [medida, setMedida] = useState(0);
  useEffect(() => {
    if (reducir || !medida) return;
    const a = Animated.loop(Animated.timing(avance, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }));
    a.start();
    return () => a.stop();
  }, [avance, medida, reducir]);
  return (
    <View style={[{ width: ancho, height: alto, borderRadius: radio, backgroundColor: c.fondo, overflow: 'hidden' }, style]} onLayout={(e) => setMedida(e.nativeEvent.layout.width)}>
      {!reducir && medida ? (
        <Animated.View style={[StyleSheet.absoluteFill, { width: medida * 0.6, transform: [{ translateX: avance.interpolate({ inputRange: [0, 1], outputRange: [-medida * 0.6, medida] }) }] }]}>
          <LinearGradient colors={['rgba(255,255,255,0)', oscuro ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Esqueleto de una lista mientras carga (sin bloquear el botón volver). */
export function Cargando({ filas = 4, children }: { filas?: number; children?: ReactNode }) {
  return (
    <Hoja>
      <View style={{ gap: espacios.m }} accessibilityLabel="Cargando" accessibilityRole="progressbar">
        {children ??
          Array.from({ length: filas }, (_, i) => (
            <View key={i} className="flex-row items-center gap-[12px]">
              <Esqueleto ancho={44} alto={44} radio={14} />
              <View style={{ flex: 1, gap: 6 }}>
                <Esqueleto ancho="60%" />
                <Esqueleto ancho="35%" alto={10} />
              </View>
            </View>
          ))}
      </View>
    </Hoja>
  );
}
