import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { colores } from '../theme';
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
    <View className="flex-row items-center bg-fondo-claro rounded-pildora p-[5px]">
      <Pressable accessibilityRole="button" accessibilityLabel="Anterior" onPress={onAnterior} className="w-[44px] h-[44px] rounded-[22px] bg-white items-center justify-center" hitSlop={6}>
        <Ionicons name="chevron-back" size={22} color={colores.secundario} />
      </Pressable>
      <View className="flex-1 items-center px-[8px]" accessibilityLiveRegion="polite">
        <Text className="text-[15.5px] font-extra text-tinta" numberOfLines={1}>
          {titulo}
        </Text>
        {detalle ? <Text className="text-[12px] text-gris">{detalle}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Siguiente"
        accessibilityState={{ disabled: !!sinSiguiente }}
        disabled={sinSiguiente}
        onPress={onSiguiente}
        className="w-[44px] h-[44px] rounded-[22px] bg-white items-center justify-center" style={sinSiguiente && { opacity: 0.35 }}
        hitSlop={6}
      >
        <Ionicons name="chevron-forward" size={22} color={colores.secundario} />
      </Pressable>
    </View>
  );
}
