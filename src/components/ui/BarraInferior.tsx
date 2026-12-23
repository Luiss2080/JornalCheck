import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../../auth';
import { colores } from '../../theme';
import { degradados } from '../../ui/tokens';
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
        className="flex-1 items-center justify-center gap-[3px]" style={estilos.item}
      >
        <Ionicons name={esActiva ? i.iconoActivo : i.icono} size={24} color={esActiva ? colores.primario : '#CBD5E1'} />
        <Text className={`text-[12px] ${esActiva ? 'text-primario font-extra' : 'font-media text-[#CBD5E1]'}`} numberOfLines={1}>
          {i.titulo}
        </Text>
      </Pressable>
    );
  };

  return (
    <View className="w-full max-w-[560px] self-center" style={estilos.contenedor} accessibilityRole="tablist">
      <View className="absolute left-0 right-0 bottom-0 rounded-[28px] bg-tinta" style={estilos.fondo}>
        <FondoDegradado colores={degradados.oscuro} radio={28} direccion="vertical" />
      </View>
      <View className="flex-1 flex-row items-end px-[6px]">
        {izquierda.map(item)}
        <Pulsa accessibilityLabel="Marcar asistencia" accessibilityState={{ selected: activa === 'asistencia' }} onPress={() => activa !== 'asistencia' && router.navigate('/asistencia')} className="flex-[1.15] items-center justify-end pb-[9px] gap-[3px]" style={estilos.centro}>
          <View className="w-[62px] h-[62px] rounded-[31px] items-center justify-center border-[4px] border-fondo-claro dark:border-noche-fondo bg-primario" style={estilos.boton}>
            <FondoDegradado colores={degradados.icono} radio={31} />
            <Ionicons name="camera" size={28} color={colores.blanco} />
          </View>
          <Text className="text-[12px] text-primario font-extra">Asistencia</Text>
        </Pulsa>
        {derecha.map(item)}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { height: ALTO_TOTAL_BARRA },
  fondo: { height: ALTO_BARRA, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  item: { height: ALTO_BARRA },
  centro: { height: ALTO_TOTAL_BARRA },
  boton: { shadowColor: colores.secundario, shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 12 },
});
