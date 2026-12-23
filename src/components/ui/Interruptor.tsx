import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Switch, View } from 'react-native';

import { colores } from '../../theme';
import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';

/** Fila con ícono, texto y un interruptor (preferencias). */
export function Interruptor({ icono, texto, detalle, valor, onCambiar }: { icono: keyof typeof Ionicons.glyphMap; texto: string; detalle?: string; valor: boolean; onCambiar: (v: boolean) => void }) {
  return (
    <View style={estilos.fila}>
      <IconoMarca icono={icono} tamano={44} variante={valor ? 'marca' : 'suave'} />
      <View style={{ flex: 1 }}>
        <Text style={estilos.texto}>{texto}</Text>
        {detalle ? <Text style={estilos.detalle}>{detalle}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={texto}
        value={valor}
        onValueChange={onCambiar}
        trackColor={{ false: neutros.linea, true: colores.claro }}
        thumbColor={valor ? colores.secundario : '#f8fafc'}
        {...({ activeThumbColor: colores.secundario } as object)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, minHeight: 60, paddingVertical: espacios.s },
  texto: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 13, color: neutros.gris, marginTop: 1 },
});
