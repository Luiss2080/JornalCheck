/** Centro de avisos: se generan revisando los datos y cada usuario los marca leídos o los borra. */
import type { SQLiteDatabase } from 'expo-sqlite';

import { planillaCerrada } from './planillas';
import { fechaCorta, rangoSemana, sumarDias } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';

/* ───────── Avisos ───────── */

export type TipoAviso = 'semana' | 'adelanto' | 'asistencia' | 'reporte';
export const TIPOS_AVISO: Record<TipoAviso, { texto: string; detalle: string; icono: string }> = {
  semana: { texto: 'Semana por cerrar', detalle: 'Recordatorio para cerrar la planilla', icono: 'calendar' },
  adelanto: { texto: 'Adelantos y descuentos', detalle: 'Cada movimiento de los últimos 7 días', icono: 'cash' },
  asistencia: { texto: 'Asistencia pendiente', detalle: 'Cuadrillas sin marcar hoy', icono: 'camera' },
  reporte: { texto: 'Reportes', detalle: 'Cambios de estado de tus reportes', icono: 'chatbubbles' },
};
export const TIPOS: TipoAviso[] = ['semana', 'adelanto', 'asistencia', 'reporte'];

export type Aviso = { id: number; clave: string; tipo: TipoAviso; titulo: string; mensaje: string; ruta: string | null; creado_en: string; leido: number };

export type NuevoAviso = { clave: string; tipo: TipoAviso; titulo: string; mensaje: string; ruta: string | null };

export async function insertarAviso(db: SQLiteDatabase, a: NuevoAviso, ahora: Date): Promise<boolean> {
  const r = await db.runAsync(
    'INSERT OR IGNORE INTO avisos (clave, tipo, titulo, mensaje, ruta, creado_en) VALUES (?, ?, ?, ?, ?, ?)',
    a.clave,
    a.tipo,
    a.titulo,
    a.mensaje,
    a.ruta,
    ahora.toISOString(),
  );
  return r.changes > 0;
}

/**
 * Revisa los datos y crea los avisos que faltan (cada uno tiene una clave única, así no se repiten).
 * Devuelve cuántos avisos nuevos se crearon.
 */
