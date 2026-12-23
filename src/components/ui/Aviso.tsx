import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';
import { BotonDegradado } from './BotonDegradado';
import { Hoja } from './Hoja';
import { IconoMarca } from './IconoMarca';

type Props = {
  titulo: string;
  mensaje?: string;
  /** Ilustración del estado vacío; si falta se usa el ícono. */
  imagen?: ImageSourcePropType;
  icono?: keyof typeof Ionicons.glyphMap;
  /** Texto del botón; si falta, no se muestra. */
  accion?: string;
  onAccion?: () => void;
  iconoAccion?: keyof typeof Ionicons.glyphMap;
};

/** Estado vacío o de error dentro de una hoja: ilustración, mensaje y una acción (equivale a `Aviso`). */
export function Aviso({ titulo, mensaje, imagen, icono = 'information-circle-outline', accion, onAccion, iconoAccion }: Props) {
  return (
    <Hoja style={estilos.hoja} relleno={espacios.xl}>
      <View style={estilos.contenido} accessible accessibilityLabel={mensaje ? `${titulo}. ${mensaje}` : titulo}>
        {imagen ? <Image source={imagen} style={estilos.imagen} resizeMode="contain" accessibilityIgnoresInvertColors /> : <IconoMarca icono={icono} tamano={60} />}
        <Text style={estilos.titulo}>{titulo}</Text>
        {mensaje ? <Text style={estilos.mensaje}>{mensaje}</Text> : null}
      </View>
      {accion && onAccion ? <BotonDegradado texto={accion} icono={iconoAccion} onPress={onAccion} style={estilos.boton} /> : null}
    </Hoja>
  );
}

const estilos = StyleSheet.create({
  hoja: { alignItems: 'stretch' },
  contenido: { alignItems: 'center' },
  imagen: { width: 170, height: 170 },
  titulo: { marginTop: espacios.s, fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'center' },
  mensaje: { marginTop: espacios.xs, fontSize: 14.5, color: neutros.gris, textAlign: 'center', lineHeight: 20 },
  boton: { marginTop: espacios.l },
});
