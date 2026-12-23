import { Ionicons } from '@expo/vector-icons';
import { Switch, View } from 'react-native';

import { colores } from '../../theme';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { useTema } from '../../ui/tema';

/** Fila con ícono, texto y un interruptor (preferencias). */
export function Interruptor({ icono, texto, detalle, valor, onCambiar }: { icono: keyof typeof Ionicons.glyphMap; texto: string; detalle?: string; valor: boolean; onCambiar: (v: boolean) => void }) {
  const { c } = useTema();
  return (
    <View className="flex-row items-center gap-[12px] min-h-[60px] py-[8px]">
      <IconoMarca icono={icono} tamano={44} variante={valor ? 'marca' : 'suave'} />
      <View style={{ flex: 1 }}>
        <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta">{texto}</Text>
        {detalle ? <Text className="text-[13px] text-gris dark:text-noche-gris mt-[1px]">{detalle}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={texto}
        value={valor}
        onValueChange={onCambiar}
        trackColor={{ false: c.linea, true: colores.claro }}
        thumbColor={valor ? colores.secundario : '#f8fafc'}
        {...({ activeThumbColor: colores.secundario } as object)}
      />
    </View>
  );
}
