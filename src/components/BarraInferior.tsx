import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colores, degradadoBarra, degradadoMarca } from '../theme';
import { Text } from './Texto';

type Ruta = '/trabajadores' | '/planilla' | '/ajustes';

type Item = {
  clave: string;
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  iconoActivo: keyof typeof Ionicons.glyphMap;
  ruta?: Ruta;
};

const IZQUIERDA: Item[] = [
  { clave: 'inicio', titulo: 'Inicio', icono: 'home-outline', iconoActivo: 'home' },
  { clave: 'trabajadores', titulo: 'Personal', icono: 'people-outline', iconoActivo: 'people', ruta: '/trabajadores' },
];
const DERECHA: Item[] = [
  { clave: 'planilla', titulo: 'Planilla', icono: 'document-text-outline', iconoActivo: 'document-text', ruta: '/planilla' },
  { clave: 'ajustes', titulo: 'Ajustes', icono: 'settings-outline', iconoActivo: 'settings', ruta: '/ajustes' },
];

/** Alto de la barra y cuánto sobresale el botón central. */
export const ALTO_BARRA = 66;
const SOBRESALE = 26;

/** Barra inferior oscura con botón central elevado para marcar la asistencia. */
export function BarraInferior({ activa }: { activa: string }) {
  const item = (i: Item) => {
    const esActiva = i.clave === activa;
    return (
      <Pressable
        key={i.clave}
        accessibilityRole="tab"
        accessibilityLabel={i.titulo}
        accessibilityState={{ selected: esActiva }}
        onPress={() => {
          if (!esActiva && i.ruta) router.push(i.ruta);
        }}
        style={estilos.item}
      >
        <Ionicons name={esActiva ? i.iconoActivo : i.icono} size={24} color={esActiva ? colores.primario : '#cbd5e1'} />
        <Text style={[estilos.titulo, esActiva && estilos.tituloActivo]}>{i.titulo}</Text>
        <View style={[estilos.punto, esActiva && estilos.puntoActivo]} />
      </Pressable>
    );
  };

  return (
    <View style={estilos.contenedor}>
      <LinearGradient colors={degradadoBarra} style={estilos.fondo} />
      <View style={estilos.fila}>
        {IZQUIERDA.map(item)}
        <Pressable accessibilityRole="button" accessibilityLabel="Marcar asistencia" onPress={() => router.push('/asistencia')} style={estilos.centro}>
          <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.boton}>
            <Ionicons name="checkmark-done" size={30} color={colores.blanco} />
          </LinearGradient>
          <Text style={[estilos.titulo, estilos.tituloActivo]}>Asistencia</Text>
        </Pressable>
        {DERECHA.map(item)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { marginHorizontal: 12, height: ALTO_BARRA + SOBRESALE },
  fondo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: ALTO_BARRA,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fila: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 6 },
  item: { flex: 1, height: ALTO_BARRA, alignItems: 'center', justifyContent: 'center', gap: 2 },
  centro: { flex: 1.15, height: ALTO_BARRA + SOBRESALE, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9, gap: 3 },
  boton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colores.fondo,
    shadowColor: colores.secundario,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  titulo: { fontSize: 12, fontFamily: 'Nunito_600SemiBold', color: '#cbd5e1' },
  tituloActivo: { color: colores.primario },
  punto: { width: 22, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  puntoActivo: { backgroundColor: colores.primario },
});
