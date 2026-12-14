import type { SQLiteDatabase } from 'expo-sqlite';

import { leerAjuste } from './ajustes';
import { calcularSemana, FACTOR_EXTRA, type LineaPlanilla } from '../lib/pago';

export type Obra = { id: number; nombre: string; direccion: string | null; presentes: number };
export type Trabajador = { id: number; nombre: string; jornal_diario: number };
export type TrabajadorFicha = Trabajador & { telefono: string | null; activo: number };
export type Marca = { trabajador_id: number; estado: string; horas: number };
export type Adelanto = { id: number; trabajador_id: number; nombre: string; monto: number; fecha: string; nota: string | null };
export type FilaPlanilla = LineaPlanilla & { trabajador_id: number; nombre: string };
export type PlanillaCerrada = { id: number; desde: string; hasta: string; total: number };

export const MENSAJE_CERRADA = 'Esa semana ya está cerrada. Registrá el ajuste en la semana siguiente';

/** Factor de horas extra: 1,5 salvo que se configure otro en Ajustes (RN-03). */
export async function factorExtra(db: SQLiteDatabase): Promise<number> {
  const valor = Number(await leerAjuste(db, 'factor_extra'));
  return Number.isFinite(valor) && valor > 0 ? valor : FACTOR_EXTRA;
}

/* ───────── Obras ───────── */

export function listarObras(db: SQLiteDatabase, hoy: string): Promise<Obra[]> {
  return db.getAllAsync<Obra>(
    `SELECT o.id, o.nombre, o.direccion,
       (SELECT COUNT(*) FROM asistencias a WHERE a.obra_id = o.id AND a.fecha = ? AND a.estado IN ('presente','medio_dia')) AS presentes
     FROM obras o ORDER BY o.nombre COLLATE NOCASE`,
    hoy,
  );
}

export async function crearObra(db: SQLiteDatabase, nombre: string, direccion: string | null): Promise<void> {
  await db.runAsync('INSERT INTO obras (nombre, direccion) VALUES (?, ?)', nombre, direccion);
}

export async function borrarObra(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM obras WHERE id = ?', id);
}

/* ───────── Planillas cerradas (RN-07) ───────── */

/** Planilla cerrada que contiene la fecha, si existe. */
export function planillaQueContiene(db: SQLiteDatabase, fecha: string): Promise<PlanillaCerrada | null> {
  return db.getFirstAsync<PlanillaCerrada>(
    'SELECT id, desde, hasta, total FROM planillas WHERE ? BETWEEN desde AND hasta LIMIT 1',
    fecha,
  );
}

async function exigirAbierta(db: SQLiteDatabase, fecha: string): Promise<void> {
  if (await planillaQueContiene(db, fecha)) throw new Error(MENSAJE_CERRADA);
}

/* ───────── Asistencia ───────── */

/** Trabajadores activos (los que aparecen al marcar asistencia o anotar adelantos). */
export function listarTrabajadores(db: SQLiteDatabase): Promise<Trabajador[]> {
  return db.getAllAsync<Trabajador>('SELECT id, nombre, jornal_diario FROM trabajadores WHERE activo = 1 ORDER BY nombre COLLATE NOCASE');
}

/* ───────── Trabajadores (alta, edición y baja) ───────── */

export function listarFichas(db: SQLiteDatabase): Promise<TrabajadorFicha[]> {
  return db.getAllAsync<TrabajadorFicha>(
    'SELECT id, nombre, telefono, jornal_diario, activo FROM trabajadores ORDER BY activo DESC, nombre COLLATE NOCASE',
  );
}

export function obtenerFicha(db: SQLiteDatabase, id: number): Promise<TrabajadorFicha | null> {
  return db.getFirstAsync<TrabajadorFicha>('SELECT id, nombre, telefono, jornal_diario, activo FROM trabajadores WHERE id = ?', id);
}

/** Crea (id null) o actualiza. Cambiar el jornal no toca los días ya marcados (cada asistencia guarda el suyo). */
export async function guardarFicha(
  db: SQLiteDatabase,
  id: number | null,
  datos: { nombre: string; telefono: string | null; jornal: number },
): Promise<void> {
  if (id == null) {
    await db.runAsync('INSERT INTO trabajadores (nombre, telefono, jornal_diario) VALUES (?, ?, ?)', datos.nombre, datos.telefono, datos.jornal);
  } else {
    await db.runAsync('UPDATE trabajadores SET nombre = ?, telefono = ?, jornal_diario = ? WHERE id = ?', datos.nombre, datos.telefono, datos.jornal, id);
  }
}

/** Dar de baja no borra nada: sigue en la planilla mientras tenga movimientos o saldo pendiente. */
export async function cambiarActivo(db: SQLiteDatabase, id: number, activo: boolean): Promise<void> {
  await db.runAsync('UPDATE trabajadores SET activo = ? WHERE id = ?', activo ? 1 : 0, id);
}

export async function borrarFicha(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM trabajadores WHERE id = ?', id);
}

