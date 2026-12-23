import { StyleSheet, View } from 'react-native';

import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';

type Props = { etiqueta: string; valor: string; destacado?: boolean; separador?: boolean; color?: string };

/** Fila «etiqueta · valor» para detalles y resúmenes. */
export function FilaDato({ etiqueta, valor, destacado, separador = true, color }: Props) {
  return (
    <View style={[estilos.fila, separador && estilos.separador]} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Text style={[estilos.valor, destacado && estilos.destacado, color ? { color } : null]} selectable>
        {valor}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: espacios.m, gap: espacios.m },
  separador: { borderBottomWidth: 1, borderBottomColor: neutros.linea },
  etiqueta: { fontSize: 14, color: neutros.gris, flexShrink: 1 },
  valor: { flexShrink: 1, fontSize: 14.5, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'right' },
  destacado: { fontSize: 17 },
});
