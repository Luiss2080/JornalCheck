import { Ionicons } from '@expo/vector-icons';
import { Switch, View } from 'react-native';

import { colores } from '../../theme';
import { neutros } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';

/** Fila con ícono, texto y un interruptor (preferencias). */
export function Interruptor({ icono, texto, detalle, valor, onCambiar }: { icono: keyof typeof Ionicons.glyphMap; texto: string; detalle?: string; valor: boolean; onCambiar: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center gap-[12px] min-h-[60px] py-[8px]">
      <IconoMarca icono={icono} tamano={44} variante={valor ? 'marca' : 'suave'} />
      <View style={{ flex: 1 }}>
        <Text className="text-[15.5px] font-extra text-tinta">{texto}</Text>
        {detalle ? <Text className="text-[13px] text-gris mt-[1px]">{detalle}</Text> : null}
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
