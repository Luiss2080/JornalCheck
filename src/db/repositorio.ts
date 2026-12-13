import type { SQLiteDatabase } from 'expo-sqlite';

import { config } from '../config';
import { hoyISO } from '../lib/format';
import type { Fila, Sentencia, Valor } from '../lib/modelo';

function argumentos({ args }: Sentencia, valores: Valor[], id: number, prev: number): Valor[] {
  return args.map((arg) => (arg === 'id' ? id : arg === 'prev' ? prev : arg === 'hoy' ? hoyISO() : valores[arg]));
}

export function listar(db: SQLiteDatabase): Promise<Fila[]> {
  return db.getAllAsync<Fila>(config.listar);
}

/** Crea el registro principal (y los que dependen de él) en una sola transacción. */
export async function crear(db: SQLiteDatabase, valores: Valor[]): Promise<number> {
  let prev = 0;
  await db.withTransactionAsync(async () => {
    for (const sentencia of config.insertar) {
      const resultado = await db.runAsync(sentencia.sql, argumentos(sentencia, valores, 0, prev));
      prev = resultado.lastInsertRowId;
    }
  });
  return prev;
}

export async function agregar(db: SQLiteDatabase, seccion: number, id: number, valores: Valor[]): Promise<void> {
  const { insertar } = config.secciones[seccion];
  const resultado = await db.runAsync(insertar.sql, argumentos(insertar, valores, id, 0));
  if (resultado.changes === 0) throw new Error('No se guardó');
}

export async function detalle(db: SQLiteDatabase, id: number) {
  const fila = (await listar(db)).find((f) => f.id === id);
  const resumen = await db.getFirstAsync<{ v: number }>(config.resumen.sql, [id]);
  const secciones = await Promise.all(config.secciones.map((s) => db.getAllAsync<Fila>(s.listar, [id])));
  return { fila, resumen: resumen?.v ?? 0, secciones };
}
