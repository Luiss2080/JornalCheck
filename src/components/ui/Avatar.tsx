import { Image, View } from 'react-native';

import { colores } from '../../theme';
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
      className={`items-center justify-center overflow-hidden ${borde ? 'border-[2.5px] border-[rgba(255,255,255,0.85)]' : ''}`} style={{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: color }}
    >
      {foto ? (
        <Image source={{ uri: foto }} style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />
      ) : (
        <Text className="text-white font-extra" style={{ fontSize: Math.round(tamano * 0.43) }}>{inicial}</Text>
      )}
    </View>
  );
}
