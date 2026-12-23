import type { SQLiteDatabase } from 'expo-sqlite';

import { generarSal, hashClave } from '../lib/hash';
import { leerIntentos, mensajeBloqueo, segundosBloqueo, SIN_FALLOS, sumarFallo } from '../lib/intentos';
import { esRol, type Rol } from '../lib/roles';
import { esModoTema, type ModoTema } from '../ui/tema';

export type Usuario = { id: number; usuario: string; nombre: string; rol: Rol; empresa: string; activo: number; avatar?: string | null };
type FilaUsuario = Usuario & { sal: string; clave_hash: string };

const COLUMNAS = 'id, usuario, nombre, rol, empresa, activo, avatar';

export const MENSAJE_USUARIO_EXISTE = 'Ese usuario ya existe. Elige otro';

export function buscarUsuario(db: SQLiteDatabase, usuario: string): Promise<FilaUsuario | null> {
  return db.getFirstAsync<FilaUsuario>(`SELECT ${COLUMNAS}, sal, clave_hash FROM usuarios WHERE usuario = ? COLLATE NOCASE`, usuario.trim());
}

export function obtenerUsuario(db: SQLiteDatabase, id: number): Promise<Usuario | null> {
  return db.getFirstAsync<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE id = ?`, id);
}

export function listarUsuarios(db: SQLiteDatabase, empresa: string): Promise<Usuario[]> {
  return db.getAllAsync<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE empresa = ? ORDER BY rol DESC, nombre COLLATE NOCASE`, empresa);
}

