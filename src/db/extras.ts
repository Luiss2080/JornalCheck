/**
 * Funciones de la segunda vuelta: centro de avisos, favoritos, reportes de problemas,
 * historial combinado y estadísticas. Todo vive en la base de la empresa (migración v6).
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import { factorExtra, planillaCerrada } from './consultas';
import { fechaCorta, rangoSemana, sumarDias } from '../lib/fechas';
import { formatearMonto, hoyISO } from '../lib/format';
import { sumarPorObra, type MarcaCosto } from '../lib/listas';
import { HORAS_JORNADA } from '../lib/pago';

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

type NuevoAviso = { clave: string; tipo: TipoAviso; titulo: string; mensaje: string; ruta: string | null };

async function insertarAviso(db: SQLiteDatabase, a: NuevoAviso, ahora: Date): Promise<boolean> {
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

/* ───────── Reportes de problemas ───────── */

export type EstadoReporte = 'abierto' | 'en_revision' | 'resuelto';
export const ESTADOS_REPORTE: Record<EstadoReporte, { texto: string; tono: 'marca' | 'neutro' | 'exito' }> = {
  abierto: { texto: 'Abierto', tono: 'marca' },
  en_revision: { texto: 'En revisión', tono: 'neutro' },
  resuelto: { texto: 'Resuelto', tono: 'exito' },
};
export const TEMAS_REPORTE = ['Asistencia', 'Adelantos', 'Planilla', 'Personal', 'La app', 'Otro'] as const;
export const DETALLE_MIN = 10;

export type Reporte = { id: number; tema: string; detalle: string; estado: EstadoReporte; respuesta: string | null; creado_por: string | null; creado_en: string; actualizado_en: string };

export function validarReporte(tema: string, detalle: string): { tema?: string; detalle?: string } {
  const e: { tema?: string; detalle?: string } = {};
  if (!tema) e.tema = 'Elige un tema';
  if (detalle.trim().length < DETALLE_MIN) e.detalle = `Cuenta qué pasó en al menos ${DETALLE_MIN} caracteres`;
  else if (detalle.trim().length > 500) e.detalle = 'Usa como máximo 500 caracteres';
  return e;
}

export async function crearReporte(db: SQLiteDatabase, datos: { tema: string; detalle: string; creadoPor?: string | null }): Promise<number> {
  const e = validarReporte(datos.tema, datos.detalle);
  if (e.tema || e.detalle) throw new Error(e.tema ?? e.detalle);
  const ahora = new Date().toISOString();
  const r = await db.runAsync(
    'INSERT INTO reportes (tema, detalle, creado_por, creado_en, actualizado_en) VALUES (?, ?, ?, ?, ?)',
    datos.tema,
    datos.detalle.trim(),
    datos.creadoPor ?? null,
    ahora,
    ahora,
  );
  return r.lastInsertRowId;
}

export function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
  return db.getAllAsync<Reporte>('SELECT id, tema, detalle, estado, respuesta, creado_por, creado_en, actualizado_en FROM reportes ORDER BY creado_en DESC, id DESC');
}

/** El contratista cambia el estado (y opcionalmente responde); queda un aviso para quien lo creó. */
export async function cambiarEstadoReporte(db: SQLiteDatabase, id: number, estado: EstadoReporte, respuesta?: string | null, ahora = new Date()): Promise<void> {
  if (!(estado in ESTADOS_REPORTE)) throw new Error('Estado no válido');
  const fila = await db.getFirstAsync<{ tema: string }>('SELECT tema FROM reportes WHERE id = ?', id);
  if (!fila) throw new Error('El reporte no existe');
  await db.runAsync(
    'UPDATE reportes SET estado = ?, respuesta = COALESCE(?, respuesta), actualizado_en = ? WHERE id = ?',
    estado,
    respuesta?.trim() || null,
    ahora.toISOString(),
    id,
  );
  await insertarAviso(
    db,
    {
      clave: `reporte:${id}:${estado}`,
      tipo: 'reporte',
      titulo: `Tu reporte pasó a «${ESTADOS_REPORTE[estado].texto}»`,
      mensaje: `${fila.tema}${respuesta?.trim() ? ` · ${respuesta.trim()}` : ''}`,
      ruta: '/ayuda',
    },
    ahora,
  );
}

/* ───────── Historial combinado ───────── */

export type FiltroHistorial = 'todo' | 'asistencia' | 'adelanto' | 'descuento';
export type OrdenHistorial = 'reciente' | 'antiguo' | 'nombre';
export type Movimiento = {
  clave: string;
  tipo: 'asistencia' | 'adelanto' | 'descuento';
  fecha: string;
  hora: string | null;
  trabajador_id: number;
  nombre: string;
  estado: string | null;
  horas: number | null;
  monto: number | null;
  detalle: string | null;
};

const ORDEN_SQL: Record<OrdenHistorial, string> = {
  reciente: 'fecha DESC, hora DESC, clave DESC',
  antiguo: 'fecha ASC, hora ASC, clave ASC',
  nombre: 'nombre COLLATE NOCASE ASC, fecha DESC',
};

