import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colores, radios } from '../theme';
import { Text } from './Texto';

/** Barra con flechas para pasar al período anterior o siguiente. */
export function NavegadorFecha({
  titulo,
  subtitulo,
  onAnterior,
  onSiguiente,
}: {
  titulo: string;
  subtitulo?: string;
  onAnterior: () => void;
  onSiguiente: () => void;
}) {
  return (
    <View style={estilos.caja}>
      <Pressable accessibilityRole="button" accessibilityLabel="Anterior" onPress={onAnterior} style={estilos.flecha} hitSlop={6}>
        <Ionicons name="chevron-back" size={24} color={colores.secundario} />
      </Pressable>
      <View style={estilos.centro}>
        <Text style={estilos.titulo}>{titulo}</Text>
        {subtitulo ? <Text style={estilos.sub}>{subtitulo}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Siguiente" onPress={onSiguiente} style={estilos.flecha} hitSlop={6}>
        <Ionicons name="chevron-forward" size={24} color={colores.secundario} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.superficie,
    borderRadius: radios.campo,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 4,
  },
  flecha: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'center' },
  titulo: { fontSize: 16, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  sub: { fontSize: 12, color: colores.textoSuave },
});