export async function generarAvisos(db: SQLiteDatabase, { ahora = new Date(), contratista = true }: { ahora?: Date; contratista?: boolean } = {}): Promise<number> {
  const hoy = hoyISO(ahora);
  const { desde, hasta } = rangoSemana(ahora);
  const nuevos: NuevoAviso[] = [];

  if (contratista) {
    const dia = (ahora.getDay() + 6) % 7; // lunes = 0
    if (dia >= 4 && !(await planillaCerrada(db, desde))) {
      nuevos.push({
        clave: `semana:${desde}`,
        tipo: 'semana',
        titulo: 'La semana se cierra pronto',
        mensaje: `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}: revisa la planilla y ciérrala para pagar.`,
        ruta: '/planilla',
      });
    }
    const anterior = sumarDias(desde, -7);
    const conMarcas = (await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM asistencias WHERE fecha BETWEEN ? AND ?', anterior, sumarDias(desde, -1)))?.n ?? 0;
    if (conMarcas > 0 && !(await planillaCerrada(db, anterior))) {
      nuevos.push({
        clave: `pendiente:${anterior}`,
        tipo: 'semana',
        titulo: 'Semana anterior sin cerrar',
        mensaje: `La semana del ${fechaCorta(anterior)} tiene ${conMarcas} marcas y todavía no se cerró.`,
        ruta: '/planilla',
      });
    }
  }

  const adelantos = await db.getAllAsync<{ id: number; trabajador_id: number; nombre: string; monto: number; fecha: string; nota: string | null; tipo: string }>(
    `SELECT d.id, d.trabajador_id, t.nombre, d.monto, d.fecha, d.nota, d.tipo FROM adelantos d JOIN trabajadores t ON t.id = d.trabajador_id
     WHERE d.fecha BETWEEN ? AND ? ORDER BY d.fecha, d.id`,
    sumarDias(hoy, -7),
    hoy,
  );
  for (const a of adelantos) {
    nuevos.push({
      clave: `adelanto:${a.id}`,
      tipo: 'adelanto',
      titulo: `${a.tipo === 'descuento' ? 'Descuento' : 'Adelanto'} de ${formatearMonto(a.monto)}`,
      mensaje: `${a.nombre} · ${fechaCorta(a.fecha)}${a.nota ? ` · ${a.nota}` : ''}`,
      ruta: `/ficha/${a.trabajador_id}`,
    });
  }

  const cuadrillas = await db.getAllAsync<{ id: number; nombre: string; miembros: number; marcados: number }>(
    `SELECT c.id, c.nombre,
       (SELECT COUNT(*) FROM trabajadores t WHERE t.cuadrilla_id = c.id AND t.activo = 1) AS miembros,
       (SELECT COUNT(*) FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id WHERE t.cuadrilla_id = c.id AND t.activo = 1 AND a.fecha = ?) AS marcados
     FROM cuadrillas c`,
    hoy,
  );
  for (const c of cuadrillas) {
    const clave = `asistencia:${hoy}:${c.id}`;
    if (c.miembros > 0 && c.marcados < c.miembros) {
      nuevos.push({ clave, tipo: 'asistencia', titulo: `Falta marcar ${c.nombre}`, mensaje: `${c.marcados} de ${c.miembros} marcados hoy.`, ruta: '/asistencia' });
    } else {
      // Ya se completó: el aviso de hoy queda leído.
      await db.runAsync('UPDATE avisos SET leido = 1 WHERE clave = ?', clave);
    }
  }

  let creados = 0;
  for (const a of nuevos) if (await insertarAviso(db, a, ahora)) creados++;
  return creados;
}

/**
 * Tipos de aviso que ve un usuario: los que no apagó en Preferencias y, si no es contratista,
 * sin el cierre de semana (lleva a la planilla, que es solo del contratista).
 */
export function tiposVisibles(apagados: string[], contratista: boolean): TipoAviso[] {
  return TIPOS.filter((t) => !apagados.includes(t) && (contratista || t !== 'semana'));
}

const marcas = (tipos: TipoAviso[]) => tipos.map(() => '?').join(', ');

/**
 * Avisos visibles para el usuario (no borrados por él), de los tipos pedidos, del más nuevo al más viejo.
 * «Leído» es del usuario, salvo los avisos que el sistema dio por resueltos, que quedan leídos para todos.
 */
export function listarAvisos(db: SQLiteDatabase, tipos: TipoAviso[] = TIPOS, usuario = 0): Promise<Aviso[]> {
  if (!tipos.length) return Promise.resolve([]);
  return db.getAllAsync<Aviso>(
    `SELECT a.id, a.clave, a.tipo, a.titulo, a.mensaje, a.ruta, a.creado_en, MAX(a.leido, COALESCE(u.leido, 0)) AS leido
     FROM avisos a LEFT JOIN avisos_usuario u ON u.aviso_id = a.id AND u.usuario_id = ?
     WHERE a.borrado = 0 AND COALESCE(u.borrado, 0) = 0 AND a.tipo IN (${marcas(tipos)}) ORDER BY a.creado_en DESC, a.id DESC LIMIT 100`,
    usuario,
    ...tipos,
  );
}

export async function contarNoLeidos(db: SQLiteDatabase, tipos: TipoAviso[] = TIPOS, usuario = 0): Promise<number> {
  if (!tipos.length) return 0;
  const fila = await db.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM avisos a LEFT JOIN avisos_usuario u ON u.aviso_id = a.id AND u.usuario_id = ?
     WHERE a.borrado = 0 AND COALESCE(u.borrado, 0) = 0 AND a.leido = 0 AND COALESCE(u.leido, 0) = 0 AND a.tipo IN (${marcas(tipos)})`,
    usuario,
    ...tipos,
  );
  return fila?.n ?? 0;
}

async function ponerEstado(db: SQLiteDatabase, id: number, usuario: number, campo: 'leido' | 'borrado', valor: boolean): Promise<void> {
  await db.runAsync(
    `INSERT INTO avisos_usuario (aviso_id, usuario_id, ${campo}) VALUES (?, ?, ?) ON CONFLICT(aviso_id, usuario_id) DO UPDATE SET ${campo} = excluded.${campo}`,
    id,
    usuario,
    valor ? 1 : 0,
  );
}

export async function marcarLeido(db: SQLiteDatabase, id: number, leido = true, usuario = 0): Promise<void> {
  await ponerEstado(db, id, usuario, 'leido', leido);
}

export async function marcarTodosLeidos(db: SQLiteDatabase, usuario = 0, tipos: TipoAviso[] = TIPOS): Promise<void> {
  if (!tipos.length) return;
  await db.runAsync(
    `INSERT INTO avisos_usuario (aviso_id, usuario_id, leido) SELECT id, ?, 1 FROM avisos WHERE borrado = 0 AND tipo IN (${marcas(tipos)})
     ON CONFLICT(aviso_id, usuario_id) DO UPDATE SET leido = 1`,
    usuario,
    ...tipos,
  );
}

/** Se marca como borrado para ese usuario (no se elimina) para que no vuelva a generarse; «Deshacer» lo restaura. */
export async function borrarAviso(db: SQLiteDatabase, id: number, borrado = true, usuario = 0): Promise<void> {
  await ponerEstado(db, id, usuario, 'borrado', borrado);
}
