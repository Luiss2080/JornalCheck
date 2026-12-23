/** Ubicación de la marca con expo-location (GPS en el teléfono, geolocalización del navegador en web). */
import * as Location from 'expo-location';

export type Ubicacion =
  | { estado: 'buscando' }
  | { estado: 'ok'; lat: number; lon: number; precision: number | null }
  | { estado: 'denegada' }
  | { estado: 'error'; mensaje: string };

const ESPERA_MS = 15000;

export async function obtenerUbicacion(): Promise<Ubicacion> {
  try {
    const permiso = await Location.requestForegroundPermissionsAsync();
    if (permiso.status !== 'granted') return { estado: 'denegada' };
    const posicion = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise<null>((resolver) => setTimeout(() => resolver(null), ESPERA_MS)),
    ]);
    if (!posicion) {
      const ultima = await Location.getLastKnownPositionAsync().catch(() => null);
      if (ultima) return { estado: 'ok', lat: ultima.coords.latitude, lon: ultima.coords.longitude, precision: ultima.coords.accuracy ?? null };
      return { estado: 'error', mensaje: 'No hay señal de GPS' };
    }
    return { estado: 'ok', lat: posicion.coords.latitude, lon: posicion.coords.longitude, precision: posicion.coords.accuracy ?? null };
  } catch (e) {
    console.warn(e);
    return { estado: 'error', mensaje: 'No se pudo obtener la ubicación' };
  }
}
