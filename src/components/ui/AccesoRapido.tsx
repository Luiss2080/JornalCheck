import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';

import { espacios, fuentes, neutros, radios, sombra } from '../../ui/tokens';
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
    <Pulsa onPress={onPress} accessibilityLabel={detalle ? `${titulo}, ${detalle}` : titulo} style={estilos.tarjeta}>
      <IconoMarca icono={icono} tamano={52} />
      <Text style={estilos.titulo} numberOfLines={1}>
        {titulo}
      </Text>
      {detalle ? (
        <Text style={estilos.detalle} numberOfLines={1}>
          {detalle}
        </Text>
      ) : null}
    </Pulsa>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    flex: 1,
    minHeight: 120,
    backgroundColor: neutros.blanco,
    borderRadius: radios.tarjeta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: espacios.m,
    paddingHorizontal: espacios.xs,
    ...sombra,
  },
  titulo: { marginTop: espacios.s, fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'center' },
  detalle: { fontSize: 12.5, color: neutros.gris, textAlign: 'center' },
});
