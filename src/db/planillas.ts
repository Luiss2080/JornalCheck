import type { SQLiteDatabase } from 'expo-sqlite';

import { calcularSemana } from '../lib/pago';
import { COLUMNAS_TRABAJADOR, factorExtra, MENSAJE_CERRADA, type FilaPlanilla, type PlanillaCerrada, type Trabajador } from './comun';

/* ───────── Planilla semanal (HU-05) ───────── */

type AsistenciaFila = { trabajador_id: number; estado: string; horas: number; jornal: number | null };
type AdelantoFila = { trabajador_id: number; monto: number };

/** Calcula la planilla de una semana: jornales + extras − adelantos − arrastre (RN-01 a RN-06). */
export async function calcularPlanilla(db: SQLiteDatabase, desde: string, hasta: string): Promise<FilaPlanilla[]> {
  const [trabajadores, asistencias, adelantos, factor, previa] = await Promise.all([
    db.getAllAsync<Trabajador>(`SELECT ${COLUMNAS_TRABAJADOR} FROM trabajadores ORDER BY nombre COLLATE NOCASE`),
    db.getAllAsync<AsistenciaFila>('SELECT trabajador_id, estado, horas, jornal FROM asistencias WHERE fecha BETWEEN ? AND ?', desde, hasta),
    db.getAllAsync<AdelantoFila>('SELECT trabajador_id, monto FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
    factorExtra(db),
    db.getFirstAsync<{ id: number }>('SELECT id FROM planillas WHERE hasta < ? ORDER BY hasta DESC LIMIT 1', desde),
  ]);
  const arrastres = new Map<number, number>();
  if (previa) {
    const filas = await db.getAllAsync<{ trabajador_id: number; saldo: number }>(
      'SELECT trabajador_id, saldo FROM planilla_detalle WHERE planilla_id = ?',
      previa.id,
    );
    for (const f of filas) arrastres.set(f.trabajador_id, f.saldo);
  }

  const resultado = trabajadores.map<FilaPlanilla>((t) => ({
    trabajador_id: t.id,
    nombre: t.nombre,
    ...calcularSemana({
      jornal: t.jornal_diario,
      asistencias: asistencias.filter((a) => a.trabajador_id === t.id),
      adelantos: adelantos.filter((a) => a.trabajador_id === t.id).map((a) => a.monto),
      arrastre: arrastres.get(t.id) ?? 0,
      factor,
    }),
  }));
  // Un trabajador borrado con saldo pendiente sigue apareciendo hasta saldarse.
  for (const [id, saldo] of arrastres) {
    if (saldo > 0 && !resultado.some((r) => r.trabajador_id === id)) {
      const nombre = (await db.getFirstAsync<{ nombre: string }>('SELECT nombre FROM planilla_detalle WHERE trabajador_id = ? ORDER BY id DESC LIMIT 1', id))?.nombre;
      resultado.push({ trabajador_id: id, nombre: nombre ?? 'Ex trabajador', ...calcularSemana({ jornal: 0, asistencias: [], adelantos: [], arrastre: saldo, factor }) });
    }
  }
  return resultado.filter((r) => r.ganado > 0 || r.adelantos > 0 || r.arrastre > 0 || r.neto > 0);
}

/** Planilla ya cerrada con el detalle guardado: no cambia aunque cambien jornales o tarifa (RP-03). */
export async function planillaCerrada(db: SQLiteDatabase, desde: string): Promise<{ planilla: PlanillaCerrada; filas: FilaPlanilla[] } | null> {
  const planilla = await db.getFirstAsync<PlanillaCerrada>(
    'SELECT id, desde, hasta, total, cerrada_en, cerrada_por, factor FROM planillas WHERE desde = ?',
    desde,
  );
  if (!planilla) return null;
  const filas = await db.getAllAsync<FilaPlanilla>(
    `SELECT trabajador_id, nombre, dias, horas_extra AS horasExtra, basico, extras, (basico + extras) AS ganado, adelantos, arrastre, neto, saldo
     FROM planilla_detalle WHERE planilla_id = ? ORDER BY nombre COLLATE NOCASE`,
    planilla.id,
  );
  return { planilla, filas };
}

export function listarPlanillasCerradas(db: SQLiteDatabase): Promise<PlanillaCerrada[]> {
  return db.getAllAsync<PlanillaCerrada>('SELECT id, desde, hasta, total, cerrada_en, cerrada_por, factor FROM planillas ORDER BY desde DESC');
}

export async function cerrarPlanilla(
  db: SQLiteDatabase,
  desde: string,
  hasta: string,
  filas: FilaPlanilla[],
  cierre: { por?: string | null; en?: string } = {},
): Promise<void> {
  if (await db.getFirstAsync('SELECT id FROM planillas WHERE desde = ?', desde)) throw new Error(MENSAJE_CERRADA);
  const total = filas.reduce((s, f) => s + f.neto, 0);
  const factor = await factorExtra(db);
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync(
      'INSERT INTO planillas (desde, hasta, total, cerrada_en, cerrada_por, factor) VALUES (?, ?, ?, ?, ?, ?)',
      desde,
      hasta,
      Math.round(total * 100) / 100,
      cierre.en ?? new Date().toISOString(),
      cierre.por ?? null,
      factor,
    );
    for (const f of filas) {
      await db.runAsync(
        `INSERT INTO planilla_detalle (planilla_id, trabajador_id, nombre, dias, horas_extra, basico, extras, adelantos, arrastre, neto, saldo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        r.lastInsertRowId,
        f.trabajador_id,
        f.nombre,
        f.dias,
        f.horasExtra,
        f.basico,
        f.extras,
        f.adelantos,
        f.arrastre,
        f.neto,
        f.saldo,
      );
    }
  });
}
