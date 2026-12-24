import type { SQLiteDatabase } from 'expo-sqlite';

import type { Cuadrilla, Obra } from './comun';

export const MENSAJE_OBRA_REPETIDA = 'Ya hay una obra con ese nombre';

/** Si ya hay otra obra (que no sea `id`) con el mismo nombre, sin distinguir mayúsculas ni espacios extra. */
export async function obraRepetida(db: SQLiteDatabase, nombre: string, id: number | null = null): Promise<boolean> {
  const limpio = nombre.trim().replace(/\s+/g, ' ');
  return !!(await db.getFirstAsync('SELECT 1 AS si FROM obras WHERE nombre = ? COLLATE NOCASE AND id IS NOT ?', limpio, id));
}

/* ───────── Obras ───────── */

export function listarObras(db: SQLiteDatabase, hoy: string): Promise<Obra[]> {
  return db.getAllAsync<Obra>(
    `SELECT o.id, o.nombre, o.direccion,
       (SELECT COUNT(*) FROM asistencias a WHERE a.obra_id = o.id AND a.fecha = ? AND a.estado IN ('presente','medio_dia')) AS presentes,
       (SELECT COUNT(*) FROM cuadrillas c WHERE c.obra_id = o.id) AS cuadrillas
     FROM obras o ORDER BY o.nombre COLLATE NOCASE`,
    hoy,
  );
}

export async function crearObra(db: SQLiteDatabase, nombre: string, direccion: string | null): Promise<number> {
  if (await obraRepetida(db, nombre)) throw new Error(MENSAJE_OBRA_REPETIDA);
  const r = await db.runAsync('INSERT INTO obras (nombre, direccion) VALUES (?, ?)', nombre, direccion);
  return r.lastInsertRowId;
}

export async function editarObra(db: SQLiteDatabase, id: number, nombre: string, direccion: string | null): Promise<void> {
  if (await obraRepetida(db, nombre, id)) throw new Error(MENSAJE_OBRA_REPETIDA);
  await db.runAsync('UPDATE obras SET nombre = ?, direccion = ? WHERE id = ?', nombre, direccion, id);
}

/** Borrar una obra no borra asistencias: quedan sin obra asignada. */
export async function borrarObra(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM obras WHERE id = ?', id);
}

/* ───────── Cuadrillas (HU-01) ───────── */

export function listarCuadrillas(db: SQLiteDatabase): Promise<Cuadrilla[]> {
  return db.getAllAsync<Cuadrilla>(
    `SELECT c.id, c.nombre, c.obra_id, o.nombre AS obra,
       (SELECT COUNT(*) FROM trabajadores t WHERE t.cuadrilla_id = c.id AND t.activo = 1) AS miembros
     FROM cuadrillas c LEFT JOIN obras o ON o.id = c.obra_id ORDER BY c.nombre COLLATE NOCASE`,
  );
}

export async function guardarCuadrilla(db: SQLiteDatabase, id: number | null, datos: { nombre: string; obra_id: number | null }): Promise<number> {
  if (id == null) {
    const r = await db.runAsync('INSERT INTO cuadrillas (nombre, obra_id) VALUES (?, ?)', datos.nombre, datos.obra_id);
    return r.lastInsertRowId;
  }
  await db.runAsync('UPDATE cuadrillas SET nombre = ?, obra_id = ? WHERE id = ?', datos.nombre, datos.obra_id, id);
  return id;
}

/** Borrar una cuadrilla deja a sus trabajadores «sin cuadrilla»; no borra a nadie. */
export async function borrarCuadrilla(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE trabajadores SET cuadrilla_id = NULL WHERE cuadrilla_id = ?', id);
    await db.runAsync('DELETE FROM cuadrillas WHERE id = ?', id);
  });
}
