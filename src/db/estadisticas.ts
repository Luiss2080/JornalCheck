import type { SQLiteDatabase } from 'expo-sqlite';

import { factorExtra } from './comun';
import { rangoSemana, sumarDias } from '../lib/fechas';
import { sumarPorObra, type MarcaCosto } from '../lib/listas';
import { HORAS_JORNADA } from '../lib/pago';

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
