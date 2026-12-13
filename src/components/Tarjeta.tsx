import { Pressable, StyleSheet, Text } from 'react-native';

import { colores } from '../theme';

export function Tarjeta({ titulo, detalle, onPress }: { titulo: string; detalle: string; onPress?: () => void }) {
  return (
    <Pressable style={estilos.tarjeta} onPress={onPress} disabled={!onPress}>
      <Text style={estilos.titulo}>{titulo}</Text>
      <Text style={estilos.detalle}>{detalle}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: colores.blanco, borderColor: colores.borde, borderWidth: 1, borderRadius: 12, padding: 14 },
  titulo: { color: colores.texto, fontWeight: '700' },
  detalle: { color: colores.textoSuave },
});
