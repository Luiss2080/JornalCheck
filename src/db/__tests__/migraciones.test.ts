/** Las migraciones no fallan si se lanzan dos veces a la vez ni si se repiten (node:sqlite). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { enSerie, migrarBaseDeDatos, migrarCuentas } from '../index';
import { MIGRACIONES, MIGRACIONES_CUENTAS } from '../schema';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (ruta: string) => { exec: (s: string) => void; prepare: (s: string) => { get: (...p: never[]) => unknown; all: (...p: never[]) => unknown[] } } };

const pausa = () => new Promise((r) => setTimeout(r, 1));

/** Base con awaits reales entre llamadas, para que dos migraciones a la vez se intercalen como en la app. */
function base(ruta = 'empresa.db'): SQLiteDatabase {
  const sqlite = new DatabaseSync(':memory:');
  return {
    databasePath: ruta,
    execAsync: async (sql: string) => {
      await pausa();
      sqlite.exec(sql);
    },
    getFirstAsync: async (sql: string) => {
      await pausa();
      return sqlite.prepare(sql).get() ?? null;
    },
    getAllAsync: async (sql: string) => sqlite.prepare(sql).all(),
    withTransactionAsync: async (tarea: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await tarea();
        sqlite.exec('COMMIT');
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as SQLiteDatabase;
}

const version = async (db: SQLiteDatabase) => (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version;

describe('migraciones', () => {
  it('dos migraciones a la vez de la misma base no chocan («table obras already exists»)', async () => {
    const db = base();
    await expect(Promise.all([migrarBaseDeDatos(db), migrarBaseDeDatos(db), migrarBaseDeDatos(db)])).resolves.toBeDefined();
    expect(await version(db)).toBe(MIGRACIONES.length);
    const tablas = (await db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")).map((t) => t.name);
    expect(tablas).toEqual(expect.arrayContaining(['obras', 'avisos', 'favoritos', 'reportes']));
  });

  it('actualizar desde la versión anterior (v6) no pierde datos y agrega lo nuevo', async () => {
    const db = base('vieja.db');
    // Una base que quedó en la v6 con datos cargados.
    await db.withTransactionAsync(async () => {
      for (const m of MIGRACIONES.slice(0, 6)) await db.execAsync(m);
      await db.execAsync("INSERT INTO trabajadores (nombre, jornal_diario) VALUES ('Juan', 150); INSERT INTO avisos (clave, tipo, titulo, mensaje, creado_en, leido) VALUES ('a', 'adelanto', 't', 'm', '2026-12-01', 1); PRAGMA user_version = 6;");
    });
    await migrarBaseDeDatos(db);
    expect(await version(db)).toBe(MIGRACIONES.length);
    expect(await db.getAllAsync('SELECT nombre, jornal_diario, anonimizado, consentimiento_en FROM trabajadores')).toEqual([{ nombre: 'Juan', jornal_diario: 150, anonimizado: 0, consentimiento_en: null }]);
    expect(await db.getAllAsync('SELECT clave, leido FROM avisos')).toEqual([{ clave: 'a', leido: 1 }]);
    expect(await db.getAllAsync("SELECT name FROM sqlite_master WHERE name = 'avisos_usuario'")).toEqual([{ name: 'avisos_usuario' }]);
  });

  it('repetir la migración no hace nada y la base de cuentas llega a su última versión', async () => {
    const db = base('cuentas.db');
    await migrarCuentas(db);
    await migrarCuentas(db);
    expect(await version(db)).toBe(MIGRACIONES_CUENTAS.length);
  });

  it('enSerie respeta el orden y sigue después de un error', async () => {
    const orden: string[] = [];
    const a = enSerie('x', async () => {
      await pausa();
      orden.push('a');
      throw new Error('falla');
    });
    const b = enSerie('x', async () => {
      orden.push('b');
      return 2;
    });
    await expect(a).rejects.toThrow('falla');
    await expect(b).resolves.toBe(2);
    expect(orden).toEqual(['a', 'b']);
  });
});
