import type { SQLiteDatabase } from 'expo-sqlite';

import { insertarAviso } from './avisos';

/* ───────── Reportes de problemas ───────── */

export type EstadoReporte = 'abierto' | 'en_revision' | 'resuelto';
export const ESTADOS_REPORTE: Record<EstadoReporte, { texto: string; tono: 'marca' | 'neutro' | 'exito' }> = {
  abierto: { texto: 'Abierto', tono: 'marca' },
  en_revision: { texto: 'En revisión', tono: 'neutro' },
  resuelto: { texto: 'Resuelto', tono: 'exito' },
};
export const TEMAS_REPORTE = ['Asistencia', 'Adelantos', 'Planilla', 'Personal', 'La app', 'Otro'] as const;
/** Temas de una sugerencia (una idea para mejorar, no un problema). */
export const TEMAS_SUGERENCIA = ['Una idea', 'Una duda', 'La app'] as const;
export const DETALLE_MIN = 10;

export type Reporte = { id: number; tema: string; detalle: string; estado: EstadoReporte; respuesta: string | null; creado_por: string | null; creado_en: string; actualizado_en: string };

export function validarReporte(tema: string, detalle: string): { tema?: string; detalle?: string } {
  const e: { tema?: string; detalle?: string } = {};
  if (!tema) e.tema = 'Elige un tema';
  if (detalle.trim().length < DETALLE_MIN) e.detalle = `Cuenta qué pasó en al menos ${DETALLE_MIN} caracteres`;
  else if (detalle.trim().length > 500) e.detalle = 'Usa como máximo 500 caracteres';
  return e;
}

export async function crearReporte(db: SQLiteDatabase, datos: { tema: string; detalle: string; creadoPor?: string | null }): Promise<number> {
  const e = validarReporte(datos.tema, datos.detalle);
  if (e.tema || e.detalle) throw new Error(e.tema ?? e.detalle);
  const ahora = new Date().toISOString();
  const r = await db.runAsync(
    'INSERT INTO reportes (tema, detalle, creado_por, creado_en, actualizado_en) VALUES (?, ?, ?, ?, ?)',
    datos.tema,
    datos.detalle.trim(),
    datos.creadoPor ?? null,
    ahora,
    ahora,
  );
  return r.lastInsertRowId;
}

export function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
  return db.getAllAsync<Reporte>('SELECT id, tema, detalle, estado, respuesta, creado_por, creado_en, actualizado_en FROM reportes ORDER BY creado_en DESC, id DESC');
}

/** El contratista cambia el estado (y opcionalmente responde); queda un aviso para quien lo creó. */
export async function cambiarEstadoReporte(db: SQLiteDatabase, id: number, estado: EstadoReporte, respuesta?: string | null, ahora = new Date()): Promise<void> {
  if (!(estado in ESTADOS_REPORTE)) throw new Error('Estado no válido');
  const fila = await db.getFirstAsync<{ tema: string }>('SELECT tema FROM reportes WHERE id = ?', id);
  if (!fila) throw new Error('El reporte no existe');
  await db.runAsync(
    'UPDATE reportes SET estado = ?, respuesta = COALESCE(?, respuesta), actualizado_en = ? WHERE id = ?',
    estado,
    respuesta?.trim() || null,
    ahora.toISOString(),
    id,
  );
  await insertarAviso(
    db,
    {
      clave: `reporte:${id}:${estado}`,
      tipo: 'reporte',
      titulo: `Tu reporte pasó a «${ESTADOS_REPORTE[estado].texto}»`,
      mensaje: `${fila.tema}${respuesta?.trim() ? ` · ${respuesta.trim()}` : ''}`,
      ruta: '/reclamos',
    },
    ahora,
  );
}

/** Borra un reporte (solo quien gestiona la empresa). */
export async function borrarReporte(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
}
