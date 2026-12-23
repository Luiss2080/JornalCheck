import type { StyleProp, TextStyle } from 'react-native';

import { Text } from '../Texto';
import { useProgreso } from './useProgreso';

type Props = {
  valor: number;
  /** Cómo se muestra el número (por ejemplo formatearMonto). */
  formato?: (n: number) => string;
  style?: StyleProp<TextStyle>;
  className?: string;
  decimales?: number;
  duracion?: number;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
};

/** Número que sube desde cero hasta su valor al aparecer (montos y totales). */
export function Contador({ valor, formato = (n) => String(n), style, decimales = 0, duracion = 900, ...resto }: Props) {
  const p = useProgreso(valor, duracion);
  const factor = 10 ** decimales;
  const actual = p >= 1 ? valor : Math.round(valor * p * factor) / factor;
  return (
    <Text style={style} accessibilityLabel={formato(valor)} {...resto}>
      {formato(actual)}
    </Text>
  );
}
