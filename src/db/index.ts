import type { SQLiteDatabase } from 'expo-sqlite';

import { MIGRACIONES, MIGRACIONES_CUENTAS } from './schema';

/** Base de datos de la empresa «principal» (la que ya existía antes de las cuentas con rol). */
export const DB_NAME = 'jornalcheck.db';
/** Base con los usuarios y la sesión recordada. */
export const DB_CUENTAS = 'jornalcheck-cuentas.db';

/** Archivo de datos de cada empresa: cada contratista trabaja con su propia base. */
export function archivoEmpresa(empresa: string): string {
  const limpio = empresa.replace(/[^a-z0-9-]/gi, '').toLowerCase();
  return !limpio || limpio === 'principal' ? DB_NAME : `jornalcheck-${limpio}.db`;
}

const colas = new Map<string, Promise<unknown>>();

/**
 * Ejecuta las tareas con la misma clave una detrás de otra. En desarrollo React monta dos veces el
 * SQLiteProvider y su onInit corría dos veces a la vez: las dos leían la versión 0 y la segunda fallaba
 * con «table obras already exists».
 */
export function enSerie<T>(clave: string, tarea: () => Promise<T>): Promise<T> {
  const anterior = colas.get(clave) ?? Promise.resolve();
  const siguiente = anterior.catch(() => undefined).then(tarea);
  const cola = siguiente.catch(() => undefined);
  colas.set(clave, cola);
  void cola.then(() => {
    if (colas.get(clave) === cola) colas.delete(clave);
  });
  return siguiente;
}

/** Clave de la base para las colas (la ruta del archivo; en pruebas puede faltar). */
export const claveBase = (db: SQLiteDatabase) => (db as { databasePath?: string }).databasePath ?? 'memoria';

async function version(db: SQLiteDatabase): Promise<number> {
  return (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
}

function migrar(db: SQLiteDatabase, lista: string[]): Promise<void> {
  return enSerie(`migrar:${claveBase(db)}`, async () => {
    // WAL puede no estar disponible con el almacenamiento del navegador; el error se ignora.
    await db.execAsync('PRAGMA journal_mode = WAL;').catch(() => undefined);
    await db.execAsync('PRAGMA foreign_keys = ON;');
    for (let i = await version(db); i < lista.length; i++) {
      await db.withTransactionAsync(async () => {
        // Se vuelve a leer dentro de la transacción: si otra conexión ya aplicó esta migración, se salta.
        if ((await version(db)) > i) return;
        await db.execAsync(lista[i]);
        await db.execAsync(`PRAGMA user_version = ${i + 1}`);
      });
    }
  });
}

/** Crea o actualiza la base de datos de una empresa según el número de versión guardado. */
export function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  return migrar(db, MIGRACIONES);
}

/** Crea o actualiza la base de cuentas. */
export function migrarCuentas(db: SQLiteDatabase): Promise<void> {
  return migrar(db, MIGRACIONES_CUENTAS);
}
