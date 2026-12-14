import { Image, StyleSheet } from 'react-native';

import { colores } from '../theme';

const ICONO = require('../../assets/images/icon.png');

/** Logo de la app (casco con check) con esquinas redondeadas y borde blanco. */
export function Logo({ tamano = 72 }: { tamano?: number }) {
  return (
    <Image
      source={ICONO}
      accessibilityLabel="Logo de JornalCheck"
      style={[estilos.imagen, { width: tamano, height: tamano, borderRadius: tamano * 0.26 }]}
    />
  );
}

const estilos = StyleSheet.create({
  imagen: {
    borderWidth: 3,
    borderColor: colores.blanco,
    shadowColor: colores.secundario,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
