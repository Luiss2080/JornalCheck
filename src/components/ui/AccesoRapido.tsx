import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { sombra } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { Pulsa } from './Pulsa';

type Props = {
  icono: keyof typeof Ionicons.glyphMap;
  titulo: string;
  detalle?: string;
  onPress: () => void;
};

/** Tarjeta cuadrada con ícono de marca, título y detalle corto (equivale a `AccesoRapido`). */
export function AccesoRapido({ icono, titulo, detalle, onPress }: Props) {
  return (
    <Pulsa onPress={onPress} accessibilityLabel={detalle ? `${titulo}, ${detalle}` : titulo} className="flex-1 min-h-[120px] bg-white rounded-tarjeta items-center justify-center py-[12px] px-[4px]" style={estilos.tarjeta}>
      <IconoMarca icono={icono} tamano={52} />
      <Text className="mt-[8px] text-[15px] font-extra text-tinta text-center" numberOfLines={1}>
        {titulo}
      </Text>
      {detalle ? (
        <Text className="text-[12.5px] text-gris text-center" numberOfLines={1}>
          {detalle}
        </Text>
      ) : null}
    </Pulsa>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { ...sombra },
});
