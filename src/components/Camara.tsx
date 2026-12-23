import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../theme';
import { imagenes } from '../ui/imagenes';
import { degradados, espacios } from '../ui/tokens';
import { Text } from './Texto';
import { BotonDegradado, FondoDegradado, Hoja, TituloSeccion } from './ui';

type Props = {
  visible: boolean;
  /** Recibe el uri de la foto tomada (archivo temporal en el teléfono o data URL en el navegador). */
  onFoto: (uri: string) => void;
  onCerrar: () => void;
  /** Sin cámara o sin permiso: el usuario elige marcar sin foto (queda señalado). */
  onSinFoto: () => void;
};

/**
 * Cámara a pantalla completa para la foto de la cuadrilla (HU-02).
 * En el teléfono usa la cámara trasera; en el navegador, la cámara que permita el navegador.
 */
export function Camara({ visible, onFoto, onCerrar, onSinFoto }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const camara = useRef<CameraView>(null);
  const [lado, setLado] = useState<CameraType>('back');
  const [lista, setLista] = useState(false);
  const [tomando, setTomando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function disparar() {
    if (!camara.current || tomando) return;
    setTomando(true);
    setError(null);
    try {
      const foto = await camara.current.takePictureAsync(Platform.OS === 'web' ? { quality: 0.6, scale: 0.5 } : { quality: 0.5 });
      if (foto?.uri) onFoto(foto.uri);
    } catch (e) {
      console.error(e);
      setError('No se pudo tomar la foto. Intenta de nuevo');
    } finally {
      setTomando(false);
    }
  }

  const sinPermiso = permiso && !permiso.granted;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCerrar} onShow={() => setLista(false)}>
      <View className="flex-1 bg-tinta">
        {!permiso ? (
          <ActivityIndicator color={colores.blanco} style={{ flex: 1 }} />
        ) : sinPermiso ? (
          <View className="flex-1 p-[16px] justify-center" style={{ paddingTop: top + espacios.xl }}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
              <Image source={imagenes.ilustraciones.marcadoCamara} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
              <TituloSeccion titulo="Permitir la cámara" subtitulo="La foto de la cuadrilla evita asistencias falsas." />
              <BotonDegradado
                texto={permiso.canAskAgain ? 'Permitir cámara' : 'Abre los ajustes del teléfono'}
                icono="camera"
                onPress={() => void pedirPermiso()}
                deshabilitado={!permiso.canAskAgain}
              />
              <BotonDegradado texto="Marcar sin foto" icono="eye-off-outline" variante="contorno" onPress={onSinFoto} />
              <Pressable accessibilityRole="button" onPress={onCerrar} className="items-center p-[12px]">
                <Text className="text-secundario dark:text-noche-marca font-extra text-[15px]">Cancelar</Text>
              </Pressable>
            </Hoja>
          </View>
        ) : (
          <>
            <CameraView
              ref={camara}
              style={StyleSheet.absoluteFill}
              facing={lado}
              onCameraReady={() => setLista(true)}
              onMountError={() => setError('No hay una cámara disponible en este dispositivo')}
            />
            <View className="absolute top-0 left-0 right-0 flex-row items-center justify-between px-[16px]" style={{ paddingTop: top + espacios.m }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar cámara" onPress={onCerrar} className="w-[46px] h-[46px] rounded-[23px] bg-[rgba(15,23,42,0.6)] items-center justify-center">
                <Ionicons name="close" size={24} color={colores.blanco} />
              </Pressable>
              <View className="flex-1 mx-[8px] bg-[rgba(15,23,42,0.6)] rounded-pildora py-[8px] px-[12px]">
                <Text className="text-white text-center font-negrita text-[13px]">Que se vea toda la cuadrilla y la obra</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Cambiar de cámara" onPress={() => setLado((l) => (l === 'back' ? 'front' : 'back'))} className="w-[46px] h-[46px] rounded-[23px] bg-[rgba(15,23,42,0.6)] items-center justify-center">
                <Ionicons name="camera-reverse" size={24} color={colores.blanco} />
              </Pressable>
            </View>
            <View className="absolute left-0 right-0 bottom-0 items-center px-[20px]" style={{ paddingBottom: bottom + espacios.xl }}>
              {error ? (
                <View style={{ gap: espacios.s, alignItems: 'center' }}>
                  <Text className="text-white font-negrita text-center bg-[rgba(220,38,38,0.85)] p-[10px] rounded-[12px]">{error}</Text>
                  <BotonDegradado texto="Marcar sin foto" icono="eye-off-outline" variante="contorno" onPress={onSinFoto} />
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tomar foto"
                  accessibilityState={{ disabled: !lista || tomando }}
                  disabled={!lista || tomando}
                  onPress={disparar}
                  className="w-[84px] h-[84px] rounded-[42px] border-[5px] border-white dark:border-noche-superficie items-center justify-center"
                >
                  <View className="w-[62px] h-[62px] rounded-[31px] items-center justify-center">
                    <FondoDegradado colores={degradados.icono} radio={30} />
                    {tomando || !lista ? <ActivityIndicator color={colores.blanco} /> : <Ionicons name="camera" size={28} color={colores.blanco} />}
                  </View>
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  ilustracion: { width: '100%', height: 170 },
});

