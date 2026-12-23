import { StyleSheet, View } from 'react-native';

import { espacios, neutros } from '../../ui/tokens';
import { Text } from '../Texto';

type Props = { etiqueta: string; valor: string; destacado?: boolean; separador?: boolean; color?: string };

/** Fila «etiqueta · valor» para detalles y resúmenes. */
export function FilaDato({ etiqueta, valor, destacado, separador = true, color }: Props) {
  return (
    <View style={[estilos.fila, separador && estilos.separador]} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Text className="text-[14px] text-gris shrink">{etiqueta}</Text>
      <Text className={`shrink font-extra text-tinta text-right ${destacado ? 'text-[17px]' : 'text-[14.5px]'}`} style={color ? { color } : null} selectable>
        {valor}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: espacios.m, gap: espacios.m },
  separador: { borderBottomWidth: 1, borderBottomColor: neutros.linea },
});