export async function contarUsuarios(db: SQLiteDatabase): Promise<number> {
  return (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM usuarios'))?.n ?? 0;
}

export async function crearUsuario(
  db: SQLiteDatabase,
  datos: { usuario: string; nombre: string; rol: Rol; empresa: string; clave: string },
  hash?: { sal: string; clave_hash: string },
): Promise<number> {
  if (!esRol(datos.rol)) throw new Error('Rol no válido');
  if (await buscarUsuario(db, datos.usuario)) throw new Error(MENSAJE_USUARIO_EXISTE);
  const sal = hash?.sal ?? generarSal();
  const r = await db.runAsync(
    'INSERT INTO usuarios (usuario, nombre, rol, empresa, sal, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?)',
    datos.usuario.trim(),
    datos.nombre.trim(),
    datos.rol,
    datos.empresa,
    sal,
    hash?.clave_hash ?? hashClave(datos.clave, sal),
    new Date().toISOString(),
  );
  return r.lastInsertRowId;
}

const claveIntentos = (usuario: string) => `intentos:${usuario.trim().toLowerCase()}`;

async function guardarIntentos(db: SQLiteDatabase, usuario: string, valor: string | null): Promise<void> {
  if (valor == null) await db.runAsync('DELETE FROM sesion WHERE clave = ?', claveIntentos(usuario));
  else await db.runAsync('INSERT INTO sesion (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor', claveIntentos(usuario), valor);
}

/**
 * Acceso con límite de intentos: tras 5 contraseñas incorrectas seguidas para un mismo usuario hay que esperar
 * 60 s. El contador vive en la base de cuentas (sobrevive a cerrar la app) y se limpia al entrar bien.
 */
export async function entrarConLimite(db: SQLiteDatabase, usuario: string, clave: string, ahora = Date.now()): Promise<{ ok: true; usuario: Usuario } | { ok: false; error: string }> {
  const fila = await db.getFirstAsync<{ valor: string }>('SELECT valor FROM sesion WHERE clave = ?', claveIntentos(usuario));
  const estado = fila ? leerIntentos(fila.valor) : SIN_FALLOS;
  const espera = segundosBloqueo(estado, ahora);
  if (espera) return { ok: false, error: mensajeBloqueo(espera) };
  const r = await verificarCredenciales(db, usuario, clave);
  if (r.ok) {
    if (fila) await guardarIntentos(db, usuario, null);
    return r;
  }
  const nuevo = sumarFallo(estado, ahora);
  await guardarIntentos(db, usuario, JSON.stringify(nuevo));
  const bloqueo = segundosBloqueo(nuevo, ahora);
  return bloqueo ? { ok: false, error: mensajeBloqueo(bloqueo) } : r;
}

/** Devuelve el usuario si la contraseña coincide y la cuenta está activa; si no, el motivo. */
export async function verificarCredenciales(db: SQLiteDatabase, usuario: string, clave: string): Promise<{ ok: true; usuario: Usuario } | { ok: false; error: string }> {
  const fila = await buscarUsuario(db, usuario);
  if (!fila || hashClave(clave, fila.sal) !== fila.clave_hash) return { ok: false, error: 'Usuario o contraseña incorrectos' };
  if (!fila.activo) return { ok: false, error: 'Esta cuenta está desactivada. Pídele al contratista que la active' };
  const { sal: _sal, clave_hash: _hash, ...datos } = fila;
  return { ok: true, usuario: datos };
}

export async function cambiarClaveUsuario(db: SQLiteDatabase, id: number, nueva: string): Promise<void> {
  const sal = generarSal();
  await db.runAsync('UPDATE usuarios SET sal = ?, clave_hash = ? WHERE id = ?', sal, hashClave(nueva, sal), id);
}

export async function cambiarActivoUsuario(db: SQLiteDatabase, id: number, activo: boolean): Promise<void> {
  await db.runAsync('UPDATE usuarios SET activo = ? WHERE id = ?', activo ? 1 : 0, id);
}

export const MENSAJE_BORRAR_CONTRATISTA = 'La cuenta del contratista no se borra desde aquí';

/**
 * Borra la cuenta de un capataz con sus preferencias (datos personales borrables). Sus marcas y adelantos
 * quedan en la empresa: no guardan el id de la cuenta, solo el nombre en los reportes que haya creado.
 */
export async function borrarUsuario(db: SQLiteDatabase, id: number): Promise<void> {
  const u = await obtenerUsuario(db, id);
  if (!u) return;
  if (u.rol !== 'capataz') throw new Error(MENSAJE_BORRAR_CONTRATISTA);
  await db.runAsync('DELETE FROM preferencias WHERE usuario_id = ?', id);
  await db.runAsync('DELETE FROM usuarios WHERE id = ?', id);
  if ((await leerSesion(db)) === id) await guardarSesion(db, null);
}

export async function leerSesion(db: SQLiteDatabase): Promise<number | null> {
  const fila = await db.getFirstAsync<{ valor: string }>("SELECT valor FROM sesion WHERE clave = 'usuario_id'");
  return fila ? Number(fila.valor) : null;
}

export async function guardarSesion(db: SQLiteDatabase, id: number | null): Promise<void> {
  if (id == null) await db.runAsync("DELETE FROM sesion WHERE clave = 'usuario_id'");
  else await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('usuario_id', ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor", String(id));
}

/* ───────── Perfil y preferencias (migración de cuentas v2) ───────── */

/** Colores del avatar (si no hay foto se muestra la inicial sobre este color). */
export const COLORES_AVATAR = ['#B45309', '#F59E0B', '#0F172A', '#2563EB', '#16A34A', '#DB2777', '#7C3AED'] as const;

/** Cambia el nombre visible y el avatar («color:#hex» o el uri de una foto). */
export async function editarPerfil(db: SQLiteDatabase, id: number, datos: { nombre: string; avatar: string | null }): Promise<void> {
  const nombre = datos.nombre.trim().replace(/\s+/g, ' ');
  if (nombre.length < 3) throw new Error('Usa al menos 3 caracteres');
  if (nombre.length > 60) throw new Error('Usa como máximo 60 caracteres');
  await db.runAsync('UPDATE usuarios SET nombre = ?, avatar = ? WHERE id = ?', nombre, datos.avatar, id);
}

export type Preferencias = {
  /** Tipos de aviso apagados, separados por coma. */
  avisosApagados: string[];
  /** Escala del texto: 1 normal, 1.15 grande, 1.3 muy grande. */
  texto: number;
  /** Tema: claro, oscuro o el del sistema. */
  tema: ModoTema;
  /** Recordatorios del sistema (notificaciones locales del teléfono). */
  recordatorios: boolean;
};

export const PREFERENCIAS_BASE: Preferencias = { avisosApagados: [], texto: 1, tema: 'claro', recordatorios: false };
export const ESCALAS_TEXTO = [
  { valor: 1, texto: 'Normal' },
  { valor: 1.15, texto: 'Grande' },
  { valor: 1.3, texto: 'Muy grande' },
] as const;

export async function leerPreferencias(db: SQLiteDatabase, usuarioId: number): Promise<Preferencias> {
  const filas = await db.getAllAsync<{ clave: string; valor: string }>('SELECT clave, valor FROM preferencias WHERE usuario_id = ?', usuarioId);
  const mapa = new Map(filas.map((f) => [f.clave, f.valor]));
  const escala = Number(mapa.get('texto'));
  return {
    avisosApagados: (mapa.get('avisos_apagados') ?? '').split(',').filter(Boolean),
    texto: ESCALAS_TEXTO.some((e) => e.valor === escala) ? escala : 1,
    tema: esModoTema(mapa.get('tema')) ? (mapa.get('tema') as ModoTema) : PREFERENCIAS_BASE.tema,
    recordatorios: mapa.get('recordatorios') === '1',
  };
}

export async function guardarPreferencias(db: SQLiteDatabase, usuarioId: number, p: Preferencias): Promise<void> {
  const pares: [string, string][] = [
    ['avisos_apagados', p.avisosApagados.join(',')],
    ['texto', String(p.texto)],
    ['tema', p.tema],
    ['recordatorios', p.recordatorios ? '1' : '0'],
  ];
  for (const [clave, valor] of pares) {
    await db.runAsync(
      'INSERT INTO preferencias (usuario_id, clave, valor) VALUES (?, ?, ?) ON CONFLICT(usuario_id, clave) DO UPDATE SET valor = excluded.valor',
      usuarioId,
      clave,
      valor,
    );
  }
}

/** Último tema elegido en este teléfono: se usa en el acceso, antes de saber quién entra. */
export async function leerTemaEquipo(db: SQLiteDatabase): Promise<ModoTema> {
  const fila = await db.getFirstAsync<{ valor: string }>("SELECT valor FROM sesion WHERE clave = 'tema'");
  return esModoTema(fila?.valor) ? fila.valor : PREFERENCIAS_BASE.tema;
}

export async function guardarTemaEquipo(db: SQLiteDatabase, tema: ModoTema): Promise<void> {
  await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('tema', ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor", tema);
}

/** Bienvenida de 3 pasos: se muestra una sola vez por instalación. */
export async function bienvenidaVista(db: SQLiteDatabase): Promise<boolean> {
  return !!(await db.getFirstAsync("SELECT 1 AS si FROM sesion WHERE clave = 'bienvenida'"));
}

export async function marcarBienvenida(db: SQLiteDatabase): Promise<void> {
  await db.runAsync("INSERT INTO sesion (clave, valor) VALUES ('bienvenida', '1') ON CONFLICT(clave) DO NOTHING");
}
