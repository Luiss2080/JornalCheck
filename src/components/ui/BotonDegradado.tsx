import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '../../theme';
import { degradados, fuentes, radios } from '../../ui/tokens';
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
  /** `contorno`: botón secundario blanco con borde; `peligro`: rojo para acciones destructivas. */
  variante?: 'marca' | 'contorno' | 'peligro';
};

/** Botón en píldora: principal con el degradado de marca, o secundario con contorno. */
export function BotonDegradado({ texto, onPress, icono, cargando, deshabilitado, style, variante = 'marca' }: Props) {
  const inactivo = deshabilitado || cargando;
  const contorno = variante === 'contorno';
  const tinta = contorno ? colores.secundario : colores.blanco;
  return (
    <Pulsa
      onPress={onPress}
      disabled={inactivo}
      accessibilityLabel={texto}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      style={[estilos.boton, contorno && estilos.contorno, variante === 'peligro' && estilos.peligro, variante === 'marca' && estilos.sombra, inactivo && estilos.inactivo, style]}
    >
      {variante === 'marca' ? <FondoDegradado colores={degradados.boton} radio={radios.pildora} direccion="horizontal" /> : null}
      <View style={estilos.fila}>
        {cargando ? (
          <ActivityIndicator color={tinta} />
        ) : (
          <>
            {icono ? <Ionicons name={icono} size={20} color={tinta} /> : null}
            <Text style={[estilos.texto, { color: tinta }]} numberOfLines={1}>
              {texto}
            </Text>
          </>
        )}
      </View>
    </Pulsa>
  );
}

const estilos = StyleSheet.create({
  boton: { height: 54, borderRadius: radios.pildora, justifyContent: 'center', paddingHorizontal: 18 },
  sombra: { shadowColor: colores.secundario, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  contorno: { backgroundColor: colores.blanco, borderWidth: 1.5, borderColor: colores.claro },
  peligro: { backgroundColor: colores.peligro },
  inactivo: { opacity: 0.55 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  texto: { fontSize: 16, fontFamily: fuentes.extra },
});
