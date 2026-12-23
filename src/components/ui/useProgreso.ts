import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { useReducirMovimiento } from './movimiento';

/**
 * Valor de 0 a 1 que avanza al montar (o cuando cambia `clave`), para contadores y gráficos.
 * Con «reducir movimiento» queda en 1 desde el principio.
 */
export function useProgreso(clave: unknown, duracion = 900, retraso = 0): number {
  const reducir = useReducirMovimiento();
  const [valor, setValor] = useState(0);
  const animado = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (reducir) {
      setValor(1);
      return;
    }
    animado.setValue(0);
    const id = animado.addListener(({ value }) => setValor(value));
    const a = Animated.timing(animado, { toValue: 1, duration: duracion, delay: retraso, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => {
      a.stop();
      animado.removeListener(id);
    };
  }, [animado, clave, duracion, reducir, retraso]);

  return reducir ? 1 : valor;
}
