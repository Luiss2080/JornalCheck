import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { colores, degradadoBarra } from '../theme';

type Item = {
  clave: string;
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  iconoActivo: keyof typeof Ionicons.glyphMap;
  /** Fase del roadmap en la que se construye la sección. */
  fase?: number;
  /** Ruta ya construida a la que navega. */
  ruta?: '/trabajadores';
};

const ITEMS: Item[] = [
  { clave: 'inicio', titulo: 'Inicio', icono: 'home-outline', iconoActivo: 'home' },
  { clave: 'obras', titulo: 'Obras', icono: 'business-outline', iconoActivo: 'business', fase: 2 },
  { clave: 'trabajadores', titulo: 'Personal', icono: 'people-outline', iconoActivo: 'people', ruta: '/trabajadores' },
  { clave: 'planilla', titulo: 'Planilla', icono: 'document-text-outline', iconoActivo: 'document-text', fase: 4 },
];

export function avisoProximamente(titulo: string, fase: number) {
  Alert.alert(titulo, `Esta sección se construye en la fase ${fase} del roadmap.`);
}

/** Barra inferior oscura de navegación. Las secciones sin construir avisan en lugar de navegar. */
export function BarraInferior({ activa }: { activa: string }) {
  return (
    <LinearGradient colors={degradadoBarra} style={estilos.barra}>
      {ITEMS.map((item) => {
        const esActiva = item.clave === activa;
        return (
          <Pressable
            key={item.clave}
            accessibilityRole="tab"
            accessibilityLabel={item.titulo}
            accessibilityState={{ selected: esActiva }}
            onPress={() => {
              if (esActiva) return;
              if (item.ruta) router.push(item.ruta);
              else if (item.fase) avisoProximamente(item.titulo, item.fase);
            }}
            style={estilos.item}
          >
            <Ionicons
              name={esActiva ? item.iconoActivo : item.icono}
              size={24}
              color={esActiva ? colores.primario : '#cbd5e1'}
            />
            <Text style={[estilos.titulo, esActiva && estilos.tituloActivo]}>{item.titulo}</Text>
            <View style={[estilos.punto, esActiva && estilos.puntoActivo]} />
          </Pressable>
        );
      })}
    </LinearGradient>
  );
}

const estilos = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    marginHorizontal: 12,
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  item: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  titulo: { fontSize: 12, fontWeight: '600', color: '#cbd5e1' },
  tituloActivo: { color: colores.primario },
  punto: { width: 22, height: 3, borderRadius: 2, backgroundColor: 'transparent' },
  puntoActivo: { backgroundColor: colores.primario },
});
