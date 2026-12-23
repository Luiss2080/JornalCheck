import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../../auth';
import { colores } from '../../theme';
import { degradados, fuentes } from '../../ui/tokens';
import { Text } from '../Texto';
import { FondoDegradado } from './FondoDegradado';
import { Pulsa } from './Pulsa';

type Item = { clave: string; titulo: string; icono: keyof typeof Ionicons.glyphMap; iconoActivo: keyof typeof Ionicons.glyphMap; ruta: Href };

const INICIO: Item = { clave: 'inicio', titulo: 'Inicio', icono: 'home-outline', iconoActivo: 'home', ruta: '/' };
const PERSONAL: Item = { clave: 'trabajadores', titulo: 'Personal', icono: 'people-outline', iconoActivo: 'people', ruta: '/trabajadores' };
const PLANILLA: Item = { clave: 'planilla', titulo: 'Planilla', icono: 'document-text-outline', iconoActivo: 'document-text', ruta: '/planilla' };
const ADELANTOS: Item = { clave: 'adelantos', titulo: 'Adelantos', icono: 'cash-outline', iconoActivo: 'cash', ruta: '/adelantos' };
const AJUSTES: Item = { clave: 'ajustes', titulo: 'Ajustes', icono: 'settings-outline', iconoActivo: 'settings', ruta: '/ajustes' };

/** Alto de la barra y cuánto sobresale el botón central. */
const ALTO_BARRA = 66;
const SOBRESALE = 26;
export const ALTO_TOTAL_BARRA = ALTO_BARRA + SOBRESALE;

/** Barra inferior oscura con botón central elevado para marcar asistencia (como «Pagar» en CrucePass). */
export function BarraInferior({ activa }: { activa: string }) {
  const { puede } = useSesion();
  const izquierda = [INICIO, PERSONAL];
  const derecha = [puede('ver_planilla') ? PLANILLA : ADELANTOS, AJUSTES];

  const item = (i: Item) => {
    const esActiva = i.clave === activa;
    return (
      <Pressable
        key={i.clave}
        accessibilityRole="tab"
        accessibilityLabel={i.titulo}
        accessibilityState={{ selected: esActiva }}
        onPress={() => {
          if (!esActiva) router.navigate(i.ruta);
        }}
        style={estilos.item}
      >
        <Ionicons name={esActiva ? i.iconoActivo : i.icono} size={24} color={esActiva ? colores.primario : '#CBD5E1'} />
        <Text style={[estilos.titulo, esActiva && estilos.tituloActivo]} numberOfLines={1}>
          {i.titulo}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={estilos.contenedor} accessibilityRole="tablist">
      <View style={estilos.fondo}>
        <FondoDegradado colores={degradados.oscuro} radio={28} direccion="vertical" />
      </View>
      <View style={estilos.fila}>
        {izquierda.map(item)}
        <Pulsa accessibilityLabel="Marcar asistencia" accessibilityState={{ selected: activa === 'asistencia' }} onPress={() => activa !== 'asistencia' && router.navigate('/asistencia')} style={estilos.centro}>
          <View style={estilos.boton}>
            <FondoDegradado colores={degradados.icono} radio={31} />
            <Ionicons name="camera" size={28} color={colores.blanco} />
          </View>
          <Text style={[estilos.titulo, estilos.tituloActivo]}>Asistencia</Text>
        </Pulsa>
        {derecha.map(item)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { height: ALTO_TOTAL_BARRA, width: '100%', maxWidth: 560, alignSelf: 'center' },
  fondo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: ALTO_BARRA,
    borderRadius: 28,
    backgroundColor: colores.oscuro,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  fila: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 6 },
  item: { flex: 1, height: ALTO_BARRA, alignItems: 'center', justifyContent: 'center', gap: 3 },
  centro: { flex: 1.15, height: ALTO_TOTAL_BARRA, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9, gap: 3 },
  boton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#F1F4F7',
    backgroundColor: colores.primario,
    shadowColor: colores.secundario,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  titulo: { fontSize: 12, fontFamily: fuentes.media, color: '#CBD5E1' },
  tituloActivo: { color: colores.primario, fontFamily: fuentes.extra },
});
