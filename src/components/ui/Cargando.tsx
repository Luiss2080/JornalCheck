import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { espacios, neutros } from '../../ui/tokens';
import { Hoja } from './Hoja';
import { useReducirMovimiento } from './movimiento';

/** Esqueleto de una lista mientras carga (sin bloquear el botón volver). */
export function Cargando({ filas = 4 }: { filas?: number }) {
  const reducir = useReducirMovimiento();
  const pulso = useState(() => new Animated.Value(0.5))[0];
  useEffect(() => {
    if (reducir) return;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulso, { toValue: 0.5, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [pulso, reducir]);
  return (
    <Hoja>
      <Animated.View style={{ opacity: pulso, gap: espacios.m }} accessibilityLabel="Cargando" accessibilityRole="progressbar">
        {Array.from({ length: filas }, (_, i) => (
          <View key={i} style={estilos.fila}>
            <View style={estilos.circulo} />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={[estilos.linea, { width: '60%' }]} />
              <View style={[estilos.linea, { width: '35%', height: 10 }]} />
            </View>
          </View>
        ))}
      </Animated.View>
    </Hoja>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  circulo: { width: 44, height: 44, borderRadius: 14, backgroundColor: neutros.fondoClaro },
  linea: { height: 13, borderRadius: 7, backgroundColor: neutros.fondoClaro },
});
