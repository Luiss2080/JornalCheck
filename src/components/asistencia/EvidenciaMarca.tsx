import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '../Texto';
import { Hoja, TituloSeccion } from '../ui';
import { horaActual, MENSAJE_SIN_UBICACION, textoUbicacion } from '../../lib/asistencia';
import type { Ubicacion } from '../../lib/ubicacion';
import { colores } from '../../theme';
import { imagenes } from '../../ui/imagenes';
import { useTema } from '../../ui/tema';
import { espacios, radios } from '../../ui/tokens';

type Props = {
  foto: string | null;
  sinFoto: boolean;
  error: string | null;
  ubicacion: Ubicacion;
  onCamara: () => void;
  onUsarCamara: () => void;
  onReintentarUbicacion: () => void;
};

/** Foto de la cuadrilla, ubicación y hora que acompañan a la marca de asistencia. */
export function EvidenciaMarca({ foto, sinFoto, error, ubicacion, onCamara, onUsarCamara, onReintentarUbicacion }: Props) {
  const { c } = useTema();
  return (
    <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
      <TituloSeccion titulo="Evidencia de la marca" subtitulo="Foto de la cuadrilla, hora y ubicación" />
      {foto ? (
        <View>
          <Image source={{ uri: foto }} style={estilos.foto} resizeMode="cover" accessibilityLabel="Foto de la cuadrilla" />
          <Pressable accessibilityRole="button" onPress={onCamara} className="absolute right-[10px] bottom-[10px] flex-row items-center gap-[6px] bg-[rgba(15,23,42,0.75)] rounded-pildora px-[12px] py-[8px]">
            <Ionicons name="camera-reverse" size={16} color={colores.blanco} />
            <Text className="text-white font-extra text-[13px]">Repetir foto</Text>
          </Pressable>
        </View>
      ) : sinFoto ? (
        <View className="flex-row items-center gap-[8px] bg-crema dark:bg-noche-crema rounded-campo p-[12px]">
          <Ionicons name="eye-off-outline" size={20} color={c.marca} />
          <Text className="flex-1 text-secundario dark:text-noche-marca font-negrita text-[13px]">Se marcará sin foto (cámara no disponible). Quedará señalado.</Text>
          <Pressable accessibilityRole="button" onPress={onUsarCamara} hitSlop={8}>
            <Text className="text-secundario dark:text-noche-marca font-extra text-[14px]">Usar cámara</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Tomar foto de la cuadrilla" onPress={onCamara} className="border-[1.5px] border-dashed border-claro rounded-boton bg-[#FFFBEB] dark:bg-noche-crema p-[12px] items-center gap-[8px]" style={error && !foto ? { borderColor: colores.peligro } : null}>
          <Image source={imagenes.ilustraciones.marcadoCamara} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
          <View className="flex-row items-center gap-[8px]">
            <Ionicons name="camera" size={20} color={c.marca} />
            <Text className="font-extra text-secundario dark:text-noche-marca text-[15px]">Tomar foto de la cuadrilla</Text>
          </View>
        </Pressable>
      )}
      <View className="flex-row items-center gap-[12px]">
        <View className="w-[36px] h-[36px] rounded-boton bg-crema dark:bg-noche-crema items-center justify-center" style={ubicacion.estado === 'ok' ? { backgroundColor: '#DCFCE7' } : null}>
          <Ionicons name={ubicacion.estado === 'ok' ? 'location' : 'location-outline'} size={18} color={ubicacion.estado === 'ok' ? colores.exito : colores.secundario} />
        </View>
        <View style={{ flex: 1 }}>
          <Text className="font-extra text-tinta dark:text-noche-tinta text-[14px]">
            {ubicacion.estado === 'buscando' ? 'Buscando ubicación…' : ubicacion.estado === 'ok' ? 'Ubicación lista' : ubicacion.estado === 'denegada' ? 'Sin permiso de ubicación' : 'Sin ubicación'}
          </Text>
          <Text className="text-gris dark:text-noche-gris text-[12.5px]">
            {ubicacion.estado === 'ok' ? textoUbicacion(ubicacion.lat, ubicacion.lon, ubicacion.precision) : ubicacion.estado === 'buscando' ? 'Esperando al GPS' : MENSAJE_SIN_UBICACION}
          </Text>
        </View>
        {ubicacion.estado !== 'ok' && ubicacion.estado !== 'buscando' ? (
          <Pressable accessibilityRole="button" onPress={onReintentarUbicacion} hitSlop={8}>
            <Text className="text-secundario dark:text-noche-marca font-extra text-[14px]">Reintentar</Text>
          </Pressable>
        ) : null}
      </View>
      <View className="flex-row items-center gap-[12px]">
        <View className="w-[36px] h-[36px] rounded-boton bg-crema dark:bg-noche-crema items-center justify-center">
          <Ionicons name="time-outline" size={18} color={c.marca} />
        </View>
        <Text className="font-extra text-tinta dark:text-noche-tinta text-[14px]" style={{ flex: 1 }}>Hora de la marca: {horaActual()}</Text>
      </View>
      {error ? (
        <View className="flex-row items-center gap-[6px] bg-peligro-claro dark:bg-noche-peligro-claro rounded-campo p-[10px]" accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={colores.peligro} />
          <Text className="flex-1 text-peligro dark:text-noche-peligro font-negrita text-[13px]">{error}</Text>
        </View>
      ) : null}
    </Hoja>
  );
}

const estilos = StyleSheet.create({
  ilustracion: { width: '100%', height: 130 },
  foto: { width: '100%', height: 200, borderRadius: radios.boton, backgroundColor: 'rgba(148,163,184,0.18)' },
});
