import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../theme';
import { imagenes } from '../ui/imagenes';
import { degradados, espacios, fuentes } from '../ui/tokens';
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
      <View style={estilos.raiz}>
        {!permiso ? (
          <ActivityIndicator color={colores.blanco} style={{ flex: 1 }} />
        ) : sinPermiso ? (
          <View style={[estilos.permiso, { paddingTop: top + espacios.xl }]}>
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
              <Pressable accessibilityRole="button" onPress={onCerrar} style={estilos.cancelar}>
                <Text style={estilos.cancelarTexto}>Cancelar</Text>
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
            <View style={[estilos.arriba, { paddingTop: top + espacios.m }]}>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar cámara" onPress={onCerrar} style={estilos.redondo}>
                <Ionicons name="close" size={24} color={colores.blanco} />
              </Pressable>
              <View style={estilos.guia}>
                <Text style={estilos.guiaTexto}>Que se vea toda la cuadrilla y la obra</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Cambiar de cámara" onPress={() => setLado((l) => (l === 'back' ? 'front' : 'back'))} style={estilos.redondo}>
                <Ionicons name="camera-reverse" size={24} color={colores.blanco} />
              </Pressable>
            </View>
            <View style={[estilos.abajo, { paddingBottom: bottom + espacios.xl }]}>
              {error ? (
                <View style={{ gap: espacios.s, alignItems: 'center' }}>
                  <Text style={estilos.error}>{error}</Text>
                  <BotonDegradado texto="Marcar sin foto" icono="eye-off-outline" variante="contorno" onPress={onSinFoto} />
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tomar foto"
                  accessibilityState={{ disabled: !lista || tomando }}
                  disabled={!lista || tomando}
                  onPress={disparar}
                  style={estilos.disparador}
                >
                  <View style={estilos.disparadorInterior}>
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
  raiz: { flex: 1, backgroundColor: colores.oscuro },
  permiso: { flex: 1, padding: espacios.l, justifyContent: 'center' },
  ilustracion: { width: '100%', height: 170 },
  cancelar: { alignItems: 'center', padding: espacios.m },
  cancelarTexto: { color: colores.secundario, fontFamily: fuentes.extra, fontSize: 15 },
  arriba: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: espacios.l },
  redondo: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(15,23,42,0.6)', alignItems: 'center', justifyContent: 'center' },
  guia: { flex: 1, marginHorizontal: espacios.s, backgroundColor: 'rgba(15,23,42,0.6)', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  guiaTexto: { color: colores.blanco, textAlign: 'center', fontFamily: fuentes.negrita, fontSize: 13 },
  abajo: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: espacios.xl },
  disparador: { width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: colores.blanco, alignItems: 'center', justifyContent: 'center' },
  disparadorInterior: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  error: { color: colores.blanco, fontFamily: fuentes.negrita, textAlign: 'center', backgroundColor: 'rgba(220,38,38,0.85)', padding: 10, borderRadius: 12 },
});

