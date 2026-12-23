import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { colores } from '../../theme';
import { useTema } from '../../ui/tema';
import { degradados, radios } from '../../ui/tokens';
import { FondoDegradado } from './FondoDegradado';

type Props = {
  icono: keyof typeof Ionicons.glyphMap;
  /** Lado del cuadrado; por defecto 48. */
  tamano?: number;
  /** `oscuro` usa el azul pizarra; `suave` un fondo crema con ícono ámbar. */
  variante?: 'marca' | 'oscuro' | 'suave';
};

/** Ícono blanco dentro de un cuadrado redondeado con degradado (equivale a `IconoVerde`). */
export function IconoMarca({ icono, tamano = 48, variante = 'marca' }: Props) {
  const { c } = useTema();
  const radio = Math.round((radios.icono * tamano) / 48);
  return (
    <View
      style={{ width: tamano, height: tamano, borderRadius: radio, alignItems: 'center', justifyContent: 'center', backgroundColor: variante === 'suave' ? c.crema : undefined }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {variante === 'suave' ? null : <FondoDegradado colores={variante === 'oscuro' ? degradados.oscuro : degradados.icono} radio={radio} />}
      <Ionicons name={icono} size={Math.round(tamano * 0.5)} color={variante === 'suave' ? c.marca : colores.blanco} />
    </View>
  );
}
