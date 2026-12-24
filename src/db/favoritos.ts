import type { SQLiteDatabase } from 'expo-sqlite';

/* ───────── Favoritos ───────── */

export type Favorito = { id: number; nombre: string; oficio: string; jornal_diario: number; cuadrilla: string | null; activo: number };

export async function esFavorito(db: SQLiteDatabase, trabajadorId: number): Promise<boolean> {
  return !!(await db.getFirstAsync('SELECT 1 AS si FROM favoritos WHERE trabajador_id = ?', trabajadorId));
}

/** Agrega o quita de favoritos; devuelve si quedó como favorito. */
export async function alternarFavorito(db: SQLiteDatabase, trabajadorId: number): Promise<boolean> {
  if (await esFavorito(db, trabajadorId)) {
    await db.runAsync('DELETE FROM favoritos WHERE trabajador_id = ?', trabajadorId);
    return false;
  }
  await db.runAsync('INSERT INTO favoritos (trabajador_id, creado_en) VALUES (?, ?)', trabajadorId, new Date().toISOString());
  return true;
}

export function listarFavoritos(db: SQLiteDatabase): Promise<Favorito[]> {
  return db.getAllAsync<Favorito>(
    `SELECT t.id, t.nombre, t.oficio, t.jornal_diario, c.nombre AS cuadrilla, t.activo FROM favoritos f
     JOIN trabajadores t ON t.id = f.trabajador_id LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id
     ORDER BY f.creado_en DESC, t.nombre COLLATE NOCASE`,
  );
}
