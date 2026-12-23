import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colores } from '../theme';
import { espacios, fuentes, neutros, radios } from '../ui/tokens';
import { Text } from './Texto';

type Props = {
  titulo: string;
  detalle?: string;
  onAnterior: () => void;
  onSiguiente: () => void;
  /** Deshabilita «siguiente» (por ejemplo, no se marca el futuro). */
  sinSiguiente?: boolean;
};

/** Navegador de día o semana en píldora: ‹ título › */
export function SelectorFecha({ titulo, detalle, onAnterior, onSiguiente, sinSiguiente }: Props) {
  return (
    <View style={estilos.caja}>
      <Pressable accessibilityRole="button" accessibilityLabel="Anterior" onPress={onAnterior} style={estilos.boton} hitSlop={6}>
        <Ionicons name="chevron-back" size={22} color={colores.secundario} />
      </Pressable>
      <View style={estilos.centro} accessibilityLiveRegion="polite">
        <Text style={estilos.titulo} numberOfLines={1}>
          {titulo}
        </Text>
        {detalle ? <Text style={estilos.detalle}>{detalle}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Siguiente"
        accessibilityState={{ disabled: !!sinSiguiente }}
        disabled={sinSiguiente}
        onPress={onSiguiente}
        style={[estilos.boton, sinSiguiente && { opacity: 0.35 }]}
        hitSlop={6}
      >
        <Ionicons name="chevron-forward" size={22} color={colores.secundario} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', backgroundColor: neutros.fondoClaro, borderRadius: radios.pildora, padding: 5 },
  boton: { width: 44, height: 44, borderRadius: 22, backgroundColor: neutros.blanco, alignItems: 'center', justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'center', paddingHorizontal: espacios.s },
  titulo: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12, color: neutros.gris },
});
