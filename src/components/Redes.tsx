import { Ionicons } from '@expo/vector-icons';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { REDES, colores } from '../theme';
import { Text } from './Texto';

/** Fila «Síguenos en redes» con íconos redondos. Abre el perfil si está configurado en el tema. */
export function Redes() {
  async function abrir(etiqueta: string, url: string | null) {
    if (!url) return Alert.alert(etiqueta, 'Nuestro perfil todavía no está disponible. ¡Pronto!');
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('No se pudo abrir el enlace');
    }
  }

  return (
    <View style={estilos.caja}>
      <Text style={estilos.titulo}>SÍGUENOS EN REDES</Text>
      <View style={estilos.fila}>
        {REDES.map((r) => (
          <Pressable
            key={r.clave}
            accessibilityRole="link"
            accessibilityLabel={r.etiqueta}
            onPress={() => abrir(r.etiqueta, r.url)}
            style={({ pressed }) => [estilos.boton, pressed && { backgroundColor: colores.crema }]}
          >
            <Ionicons name={r.icono} size={20} color={colores.secundario} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { alignItems: 'center', gap: 8 },
  titulo: { fontSize: 11, fontFamily: 'Nunito_700Bold', color: colores.textoSuave, letterSpacing: 0.8 },
  fila: { flexDirection: 'row', gap: 12 },
  boton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
