import { Image, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { fuentes } from '../../ui/tokens';
import { Text } from '../Texto';

/** «color:#hex» → color; cualquier otro valor es el uri de una foto. */
export function leerAvatar(avatar: string | null | undefined): { color: string; foto: string | null } {
  if (avatar?.startsWith('color:')) return { color: avatar.slice(6), foto: null };
  if (avatar) return { color: colores.secundario, foto: avatar };
  return { color: colores.secundario, foto: null };
}

/** Foto de perfil o inicial sobre el color elegido, con borde blanco (cabeceras y Ajustes). */
export function Avatar({ nombre, avatar, tamano = 60, borde = true }: { nombre: string; avatar?: string | null; tamano?: number; borde?: boolean }) {
  const { color, foto } = leerAvatar(avatar);
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      accessibilityLabel={`Foto de ${nombre}`}
      style={[estilos.caja, { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: color }, borde && estilos.borde]}
    >
      {foto ? (
        <Image source={{ uri: foto }} style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />
      ) : (
        <Text style={[estilos.inicial, { fontSize: Math.round(tamano * 0.43) }]}>{inicial}</Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  borde: { borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.85)' },
  inicial: { color: colores.blanco, fontFamily: fuentes.extra },
});