export function marcasDelDia(db: SQLiteDatabase, fecha: string): Promise<Marca[]> {
  return db.getAllAsync<Marca>('SELECT trabajador_id, estado, horas FROM asistencias WHERE fecha = ?', fecha);
}

/** RN-04: una sola asistencia por trabajador por día; volver a marcar la reemplaza. */
export async function guardarAsistencias(db: SQLiteDatabase, obraId: number, fecha: string, marcas: Marca[]): Promise<void> {
  await exigirAbierta(db, fecha);
  await db.withTransactionAsync(async () => {
    for (const m of marcas) {
      await db.runAsync('DELETE FROM asistencias WHERE trabajador_id = ? AND fecha = ?', m.trabajador_id, fecha);
      await db.runAsync(
        'INSERT INTO asistencias (trabajador_id, obra_id, fecha, horas, estado, jornal) VALUES (?, ?, ?, ?, ?, (SELECT jornal_diario FROM trabajadores WHERE id = ?))',
        m.trabajador_id,
        obraId,
        fecha,
        m.horas,
        m.estado,
        m.trabajador_id,
      );
    }
  });
}

/* ───────── Adelantos y descuentos ───────── */

export function listarAdelantos(db: SQLiteDatabase, limite = 50): Promise<Adelanto[]> {
  return db.getAllAsync<Adelanto>(
    `SELECT d.id, d.trabajador_id, t.nombre, d.monto, d.fecha, d.nota FROM adelantos d
     JOIN trabajadores t ON t.id = d.trabajador_id
     ORDER BY d.fecha DESC, d.id DESC LIMIT ?`,
    limite,
  );
}

/** RN-08: adelantos y descuentos van a la misma tabla; el descuento lleva la nota «descuento». */
export async function crearAdelanto(
  db: SQLiteDatabase,
  trabajadorId: number,
  monto: number,
  fecha: string,
  nota: string | null,
): Promise<void> {
  await exigirAbierta(db, fecha);
  await db.runAsync('INSERT INTO adelantos (trabajador_id, monto, fecha, nota) VALUES (?, ?, ?, ?)', trabajadorId, monto, fecha, nota);
}

/* ───────── Planilla semanal ───────── */

type AsistenciaFila = { trabajador_id: number; estado: string; horas: number; jornal: number | null };
type AdelantoFila = { trabajador_id: number; monto: number };

/** Calcula la planilla de una semana con las reglas RN-01 a RN-06. */
export async function calcularPlanilla(db: SQLiteDatabase, desde: string, hasta: string): Promise<FilaPlanilla[]> {
  const [trabajadores, asistencias, adelantos, factor, previa] = await Promise.all([
    db.getAllAsync<Trabajador>('SELECT id, nombre, jornal_diario FROM trabajadores ORDER BY nombre COLLATE NOCASE'),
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
  // Un trabajador dado de baja con saldo pendiente sigue apareciendo hasta saldarse.
  for (const [id, saldo] of arrastres) {
    if (saldo > 0 && !resultado.some((r) => r.trabajador_id === id)) {
      const nombre = (await db.getFirstAsync<{ nombre: string }>('SELECT nombre FROM planilla_detalle WHERE trabajador_id = ? ORDER BY id DESC LIMIT 1', id))?.nombre;
      resultado.push({ trabajador_id: id, nombre: nombre ?? 'Ex trabajador', ...calcularSemana({ jornal: 0, asistencias: [], adelantos: [], arrastre: saldo, factor }) });
    }
  }
  return resultado.filter((r) => r.ganado > 0 || r.adelantos > 0 || r.arrastre > 0 || r.neto > 0);
}

/** Planilla ya cerrada con el detalle guardado (RN-07). */
export async function planillaCerrada(db: SQLiteDatabase, desde: string): Promise<{ planilla: PlanillaCerrada; filas: FilaPlanilla[] } | null> {
  const planilla = await db.getFirstAsync<PlanillaCerrada>('SELECT id, desde, hasta, total FROM planillas WHERE desde = ?', desde);
  if (!planilla) return null;
  const filas = await db.getAllAsync<FilaPlanilla>(
    `SELECT trabajador_id, nombre, dias, horas_extra AS horasExtra, basico, extras, (basico + extras) AS ganado, adelantos, arrastre, neto, saldo
     FROM planilla_detalle WHERE planilla_id = ? ORDER BY nombre COLLATE NOCASE`,
    planilla.id,
  );
  return { planilla, filas };
}

export async function cerrarPlanilla(db: SQLiteDatabase, desde: string, hasta: string, filas: FilaPlanilla[]): Promise<void> {
  if (await db.getFirstAsync('SELECT id FROM planillas WHERE desde = ?', desde)) throw new Error(MENSAJE_CERRADA);
  const total = filas.reduce((s, f) => s + f.neto, 0);
  await db.withTransactionAsync(async () => {
    const r = await db.runAsync('INSERT INTO planillas (desde, hasta, total) VALUES (?, ?, ?)', desde, hasta, Math.round(total * 100) / 100);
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
