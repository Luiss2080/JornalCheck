import type { SQLiteDatabase } from 'expo-sqlite';

import { COLUMNAS_TRABAJADOR, MENSAJE_CON_MOVIMIENTOS, type Trabajador, type TrabajadorFicha } from './comun';

/* ───────── Trabajadores ───────── */

/** Trabajadores activos (los que aparecen al marcar asistencia o anotar adelantos). */
export function listarTrabajadores(db: SQLiteDatabase): Promise<Trabajador[]> {
  return db.getAllAsync<Trabajador>(`SELECT ${COLUMNAS_TRABAJADOR} FROM trabajadores WHERE activo = 1 ORDER BY nombre COLLATE NOCASE`);
}

export function listarFichas(db: SQLiteDatabase): Promise<TrabajadorFicha[]> {
  return db.getAllAsync<TrabajadorFicha>(
    `SELECT t.id, t.nombre, t.telefono, t.documento, t.jornal_diario, t.activo, t.cuadrilla_id, t.oficio, c.nombre AS cuadrilla
     FROM trabajadores t LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id
     ORDER BY t.activo DESC, t.nombre COLLATE NOCASE`,
  );
}

export function obtenerFicha(db: SQLiteDatabase, id: number): Promise<TrabajadorFicha | null> {
  return db.getFirstAsync<TrabajadorFicha>(
    `SELECT t.id, t.nombre, t.telefono, t.documento, t.jornal_diario, t.activo, t.cuadrilla_id, t.oficio, t.consentimiento_en, t.anonimizado, c.nombre AS cuadrilla
     FROM trabajadores t LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id WHERE t.id = ?`,
    id,
  );
}

export type DatosFicha = {
  nombre: string;
  telefono: string | null;
  jornal: number;
  oficio?: string;
  cuadrilla_id?: number | null;
  documento?: string | null;
  /** Fecha ISO en que el trabajador aceptó que se guarden su foto, ubicación y firma (obligatoria al dar de alta). */
  consentimiento_en?: string | null;
};

export const MENSAJE_SIN_CONSENTIMIENTO = 'Confirma que el trabajador aceptó que se guarden su foto, ubicación y firma';
export const MENSAJE_DOCUMENTO_REPETIDO = 'Ya hay un trabajador con ese carnet';

/** Carnet sin espacios ni guiones y en mayúsculas, para comparar («6234501 sc» = «6234501SC»). */
export const normalizarDocumento = (d: string) => d.replace(/[\s-]/g, '').toUpperCase();

/** Nombre del trabajador que ya usa ese carnet (otro que `id`), o null. */
export async function documentoRepetido(db: SQLiteDatabase, documento: string | null | undefined, id: number | null = null): Promise<string | null> {
  if (!documento?.trim()) return null;
  const filas = await db.getAllAsync<{ id: number; nombre: string; documento: string }>('SELECT id, nombre, documento FROM trabajadores WHERE documento IS NOT NULL AND id IS NOT ?', id);
  const buscado = normalizarDocumento(documento);
  return filas.find((f) => normalizarDocumento(f.documento) === buscado)?.nombre ?? null;
}

/** Crea (id null) o actualiza. Cambiar el jornal no toca los días ya marcados (cada asistencia guarda el suyo). */
export async function guardarFicha(db: SQLiteDatabase, id: number | null, datos: DatosFicha): Promise<number> {
  const oficio = datos.oficio ?? 'ayudante';
  const cuadrilla = datos.cuadrilla_id ?? null;
  const documento = datos.documento ?? null;
  if (await documentoRepetido(db, documento, id)) throw new Error(MENSAJE_DOCUMENTO_REPETIDO);
  if (id == null) {
    if (!datos.consentimiento_en) throw new Error(MENSAJE_SIN_CONSENTIMIENTO);
    const r = await db.runAsync(
      'INSERT INTO trabajadores (nombre, telefono, jornal_diario, oficio, cuadrilla_id, documento, consentimiento_en) VALUES (?, ?, ?, ?, ?, ?, ?)',
      datos.nombre,
      datos.telefono,
      datos.jornal,
      oficio,
      cuadrilla,
      documento,
      datos.consentimiento_en,
    );
    return r.lastInsertRowId;
  }
  await db.runAsync(
    'UPDATE trabajadores SET nombre = ?, telefono = ?, jornal_diario = ?, oficio = ?, cuadrilla_id = ?, documento = ? WHERE id = ?',
    datos.nombre,
    datos.telefono,
    datos.jornal,
    oficio,
    cuadrilla,
    documento,
    id,
  );
  return id;
}

/** Dar de baja no borra nada: sigue en la planilla mientras tenga movimientos o saldo pendiente. */
export async function cambiarActivo(db: SQLiteDatabase, id: number, activo: boolean): Promise<void> {
  await db.runAsync('UPDATE trabajadores SET activo = ? WHERE id = ?', activo ? 1 : 0, id);
}

export async function tieneMovimientos(db: SQLiteDatabase, id: number): Promise<boolean> {
  const fila = await db.getFirstAsync<{ n: number }>(
    'SELECT (SELECT COUNT(*) FROM asistencias WHERE trabajador_id = ?) + (SELECT COUNT(*) FROM adelantos WHERE trabajador_id = ?) AS n',
    id,
    id,
  );
  return (fila?.n ?? 0) > 0;
}

/** Solo se borra a quien no tiene movimientos; si los tiene, se da de baja (los registros firmados se conservan). */
export const MENSAJE_ANONIMIZAR_ACTIVO = 'Primero dalo de baja';

/**
 * Borra los datos personales de un trabajador dado de baja que tiene movimientos (no se puede borrar del todo
 * porque sus marcas y adelantos firmados son la constancia de lo pagado): el nombre pasa a «Trabajador N»,
 * se quitan teléfono y carnet, sale de favoritos y su nombre se cambia también en las planillas cerradas.
 */
export async function anonimizarTrabajador(db: SQLiteDatabase, id: number): Promise<void> {
  const fila = await db.getFirstAsync<{ activo: number }>('SELECT activo FROM trabajadores WHERE id = ?', id);
  if (!fila) return;
  if (fila.activo) throw new Error(MENSAJE_ANONIMIZAR_ACTIVO);
  const nombre = `Trabajador ${id}`;
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE trabajadores SET nombre = ?, telefono = NULL, documento = NULL, anonimizado = 1 WHERE id = ?', nombre, id);
    await db.runAsync('UPDATE planilla_detalle SET nombre = ? WHERE trabajador_id = ?', nombre, id);
    await db.runAsync('DELETE FROM favoritos WHERE trabajador_id = ?', id);
  });
}

export async function borrarFicha(db: SQLiteDatabase, id: number): Promise<void> {
  if (await tieneMovimientos(db, id)) throw new Error(MENSAJE_CON_MOVIMIENTOS);
  await db.runAsync('DELETE FROM trabajadores WHERE id = ?', id);
}
