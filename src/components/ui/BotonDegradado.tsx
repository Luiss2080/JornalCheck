import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../../theme';
import { useTema } from '../../ui/tema';
import { degradados, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { FondoDegradado } from './FondoDegradado';
import { Pulsa } from './Pulsa';

type Props = {
  texto: string;
  onPress: () => void;
  icono?: keyof typeof Ionicons.glyphMap;
  cargando?: boolean;
  deshabilitado?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Clases de Tailwind extra (por ejemplo márgenes o flex-1). */
  className?: string;
  /** `contorno`: botón secundario blanco con borde; `peligro`: rojo para acciones destructivas. */
  variante?: 'marca' | 'contorno' | 'peligro';
};

/** Botón en píldora: principal con el degradado de marca, o secundario con contorno. */
export function BotonDegradado({ texto, onPress, icono, cargando, deshabilitado, style, className, variante = 'marca' }: Props) {
  const inactivo = deshabilitado || cargando;
  const contorno = variante === 'contorno';
  const { c } = useTema();
  const tinta = contorno ? c.marca : colores.blanco;
  return (
    <Pulsa
      onPress={onPress}
      disabled={inactivo}
      accessibilityLabel={texto}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      className={`h-[54px] rounded-pildora justify-center px-[18px] ${contorno ? 'bg-white dark:bg-noche-superficie border-[1.5px] border-claro' : ''} ${variante === 'peligro' ? 'bg-peligro' : ''} ${inactivo ? 'opacity-[0.55]' : ''} ${className ?? ''}`}
      style={[variante === 'marca' && estilos.sombra, style]}
    >
      {variante === 'marca' ? <FondoDegradado colores={degradados.boton} radio={radios.pildora} direccion="horizontal" /> : null}
      <View className="flex-row items-center justify-center gap-[8px]">
        {cargando ? (
          <ActivityIndicator color={tinta} />
        ) : (
          <>
            {icono ? <Ionicons name={icono} size={20} color={tinta} /> : null}
            <Text className="text-[16px] font-extra" style={{ color: tinta }} numberOfLines={1}>
              {texto}
            </Text>
          </>
        )}
      </View>
    </Pulsa>
  );
}

const estilos = StyleSheet.create({
  // Sombra de color de marca: va en style porque NativeWind no la traduce igual en Android.
  sombra: { shadowColor: colores.secundario, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
});
