import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { colores } from '../../theme';
import { useTema } from '../../ui/tema';
import { Text } from '../Texto';

const TONOS = {
  marca: { fondo: colores.crema, borde: colores.claro, texto: colores.secundario },
  exito: { fondo: '#DCFCE7', borde: '#BBF7D0', texto: '#15803D' },
  peligro: { fondo: '#FEE2E2', borde: '#FECACA', texto: '#B91C1C' },
  neutro: { fondo: '#F1F5F9', borde: '#E2E8F0', texto: '#475569' },
  oscuro: { fondo: colores.oscuro, borde: colores.oscuro, texto: colores.blanco },
} as const;

/** Los mismos tonos para el tema oscuro: fondo apagado y texto claro. */
const TONOS_NOCHE: Record<keyof typeof TONOS, { fondo: string; borde: string; texto: string }> = {
  marca: { fondo: '#3A2A12', borde: '#6B4A12', texto: '#FBBF24' },
  exito: { fondo: '#0F2E1D', borde: '#1F5134', texto: '#4ADE80' },
  peligro: { fondo: '#3B1717', borde: '#6B2323', texto: '#F87171' },
  neutro: { fondo: '#22304A', borde: '#2E3B52', texto: '#CBD5E1' },
  oscuro: { fondo: '#F1F5F9', borde: '#F1F5F9', texto: '#0F172A' },
};

type Props = { texto: string; tono?: keyof typeof TONOS; icono?: keyof typeof Ionicons.glyphMap };

/** Etiqueta en píldora para estados (Presente, Cerrada, Sin ubicación…). */
export function Insignia({ texto, tono = 'marca', icono }: Props) {
  const { oscuro } = useTema();
  const t = (oscuro ? TONOS_NOCHE : TONOS)[tono];
  return (
    <View className="flex-row items-center gap-[4px] px-[10px] py-[4px] rounded-pildora border self-start" style={{ backgroundColor: t.fondo, borderColor: t.borde }}>
      {icono ? <Ionicons name={icono} size={13} color={t.texto} /> : null}
      <Text className="text-[12px] font-extra" style={{ color: t.texto }} numberOfLines={1}>
        {texto}
      </Text>
    </View>
  );
}
