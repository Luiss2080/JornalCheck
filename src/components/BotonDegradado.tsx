import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores, degradadoMarca, radios, sombra } from '../theme';
import { Text } from './Texto';

type Props = {
  titulo: string;
  onPress: () => void;
  icono?: keyof typeof Ionicons.glyphMap;
  cargando?: boolean;
  deshabilitado?: boolean;
  estilo?: StyleProp<ViewStyle>;
};

/** Botón principal grande (48 px o más) con el degradado de la marca. */
export function BotonDegradado({ titulo, onPress, icono, cargando, deshabilitado, estilo }: Props) {
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      disabled={inactivo}
      onPress={onPress}
      style={({ pressed }) => [estilos.contenedor, sombra, pressed && estilos.presionado, inactivo && estilos.inactivo, estilo]}
    >
      <LinearGradient
        colors={degradadoMarca}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={estilos.degradado}
      >
        {cargando ? (
          <ActivityIndicator color={colores.blanco} />
        ) : (
          <View style={estilos.fila}>
            {icono ? <Ionicons name={icono} size={22} color={colores.blanco} /> : null}
            <Text style={estilos.texto}>{titulo}</Text>
            <Ionicons name="chevron-forward" size={20} color={colores.blanco} />
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contenedor: { borderRadius: radios.boton, overflow: 'hidden', shadowColor: colores.secundario, shadowOpacity: 0.3 },
  degradado: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  texto: { color: colores.blanco, fontSize: 18, fontFamily: 'Nunito_700Bold' },
  presionado: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  inactivo: { opacity: 0.55 },
});
