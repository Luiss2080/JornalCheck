import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { colores } from '../theme';
import { BotonDegradado } from './BotonDegradado';
import { Text } from './Texto';

type Props = {
  imagen: ImageSourcePropType;
  titulo: string;
  texto: string;
  accion?: { titulo: string; onPress: () => void };
};

/** Estado vacío: ilustración, frase corta y botón que lleva a la acción. */
export function Vacio({ imagen, titulo, texto, accion }: Props) {
  return (
    <View style={estilos.caja}>
      <Image source={imagen} style={estilos.imagen} resizeMode="contain" accessibilityIgnoresInvertColors />
      <Text style={estilos.titulo}>{titulo}</Text>
      <Text style={estilos.texto}>{texto}</Text>
      {accion ? (
        <View style={estilos.boton}>
          <BotonDegradado titulo={accion.titulo} onPress={accion.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { alignItems: 'center', gap: 6, paddingVertical: 16 },
  imagen: { width: 220, height: 220 },
  titulo: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto, textAlign: 'center' },
  texto: { color: colores.textoSuave, textAlign: 'center', paddingHorizontal: 24 },
  boton: { alignSelf: 'stretch', marginTop: 12 },
});
