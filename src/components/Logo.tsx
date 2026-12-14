import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { colores, degradadoMarca } from '../theme';

/** Logo provisional dibujado en código (casco + check). Se puede cambiar por assets/images/icon.png. */
export function Logo({ tamano = 72 }: { tamano?: number }) {
  return (
    <LinearGradient
      colors={degradadoMarca}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={[estilos.caja, { width: tamano, height: tamano, borderRadius: tamano * 0.28 }]}
      accessibilityLabel="Logo de JornalCheck"
    >
      <Ionicons name="construct" size={tamano * 0.5} color={colores.blanco} />
    </LinearGradient>
  );
}

const estilos = StyleSheet.create({
  caja: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colores.blanco,
    shadowColor: colores.secundario,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
