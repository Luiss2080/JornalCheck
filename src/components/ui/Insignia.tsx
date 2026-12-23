import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { fuentes, radios } from '../../ui/tokens';
import { Text } from '../Texto';

const TONOS = {
  marca: { fondo: colores.crema, borde: colores.claro, texto: colores.secundario },
  exito: { fondo: '#DCFCE7', borde: '#BBF7D0', texto: '#15803D' },
  peligro: { fondo: '#FEE2E2', borde: '#FECACA', texto: '#B91C1C' },
  neutro: { fondo: '#F1F5F9', borde: '#E2E8F0', texto: '#475569' },
  oscuro: { fondo: colores.oscuro, borde: colores.oscuro, texto: colores.blanco },
} as const;

type Props = { texto: string; tono?: keyof typeof TONOS; icono?: keyof typeof Ionicons.glyphMap };

/** Etiqueta en píldora para estados (Presente, Cerrada, Sin ubicación…). */
export function Insignia({ texto, tono = 'marca', icono }: Props) {
  const t = TONOS[tono];
  return (
    <View style={[estilos.caja, { backgroundColor: t.fondo, borderColor: t.borde }]}>
      {icono ? <Ionicons name={icono} size={13} color={t.texto} /> : null}
      <Text style={[estilos.texto, { color: t.texto }]} numberOfLines={1}>
        {texto}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radios.pildora, borderWidth: 1, alignSelf: 'flex-start' },
  texto: { fontSize: 12, fontFamily: fuentes.extra },
});
