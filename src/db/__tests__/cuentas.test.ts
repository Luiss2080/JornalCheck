/** Cuentas con rol sobre un SQLite en memoria (node:sqlite). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { cambiarActivoUsuario, cambiarClaveUsuario, crearUsuario, guardarSesion, leerSesion, listarUsuarios, MENSAJE_USUARIO_EXISTE, verificarCredenciales } from '../cuentas';
import { MIGRACIONES_CUENTAS } from '../schema';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (ruta: string) => { exec: (s: string) => void; prepare: (s: string) => { all: (...p: never[]) => unknown[]; get: (...p: never[]) => unknown; run: (...p: never[]) => { lastInsertRowid: number | bigint; changes: number | bigint } } } };

function base(): SQLiteDatabase {
  const sqlite = new DatabaseSync(':memory:');
  for (const m of MIGRACIONES_CUENTAS) sqlite.exec(m);
  return {
    getAllAsync: async (sql: string, ...a: never[]) => sqlite.prepare(sql).all(...a),
    getFirstAsync: async (sql: string, ...a: never[]) => sqlite.prepare(sql).get(...a) ?? null,
    runAsync: async (sql: string, ...a: never[]) => {
      const r = sqlite.prepare(sql).run(...a);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
  } as unknown as SQLiteDatabase;
}

describe('cuentas locales con rol', () => {
  it('crea, verifica (sin distinguir mayúsculas en el usuario) y rechaza la clave mala', async () => {
    const db = base();
    await crearUsuario(db, { usuario: 'Rodrigo', nombre: 'Rodrigo Suárez', rol: 'contratista', empresa: 'demo', clave: 'obra2026' });
    const ok = await verificarCredenciales(db, 'rodrigo', 'obra2026');
    expect(ok).toMatchObject({ ok: true, usuario: { nombre: 'Rodrigo Suárez', rol: 'contratista', empresa: 'demo' } });
    expect(await verificarCredenciales(db, 'rodrigo', 'otra')).toEqual({ ok: false, error: 'Usuario o contraseña incorrectos' });
    expect(await verificarCredenciales(db, 'nadie', 'obra2026')).toMatchObject({ ok: false });
  });

  it('no repite usuarios y la clave se guarda con hash', async () => {
    const db = base();
    await crearUsuario(db, { usuario: 'capataz', nombre: 'Marcos', rol: 'capataz', empresa: 'demo', clave: 'obra2026' });
    await expect(crearUsuario(db, { usuario: 'CAPATAZ', nombre: 'Otro', rol: 'capataz', empresa: 'demo', clave: 'x12345' })).rejects.toThrow(MENSAJE_USUARIO_EXISTE);
    const fila = await db.getFirstAsync<{ clave_hash: string }>('SELECT clave_hash FROM usuarios');
    expect(fila?.clave_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('cambia la clave, desactiva y recuerda la sesión', async () => {
    const db = base();
    const id = await crearUsuario(db, { usuario: 'capataz', nombre: 'Marcos', rol: 'capataz', empresa: 'demo', clave: 'obra2026' });
    await cambiarClaveUsuario(db, id, 'nueva123');
    expect((await verificarCredenciales(db, 'capataz', 'nueva123')).ok).toBe(true);
    await cambiarActivoUsuario(db, id, false);
    expect(await verificarCredenciales(db, 'capataz', 'nueva123')).toMatchObject({ ok: false, error: expect.stringMatching(/desactivada/) });
    await guardarSesion(db, id);
    expect(await leerSesion(db)).toBe(id);
    await guardarSesion(db, null);
    expect(await leerSesion(db)).toBeNull();
    expect(await listarUsuarios(db, 'demo')).toHaveLength(1);
  });
});
