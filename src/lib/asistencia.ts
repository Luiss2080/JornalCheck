/** Reglas de la asistencia con foto y ubicación (HU-01, HU-02). Funciones puras. */
import { HORAS_JORNADA } from './pago';

export type Evidencia = {
  /** Hora local HH:MM de la marca. */
  hora?: string | null;
  /** Foto de la cuadrilla (archivo en el teléfono o data URL en el navegador). */
  foto_uri?: string | null;
  lat?: number | null;
  lon?: number | null;
  /** Precisión del GPS en metros. */
  precision_m?: number | null;
  /** Usuario que marcó. */
  marcado_por?: string | null;
};

export const MENSAJE_DOBLE = 'No se marca dos veces el mismo día';
export const MENSAJE_SIN_UBICACION = 'Sin permiso se marca indicando que no hay ubicación';
export const HORAS_MAX = 16;

/** RP-01: separa las marcas nuevas de las de trabajadores que ya tienen marca ese día. */
export function separarMarcas<T extends { trabajador_id: number }>(yaMarcados: number[], marcas: T[]): { nuevas: T[]; omitidos: number[] } {
  const marcados = new Set(yaMarcados);
  const vistos = new Set<number>();
  const nuevas: T[] = [];
  const omitidos: number[] = [];
  for (const m of marcas) {
    if (marcados.has(m.trabajador_id) || vistos.has(m.trabajador_id)) omitidos.push(m.trabajador_id);
    else nuevas.push(m);
    vistos.add(m.trabajador_id);
  }
  return { nuevas, omitidos };
}

/** Horas sugeridas por estado: presente 8, medio día 4, falta 0. */
export function horasPorEstado(estado: string): number {
  if (estado === 'presente') return HORAS_JORNADA;
  if (estado === 'medio_dia') return HORAS_JORNADA / 2;
  return 0;
}

/** Limita las horas de un presente entre la jornada y el máximo diario. */
export function ajustarHoras(horas: number, delta: number): number {
  return Math.min(HORAS_MAX, Math.max(HORAS_JORNADA, horas + delta));
}

export type DatosMarcado = {
  seleccionados: number;
  foto: string | null;
  /** El usuario aceptó marcar sin foto porque la cámara no está disponible. */
  sinFotoAceptado?: boolean;
};

/** Validación antes de guardar: al menos un trabajador y la foto de la cuadrilla (o la excepción aceptada). */
export function validarMarcado({ seleccionados, foto, sinFotoAceptado }: DatosMarcado): string | null {
  if (seleccionados <= 0) return 'Elegí al menos un trabajador sin marcar';
  if (!foto && !sinFotoAceptado) return 'Tomá la foto de la cuadrilla para marcar';
  return null;
}

/** HH:MM local. */
export function horaActual(fecha: Date = new Date()): string {
  return `${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

/** «-17.78330, -63.18210 · ±12 m» o el aviso de RP-02. */
export function textoUbicacion(lat: number | null | undefined, lon: number | null | undefined, precision?: number | null): string {
  if (lat == null || lon == null) return 'Sin ubicación (permiso denegado o sin señal)';
  const base = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  return precision != null ? `${base} · ±${Math.round(precision)} m` : base;
}

/** Enlace a un mapa abierto con el punto de la marca. */
export function enlaceMapa(lat: number, lon: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=18/${lat.toFixed(5)}/${lon.toFixed(5)}`;
}
