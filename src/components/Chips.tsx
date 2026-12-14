import { Pressable, StyleSheet, View } from 'react-native';

import { colores, radios } from '../theme';
import { Text } from './Texto';

type Opcion<T> = { valor: T; etiqueta: string };

/** Selector de una opción con botones tipo píldora (48 px de alto, accesible). */
export function Chips<T extends string | number>({
  opciones,
  valor,
  onCambio,
}: {
  opciones: Opcion<T>[];
  valor: T | null;
  onCambio: (valor: T) => void;
}) {
  return (
    <View style={estilos.fila}>
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <Pressable
            key={String(o.valor)}
            accessibilityRole="radio"
            accessibilityLabel={o.etiqueta}
            accessibilityState={{ selected: activa }}
            onPress={() => onCambio(o.valor)}
            style={[estilos.chip, activa && estilos.activa]}
          >
            <Text style={[estilos.texto, activa && estilos.textoActivo]}>{o.etiqueta}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radios.pill,
    backgroundColor: colores.superficieSuave,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activa: { backgroundColor: colores.crema, borderColor: colores.primario },
  texto: { color: colores.textoSuave, fontFamily: 'Nunito_600SemiBold' },
  textoActivo: { color: colores.secundario, fontFamily: 'Nunito_800ExtraBold' },
});
