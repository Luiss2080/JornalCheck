import { Pressable, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';

type Props = {
  titulo: string;
  subtitulo?: string;
  /** Texto del enlace a la derecha, por ejemplo «Ver todo». */
  accion?: string;
  onAccion?: () => void;
};

/** Título de sección con la barra vertical de color (equivale a `TituloSeccion`). */
export function TituloSeccion({ titulo, subtitulo, accion, onAccion }: Props) {
  return (
    <View style={estilos.fila}>
      <View style={estilos.barra} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={estilos.titulo}>
          {titulo}
        </Text>
        {subtitulo ? <Text style={estilos.subtitulo}>{subtitulo}</Text> : null}
      </View>
      {accion && onAccion ? (
        <Pressable accessibilityRole="button" accessibilityLabel={accion} onPress={onAccion} hitSlop={10} style={estilos.enlace}>
          <Text style={estilos.accion}>{accion}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  barra: { width: 4, alignSelf: 'stretch', minHeight: 20, borderRadius: 2, backgroundColor: colores.primario },
  titulo: { fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta },
  subtitulo: { fontSize: 13, color: neutros.gris },
  enlace: { minHeight: 32, justifyContent: 'center' },
  accion: { fontSize: 14, fontFamily: fuentes.extra, color: colores.secundario },
});
