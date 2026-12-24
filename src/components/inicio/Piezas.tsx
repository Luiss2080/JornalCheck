import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '../Texto';
import { IconoMarca, Pulsa } from '../ui';
import { useTema } from '../../ui/tema';

type Icono = keyof typeof Ionicons.glyphMap;

export function DatoChip({ icono, etiqueta, valor }: { icono: Icono; etiqueta: string; valor: string }) {
  const { c } = useTema();
  return (
    <View className="flex-1 flex-row items-center gap-[8px] bg-fondo-claro dark:bg-noche-fondo rounded-pildora py-[10px] px-[14px]" accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Ionicons name={icono} size={20} color={c.marca} />
      <View style={{ flexShrink: 1 }}>
        <Text className="text-[12px] text-gris dark:text-noche-gris" numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text className="text-[14.5px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
          {valor}
        </Text>
      </View>
    </View>
  );
}
export function Estadistica({ icono, valor, etiqueta, oscuro }: { icono: Icono; valor: string; etiqueta: string; oscuro?: boolean }) {
  return (
    <View className="flex-1 flex-row items-center gap-[12px]" accessible accessibilityLabel={`${valor} ${etiqueta}`}>
      <IconoMarca icono={icono} tamano={44} variante={oscuro ? 'oscuro' : 'marca'} />
      <View style={{ flexShrink: 1 }}>
        <Text className="text-[20px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
        <Text className="text-[13px] text-gris dark:text-noche-gris" numberOfLines={1}>
          {etiqueta}
        </Text>
      </View>
    </View>
  );
}
export function Atajo({ icono, texto, onPress }: { icono: Icono; texto: string; onPress: () => void }) {
  return (
    <Pulsa accessibilityLabel={texto} onPress={onPress} className="flex-1 items-center gap-[6px]">
      <IconoMarca icono={icono} tamano={42} variante="suave" />
      <Text className="text-[12.5px] font-negrita text-tinta dark:text-noche-tinta" numberOfLines={1}>
        {texto}
      </Text>
    </Pulsa>
  );
}