/** Asistencias, adelantos y descuentos en una sola lista con filtro, búsqueda por nombre y orden. */
export function historial(
  db: SQLiteDatabase,
  { filtro = 'todo', texto = '', orden = 'reciente', limite = 200 }: { filtro?: FiltroHistorial; texto?: string; orden?: OrdenHistorial; limite?: number } = {},
): Promise<Movimiento[]> {
  return db.getAllAsync<Movimiento>(
    `SELECT * FROM (
       SELECT 'a' || printf('%08d', a.id) AS clave, 'asistencia' AS tipo, a.fecha, a.hora, t.id AS trabajador_id, t.nombre, a.estado, a.horas, NULL AS monto, o.nombre AS detalle
       FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id LEFT JOIN obras o ON o.id = a.obra_id
       UNION ALL
       SELECT 'd' || printf('%08d', d.id), d.tipo, d.fecha, NULL, t.id, t.nombre, NULL, NULL, d.monto, d.nota
       FROM adelantos d JOIN trabajadores t ON t.id = d.trabajador_id
     ) WHERE (? = 'todo' OR tipo = ?) AND nombre LIKE ? ORDER BY ${ORDEN_SQL[orden] ?? ORDEN_SQL.reciente} LIMIT ?`,
    filtro,
    filtro,
    `%${texto.trim()}%`,
    limite,
  );
}

/* ───────── Estadísticas ───────── */

export type DiaAsistencia = { fecha: string; presentes: number; medio: number; faltas: number };

/** Presentes, medios días y faltas de cada día del período (los días sin marcas quedan en cero). */
export async function asistenciaPorDia(db: SQLiteDatabase, desde: string, dias: number): Promise<DiaAsistencia[]> {
  const hasta = sumarDias(desde, dias - 1);
  const filas = await db.getAllAsync<DiaAsistencia>(
    `SELECT fecha, SUM(estado = 'presente') AS presentes, SUM(estado = 'medio_dia') AS medio, SUM(estado = 'falta') AS faltas
     FROM asistencias WHERE fecha BETWEEN ? AND ? GROUP BY fecha`,
    desde,
    hasta,
  );
  return Array.from({ length: dias }, (_, i) => {
    const fecha = sumarDias(desde, i);
    const f = filas.find((x) => x.fecha === fecha);
    return { fecha, presentes: f?.presentes ?? 0, medio: f?.medio ?? 0, faltas: f?.faltas ?? 0 };
  });
}

/** Costo de mano de obra por obra en el período (la obra de la marca o, si falta, la de la cuadrilla). */
export async function costoPorObra(db: SQLiteDatabase, desde: string, hasta: string) {
  const [filas, factor] = await Promise.all([
    db.getAllAsync<MarcaCosto>(
      `SELECT COALESCE(o.nombre, oc.nombre) AS obra, a.estado, a.horas, COALESCE(a.jornal, t.jornal_diario) AS jornal
       FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id
       LEFT JOIN obras o ON o.id = a.obra_id
       LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id LEFT JOIN obras oc ON oc.id = c.obra_id
       WHERE a.fecha BETWEEN ? AND ?`,
      desde,
      hasta,
    ),
    factorExtra(db),
  ]);
  return sumarPorObra(filas, factor);
}

/** Horas extra de las últimas `semanas` semanas (la última es la actual). */
export async function horasExtraPorSemana(db: SQLiteDatabase, semanas: number, ahora = new Date()): Promise<{ desde: string; horas: number }[]> {
  const actual = rangoSemana(ahora).desde;
  const lista: { desde: string; horas: number }[] = [];
  for (let i = semanas - 1; i >= 0; i--) {
    const desde = sumarDias(actual, -7 * i);
    const fila = await db.getFirstAsync<{ h: number }>(
      `SELECT COALESCE(SUM(MAX(horas - ${HORAS_JORNADA}, 0)), 0) AS h FROM asistencias WHERE estado = 'presente' AND fecha BETWEEN ? AND ?`,
      desde,
      sumarDias(desde, 6),
    );
    lista.push({ desde, horas: fila?.h ?? 0 });
  }
  return lista;
}

/** Los trabajadores con más jornales en el período. */
export function masJornales(db: SQLiteDatabase, desde: string, hasta: string, limite = 5): Promise<{ id: number; nombre: string; oficio: string; dias: number }[]> {
  return db.getAllAsync(
    `SELECT t.id, t.nombre, t.oficio, SUM(CASE a.estado WHEN 'presente' THEN 1 WHEN 'medio_dia' THEN 0.5 ELSE 0 END) AS dias
     FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id WHERE a.fecha BETWEEN ? AND ?
     GROUP BY t.id HAVING dias > 0 ORDER BY dias DESC, t.nombre COLLATE NOCASE LIMIT ?`,
    desde,
    hasta,
    limite,
  );
}
