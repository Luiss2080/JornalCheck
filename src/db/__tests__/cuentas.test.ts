/** Cuentas con rol sobre un SQLite en memoria (node:sqlite). */
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  bienvenidaVista,
  cambiarActivoUsuario,
  cambiarClaveUsuario,
  crearUsuario,
  borrarUsuario,
  editarPerfil,
  MENSAJE_BORRAR_CONTRATISTA,
  entrarConLimite,
  guardarPreferencias,
  guardarTemaEquipo,
  leerTemaEquipo,
  guardarSesion,
  leerPreferencias,
  leerSesion,
  listarUsuarios,
  marcarBienvenida,
  MENSAJE_USUARIO_EXISTE,
  obtenerUsuario,
  PREFERENCIAS_BASE,
  verificarCredenciales,
} from '../cuentas';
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

describe('borrar cuentas', () => {
  it('borra la cuenta de un capataz con sus preferencias, pero no la del contratista', async () => {
    const db = base();
    const jefe = await crearUsuario(db, { usuario: 'jefe', nombre: 'Rodrigo', rol: 'contratista', empresa: 'demo', clave: 'obra2026' });
    const id = await crearUsuario(db, { usuario: 'capataz', nombre: 'Marcos', rol: 'capataz', empresa: 'demo', clave: 'obra2026' });
    await guardarPreferencias(db, id, { ...PREFERENCIAS_BASE, tema: 'oscuro' });
    await guardarSesion(db, id);
    await borrarUsuario(db, id);
    expect(await obtenerUsuario(db, id)).toBeNull();
    expect(await db.getFirstAsync('SELECT COUNT(*) AS n FROM preferencias')).toEqual({ n: 0 });
    expect(await leerSesion(db)).toBeNull();
    await expect(borrarUsuario(db, jefe)).rejects.toThrow(MENSAJE_BORRAR_CONTRATISTA);
  });
});

describe('límite de intentos', () => {
  it('bloquea 60 s tras 5 contraseñas malas y limpia el contador al entrar bien', async () => {
    const db = base();
    await crearUsuario(db, { usuario: 'capataz', nombre: 'Marcos', rol: 'capataz', empresa: 'demo', clave: 'obra2026' });
    const t = 5_000_000;
    for (let i = 0; i < 4; i++) expect(await entrarConLimite(db, 'capataz', 'mala', t)).toEqual({ ok: false, error: 'Usuario o contraseña incorrectos' });
    expect(await entrarConLimite(db, 'Capataz', 'mala', t)).toEqual({ ok: false, error: 'Demasiados intentos. Espera 60 s y vuelve a probar' });
    // Bloqueado, ni la clave buena entra.
    expect(await entrarConLimite(db, 'capataz', 'obra2026', t + 10_000)).toEqual({ ok: false, error: 'Demasiados intentos. Espera 50 s y vuelve a probar' });
    expect(await entrarConLimite(db, 'capataz', 'obra2026', t + 60_000)).toMatchObject({ ok: true });
    expect(await db.getFirstAsync("SELECT COUNT(*) AS n FROM sesion WHERE clave LIKE 'intentos:%'")).toEqual({ n: 0 });
  });
});

describe('perfil y preferencias', () => {
  it('edita nombre y avatar, guarda preferencias y recuerda la bienvenida', async () => {
    const db = base();
    const id = await crearUsuario(db, { usuario: 'ana', nombre: 'Ana', rol: 'capataz', empresa: 'demo', clave: 'obra2026' });
    await editarPerfil(db, id, { nombre: '  Ana   Pérez ', avatar: 'color:#2563EB' });
    expect(await obtenerUsuario(db, id)).toMatchObject({ nombre: 'Ana Pérez', avatar: 'color:#2563EB' });
    await expect(editarPerfil(db, id, { nombre: 'A', avatar: null })).rejects.toThrow('al menos 3');

    expect(await leerPreferencias(db, id)).toEqual(PREFERENCIAS_BASE);
    await guardarPreferencias(db, id, { avisosApagados: ['adelanto', 'semana'], texto: 1.15, tema: 'oscuro', recordatorios: true });
    await guardarPreferencias(db, id, { avisosApagados: ['adelanto'], texto: 1.3, tema: 'sistema', recordatorios: false });
    expect(await leerPreferencias(db, id)).toEqual({ avisosApagados: ['adelanto'], texto: 1.3, tema: 'sistema', recordatorios: false });
    await db.runAsync("UPDATE preferencias SET valor = '7' WHERE clave = 'texto'");
    await db.runAsync("UPDATE preferencias SET valor = 'violeta' WHERE clave = 'tema'");
    expect(await leerPreferencias(db, id)).toMatchObject({ texto: 1, tema: 'claro' });

    // El último tema elegido queda en el teléfono para la pantalla de acceso.
    expect(await leerTemaEquipo(db)).toBe('claro');
    await guardarTemaEquipo(db, 'oscuro');
    await guardarTemaEquipo(db, 'oscuro');
    expect(await leerTemaEquipo(db)).toBe('oscuro');

    expect(await bienvenidaVista(db)).toBe(false);
    await marcarBienvenida(db);
    await marcarBienvenida(db);
    expect(await bienvenidaVista(db)).toBe(true);
  });
});
