import type { SQLiteDatabase } from 'expo-sqlite';

import { TABLAS } from '../db/schema';

/** Respaldo de los datos de la empresa en un JSON (HU-06): se guarda fuera del teléfono y se restaura. */
export const FORMATO = 'jornalcheck-respaldo';
/** v2: las fotos de asistencia van dentro del archivo (base64). Los respaldos v1 se siguen leyendo. */
export const VERSION_RESPALDO = 2;

/** Tope por foto y para todas juntas (en bytes del data URL): el archivo tiene que poder mandarse por correo o chat. */
export const TOPE_FOTO = 1.5 * 1024 * 1024;
export const TOPE_FOTOS = 40 * 1024 * 1024;

export type Respaldo = {
  formato: typeof FORMATO;
  version: number;
  creado: string;
  empresa: string | null;
  tablas: Record<string, Record<string, unknown>[]>;
  /** Enlace original de la foto → data URL (`data:image/jpeg;base64,…`). */
  fotos?: Record<string, string>;
  /** Cuántas fotos no entraron por el tope (o no se pudieron leer). */
  fotosOmitidas?: number;
};

/** Lee una foto del teléfono como data URL, o null si ya no existe o pesa más que `tope`. */
export type LeerFoto = (uri: string, tope: number) => Promise<string | null>;
/** Guarda un data URL como archivo de foto y devuelve su enlace nuevo. */
export type GuardarFoto = (dataUrl: string) => Promise<string>;

export const MENSAJE_ARCHIVO_INVALIDO = 'El archivo no es un respaldo de JornalCheck';

export async function crearRespaldo(db: SQLiteDatabase, empresa: string | null, ahora = new Date(), leerFoto?: LeerFoto): Promise<Respaldo> {
  const tablas: Respaldo['tablas'] = {};
  for (const t of TABLAS) tablas[t] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${t}`);
  const r: Respaldo = { formato: FORMATO, version: VERSION_RESPALDO, creado: ahora.toISOString(), empresa, tablas };
  if (!leerFoto) return r;
  // En web la foto ya es un data URL dentro de la tabla; en el teléfono es un archivo y se agrega aparte.
  const enlaces = [...new Set((tablas.asistencias ?? []).map((a) => a.foto_uri).filter((u): u is string => typeof u === 'string' && !!u && !u.startsWith('data:')))];
  const fotos: Record<string, string> = {};
  let total = 0;
  let omitidas = 0;
  // Las más nuevas primero: si no entran todas, se conservan las recientes.
  for (const uri of enlaces.reverse()) {
    const dato = await leerFoto(uri, TOPE_FOTO).catch(() => null);
    if (!dato || dato.length > TOPE_FOTO || total + dato.length > TOPE_FOTOS) {
      omitidas++;
      continue;
    }
    fotos[uri] = dato;
    total += dato.length;
  }
  return { ...r, fotos, fotosOmitidas: omitidas };
}

/** Lee y valida el texto de un respaldo; lanza un error con mensaje claro si no sirve. */
export function leerRespaldo(texto: string): Respaldo {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  }
  const r = datos as Partial<Respaldo>;
  if (!r || typeof r !== 'object' || r.formato !== FORMATO || typeof r.tablas !== 'object' || !r.tablas) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  if (typeof r.version !== 'number' || r.version > VERSION_RESPALDO) throw new Error('El respaldo es de una versión más nueva de la app. Actualiza JornalCheck');
  if (r.fotos !== undefined && (typeof r.fotos !== 'object' || r.fotos === null || Object.values(r.fotos).some((f) => typeof f !== 'string' || !f.startsWith('data:image/')))) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  for (const t of TABLAS) {
    const filas = r.tablas[t];
    if (filas !== undefined && (!Array.isArray(filas) || filas.some((f) => !f || typeof f !== 'object' || Array.isArray(f)))) throw new Error(MENSAJE_ARCHIVO_INVALIDO);
  }
  return r as Respaldo;
}

export function resumenRespaldo(r: Respaldo): { obras: number; trabajadores: number; asistencias: number; adelantos: number; planillas: number; fotos: number; fotosOmitidas: number } {
  const n = (t: string) => r.tablas[t]?.length ?? 0;
  const enTabla = (r.tablas.asistencias ?? []).filter((a) => typeof a.foto_uri === 'string' && a.foto_uri.startsWith('data:')).length;
  return {
    obras: n('obras'),
    trabajadores: n('trabajadores'),
    asistencias: n('asistencias'),
    adelantos: n('adelantos'),
    planillas: n('planillas'),
    fotos: Object.keys(r.fotos ?? {}).length + enTabla,
    fotosOmitidas: r.fotosOmitidas ?? 0,
  };
}

const NOMBRE_COLUMNA = /^[a-z_][a-z0-9_]*$/;

/**
 * Reemplaza todos los datos de la empresa por los del respaldo, en una sola transacción. Si el respaldo trae
 * fotos, primero se escriben como archivos y las marcas apuntan a los enlaces nuevos.
 */
export async function restaurarRespaldo(db: SQLiteDatabase, r: Respaldo, guardarFoto?: GuardarFoto): Promise<void> {
  const nuevos = new Map<string, string>();
  if (guardarFoto) for (const [uri, dato] of Object.entries(r.fotos ?? {})) nuevos.set(uri, await guardarFoto(dato));
  const enlace = (t: string, c: string, v: unknown) => (t === 'asistencias' && c === 'foto_uri' && typeof v === 'string' && nuevos.has(v) ? nuevos.get(v) : v);
  await db.withTransactionAsync(async () => {
    for (const t of [...TABLAS].reverse()) await db.runAsync(`DELETE FROM ${t}`);
    for (const t of TABLAS) {
      const columnas = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
      for (const fila of r.tablas[t] ?? []) {
        const claves = Object.keys(fila).filter((c) => NOMBRE_COLUMNA.test(c) && columnas.has(c));
        if (!claves.length) continue;
        await db.runAsync(
          `INSERT INTO ${t} (${claves.join(', ')}) VALUES (${claves.map(() => '?').join(', ')})`,
          ...claves.map((c) => {
            const v = enlace(t, c, fila[c]);
            return v === undefined || (typeof v === 'object' && v !== null) ? null : (v as string | number | null);
          }),
        );
      }
    }
  });
}
