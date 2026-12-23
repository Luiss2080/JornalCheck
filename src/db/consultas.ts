import type { SQLiteDatabase } from 'expo-sqlite';

import { leerAjuste } from './ajustes';
import { calcularSemana, FACTOR_EXTRA, type LineaPlanilla } from '../lib/pago';
import { separarMarcas, type Evidencia } from '../lib/asistencia';
import { MENSAJE_SIN_FIRMA, firmaValida } from '../lib/firma';

export type Obra = { id: number; nombre: string; direccion: string | null; presentes: number; cuadrillas: number };
export type Cuadrilla = { id: number; nombre: string; obra_id: number | null; obra: string | null; miembros: number };
export type Trabajador = { id: number; nombre: string; jornal_diario: number; cuadrilla_id: number | null; oficio: string };
export type TrabajadorFicha = Trabajador & {
  telefono: string | null;
  documento: string | null;
  activo: number;
  cuadrilla: string | null;
  consentimiento_en?: string | null;
  anonimizado?: number;
};
export type Marca = { trabajador_id: number; estado: string; horas: number };
export type MarcaGuardada = Marca & {
  id: number;
  fecha: string;
  obra_id: number | null;
  hora: string | null;
  foto_uri: string | null;
  lat: number | null;
  lon: number | null;
  precision_m: number | null;
  sin_ubicacion: number;
  marcado_por: string | null;
  corregida: number;
};
export type Adelanto = {
  id: number;
  trabajador_id: number;
  nombre: string;
  monto: number;
  fecha: string;
  nota: string | null;
  tipo: 'adelanto' | 'descuento';
  firma: string | null;
  registrado_por: string | null;
};
export type FilaPlanilla = LineaPlanilla & { trabajador_id: number; nombre: string };
export type PlanillaCerrada = { id: number; desde: string; hasta: string; total: number; cerrada_en: string | null; cerrada_por: string | null; factor: number | null };

export const MENSAJE_CERRADA = 'Una semana cerrada no se edita. Registra el ajuste en la semana siguiente';
export const MENSAJE_CON_MOVIMIENTOS = 'Tiene asistencias o adelantos registrados. Dalo de baja en lugar de borrarlo';

/** Factor de horas extra: 1,5 salvo que se configure otro en Ajustes (RN-03). */
export async function factorExtra(db: SQLiteDatabase): Promise<number> {
  const valor = Number(await leerAjuste(db, 'factor_extra'));
  return Number.isFinite(valor) && valor > 0 ? valor : FACTOR_EXTRA;
}

/* ───────── Obras ───────── */

export function listarObras(db: SQLiteDatabase, hoy: string): Promise<Obra[]> {
  return db.getAllAsync<Obra>(
    `SELECT o.id, o.nombre, o.direccion,
       (SELECT COUNT(*) FROM asistencias a WHERE a.obra_id = o.id AND a.fecha = ? AND a.estado IN ('presente','medio_dia')) AS presentes,
       (SELECT COUNT(*) FROM cuadrillas c WHERE c.obra_id = o.id) AS cuadrillas
     FROM obras o ORDER BY o.nombre COLLATE NOCASE`,
    hoy,
  );
}

export async function crearObra(db: SQLiteDatabase, nombre: string, direccion: string | null): Promise<number> {
  if (await obraRepetida(db, nombre)) throw new Error(MENSAJE_OBRA_REPETIDA);
  const r = await db.runAsync('INSERT INTO obras (nombre, direccion) VALUES (?, ?)', nombre, direccion);
  return r.lastInsertRowId;
}

export async function editarObra(db: SQLiteDatabase, id: number, nombre: string, direccion: string | null): Promise<void> {
  if (await obraRepetida(db, nombre, id)) throw new Error(MENSAJE_OBRA_REPETIDA);
  await db.runAsync('UPDATE obras SET nombre = ?, direccion = ? WHERE id = ?', nombre, direccion, id);
}

/** Borrar una obra no borra asistencias: quedan sin obra asignada. */
export async function borrarObra(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM obras WHERE id = ?', id);
}

/* ───────── Cuadrillas (HU-01) ───────── */

export function listarCuadrillas(db: SQLiteDatabase): Promise<Cuadrilla[]> {
  return db.getAllAsync<Cuadrilla>(
    `SELECT c.id, c.nombre, c.obra_id, o.nombre AS obra,
       (SELECT COUNT(*) FROM trabajadores t WHERE t.cuadrilla_id = c.id AND t.activo = 1) AS miembros
     FROM cuadrillas c LEFT JOIN obras o ON o.id = c.obra_id ORDER BY c.nombre COLLATE NOCASE`,
  );
}

export async function guardarCuadrilla(db: SQLiteDatabase, id: number | null, datos: { nombre: string; obra_id: number | null }): Promise<number> {
  if (id == null) {
    const r = await db.runAsync('INSERT INTO cuadrillas (nombre, obra_id) VALUES (?, ?)', datos.nombre, datos.obra_id);
    return r.lastInsertRowId;
  }
  await db.runAsync('UPDATE cuadrillas SET nombre = ?, obra_id = ? WHERE id = ?', datos.nombre, datos.obra_id, id);
  return id;
}

/** Borrar una cuadrilla deja a sus trabajadores «sin cuadrilla»; no borra a nadie. */
export async function borrarCuadrilla(db: SQLiteDatabase, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE trabajadores SET cuadrilla_id = NULL WHERE cuadrilla_id = ?', id);
    await db.runAsync('DELETE FROM cuadrillas WHERE id = ?', id);
  });
}

/* ───────── Planillas cerradas (RP-05) ───────── */

/** Planilla cerrada que contiene la fecha, si existe. */
export function planillaQueContiene(db: SQLiteDatabase, fecha: string): Promise<PlanillaCerrada | null> {
  return db.getFirstAsync<PlanillaCerrada>(
    'SELECT id, desde, hasta, total, cerrada_en, cerrada_por, factor FROM planillas WHERE ? BETWEEN desde AND hasta LIMIT 1',
    fecha,
  );
}

async function exigirAbierta(db: SQLiteDatabase, fecha: string): Promise<void> {
  if (await planillaQueContiene(db, fecha)) throw new Error(MENSAJE_CERRADA);
}

/* ───────── Trabajadores ───────── */

const COLUMNAS_TRABAJADOR = 'id, nombre, jornal_diario, cuadrilla_id, oficio';

/** Trabajadores activos (los que aparecen al marcar asistencia o anotar adelantos). */
export function listarTrabajadores(db: SQLiteDatabase): Promise<Trabajador[]> {
  return db.getAllAsync<Trabajador>(`SELECT ${COLUMNAS_TRABAJADOR} FROM trabajadores WHERE activo = 1 ORDER BY nombre COLLATE NOCASE`);
}

export function listarFichas(db: SQLiteDatabase): Promise<TrabajadorFicha[]> {
  return db.getAllAsync<TrabajadorFicha>(
    `SELECT t.id, t.nombre, t.telefono, t.documento, t.jornal_diario, t.activo, t.cuadrilla_id, t.oficio, c.nombre AS cuadrilla
     FROM trabajadores t LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id
     ORDER BY t.activo DESC, t.nombre COLLATE NOCASE`,
  );
}

export function obtenerFicha(db: SQLiteDatabase, id: number): Promise<TrabajadorFicha | null> {
  return db.getFirstAsync<TrabajadorFicha>(
    `SELECT t.id, t.nombre, t.telefono, t.documento, t.jornal_diario, t.activo, t.cuadrilla_id, t.oficio, t.consentimiento_en, t.anonimizado, c.nombre AS cuadrilla
     FROM trabajadores t LEFT JOIN cuadrillas c ON c.id = t.cuadrilla_id WHERE t.id = ?`,
    id,
  );
}

export type DatosFicha = {
  nombre: string;
  telefono: string | null;
  jornal: number;
  oficio?: string;
  cuadrilla_id?: number | null;
  documento?: string | null;
  /** Fecha ISO en que el trabajador aceptó que se guarden su foto, ubicación y firma (obligatoria al dar de alta). */
  consentimiento_en?: string | null;
};

export const MENSAJE_SIN_CONSENTIMIENTO = 'Confirma que el trabajador aceptó que se guarden su foto, ubicación y firma';
export const MENSAJE_DOCUMENTO_REPETIDO = 'Ya hay un trabajador con ese carnet';
export const MENSAJE_OBRA_REPETIDA = 'Ya hay una obra con ese nombre';

/** Carnet sin espacios ni guiones y en mayúsculas, para comparar («6234501 sc» = «6234501SC»). */
export const normalizarDocumento = (d: string) => d.replace(/[\s-]/g, '').toUpperCase();

/** Nombre del trabajador que ya usa ese carnet (otro que `id`), o null. */
export async function documentoRepetido(db: SQLiteDatabase, documento: string | null | undefined, id: number | null = null): Promise<string | null> {
  if (!documento?.trim()) return null;
  const filas = await db.getAllAsync<{ id: number; nombre: string; documento: string }>('SELECT id, nombre, documento FROM trabajadores WHERE documento IS NOT NULL AND id IS NOT ?', id);
  const buscado = normalizarDocumento(documento);
  return filas.find((f) => normalizarDocumento(f.documento) === buscado)?.nombre ?? null;
}

/** Si ya hay otra obra (que no sea `id`) con el mismo nombre, sin distinguir mayúsculas ni espacios extra. */
export async function obraRepetida(db: SQLiteDatabase, nombre: string, id: number | null = null): Promise<boolean> {
  const limpio = nombre.trim().replace(/\s+/g, ' ');
  return !!(await db.getFirstAsync('SELECT 1 AS si FROM obras WHERE nombre = ? COLLATE NOCASE AND id IS NOT ?', limpio, id));
}

/** Crea (id null) o actualiza. Cambiar el jornal no toca los días ya marcados (cada asistencia guarda el suyo). */
export async function guardarFicha(db: SQLiteDatabase, id: number | null, datos: DatosFicha): Promise<number> {
  const oficio = datos.oficio ?? 'ayudante';
  const cuadrilla = datos.cuadrilla_id ?? null;
  const documento = datos.documento ?? null;
  if (await documentoRepetido(db, documento, id)) throw new Error(MENSAJE_DOCUMENTO_REPETIDO);
  if (id == null) {
    if (!datos.consentimiento_en) throw new Error(MENSAJE_SIN_CONSENTIMIENTO);
    const r = await db.runAsync(
      'INSERT INTO trabajadores (nombre, telefono, jornal_diario, oficio, cuadrilla_id, documento, consentimiento_en) VALUES (?, ?, ?, ?, ?, ?, ?)',
      datos.nombre,
      datos.telefono,
      datos.jornal,
      oficio,
      cuadrilla,
      documento,
      datos.consentimiento_en,
    );
    return r.lastInsertRowId;
  }
  await db.runAsync(
    'UPDATE trabajadores SET nombre = ?, telefono = ?, jornal_diario = ?, oficio = ?, cuadrilla_id = ?, documento = ? WHERE id = ?',
    datos.nombre,
    datos.telefono,
    datos.jornal,
    oficio,
    cuadrilla,
    documento,
    id,
  );
  return id;
}

/** Dar de baja no borra nada: sigue en la planilla mientras tenga movimientos o saldo pendiente. */
export async function cambiarActivo(db: SQLiteDatabase, id: number, activo: boolean): Promise<void> {
  await db.runAsync('UPDATE trabajadores SET activo = ? WHERE id = ?', activo ? 1 : 0, id);
}

export async function tieneMovimientos(db: SQLiteDatabase, id: number): Promise<boolean> {
  const fila = await db.getFirstAsync<{ n: number }>(
    'SELECT (SELECT COUNT(*) FROM asistencias WHERE trabajador_id = ?) + (SELECT COUNT(*) FROM adelantos WHERE trabajador_id = ?) AS n',
    id,
    id,
  );
  return (fila?.n ?? 0) > 0;
}

/** Solo se borra a quien no tiene movimientos; si los tiene, se da de baja (los registros firmados se conservan). */
export const MENSAJE_ANONIMIZAR_ACTIVO = 'Primero dalo de baja';

/**
 * Borra los datos personales de un trabajador dado de baja que tiene movimientos (no se puede borrar del todo
 * porque sus marcas y adelantos firmados son la constancia de lo pagado): el nombre pasa a «Trabajador N»,
 * se quitan teléfono y carnet, sale de favoritos y su nombre se cambia también en las planillas cerradas.
 */
export async function anonimizarTrabajador(db: SQLiteDatabase, id: number): Promise<void> {
  const fila = await db.getFirstAsync<{ activo: number }>('SELECT activo FROM trabajadores WHERE id = ?', id);
  if (!fila) return;
  if (fila.activo) throw new Error(MENSAJE_ANONIMIZAR_ACTIVO);
  const nombre = `Trabajador ${id}`;
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE trabajadores SET nombre = ?, telefono = NULL, documento = NULL, anonimizado = 1 WHERE id = ?', nombre, id);
    await db.runAsync('UPDATE planilla_detalle SET nombre = ? WHERE trabajador_id = ?', nombre, id);
    await db.runAsync('DELETE FROM favoritos WHERE trabajador_id = ?', id);
  });
}

export async function borrarFicha(db: SQLiteDatabase, id: number): Promise<void> {
  if (await tieneMovimientos(db, id)) throw new Error(MENSAJE_CON_MOVIMIENTOS);
  await db.runAsync('DELETE FROM trabajadores WHERE id = ?', id);
}

/* ───────── Asistencia (HU-01, HU-02, HU-03) ───────── */

const COLUMNAS_MARCA =
  'id, trabajador_id, fecha, obra_id, estado, horas, hora, foto_uri, lat, lon, precision_m, sin_ubicacion, marcado_por, corregida';

export function marcasDelDia(db: SQLiteDatabase, fecha: string): Promise<MarcaGuardada[]> {
  return db.getAllAsync<MarcaGuardada>(`SELECT ${COLUMNAS_MARCA} FROM asistencias WHERE fecha = ?`, fecha);
}

export function asistenciasDeTrabajador(db: SQLiteDatabase, trabajadorId: number, limite = 30): Promise<(MarcaGuardada & { obra: string | null })[]> {
  return db.getAllAsync(
    `SELECT a.id, a.trabajador_id, a.fecha, a.obra_id, a.estado, a.horas, a.hora, a.foto_uri, a.lat, a.lon, a.precision_m,
       a.sin_ubicacion, a.marcado_por, a.corregida, o.nombre AS obra
     FROM asistencias a LEFT JOIN obras o ON o.id = a.obra_id
     WHERE a.trabajador_id = ? ORDER BY a.fecha DESC LIMIT ?`,
    trabajadorId,
    limite,
  );
}

/**
 * Marca la asistencia de un grupo con la misma evidencia (foto, hora y ubicación).
 * RP-01: a quien ya tiene marca ese día no se lo vuelve a marcar; se devuelve en `omitidos`.
 */
export async function guardarAsistencias(
  db: SQLiteDatabase,
  obraId: number | null,
  fecha: string,
  marcas: Marca[],
  evidencia: Evidencia = {},
): Promise<{ guardados: number; omitidos: number[] }> {
  await exigirAbierta(db, fecha);
  const existentes = await marcasDelDia(db, fecha);
  const { nuevas, omitidos } = separarMarcas(
    existentes.map((m) => m.trabajador_id),
    marcas,
  );
  await db.withTransactionAsync(async () => {
    for (const m of nuevas) {
      await db.runAsync(
        `INSERT INTO asistencias (trabajador_id, obra_id, fecha, horas, estado, jornal, hora, foto_uri, lat, lon, precision_m, sin_ubicacion, marcado_por)
         VALUES (?, ?, ?, ?, ?, (SELECT jornal_diario FROM trabajadores WHERE id = ?), ?, ?, ?, ?, ?, ?, ?)`,
        m.trabajador_id,
        obraId,
        fecha,
        m.horas,
        m.estado,
        m.trabajador_id,
        evidencia.hora ?? null,
        evidencia.foto_uri ?? null,
        evidencia.lat ?? null,
        evidencia.lon ?? null,
        evidencia.precision_m ?? null,
        evidencia.lat == null ? 1 : 0,
        evidencia.marcado_por ?? null,
      );
    }
  });
  return { guardados: nuevas.length, omitidos };
}

/** Corrección explícita de una marca (con confirmación en la pantalla). Queda señalada como corregida. */
export async function corregirAsistencia(db: SQLiteDatabase, id: number, estado: string, horas: number): Promise<void> {
  const marca = await db.getFirstAsync<{ fecha: string }>('SELECT fecha FROM asistencias WHERE id = ?', id);
  if (!marca) throw new Error('La marca ya no existe');
  await exigirAbierta(db, marca.fecha);
  await db.runAsync('UPDATE asistencias SET estado = ?, horas = ?, corregida = 1 WHERE id = ?', estado, horas, id);
}

/* ───────── Adelantos y descuentos (HU-04) ───────── */

const COLUMNAS_ADELANTO = 'd.id, d.trabajador_id, t.nombre, d.monto, d.fecha, d.nota, d.tipo, d.firma, d.registrado_por';

export function listarAdelantos(db: SQLiteDatabase, limite = 100, trabajadorId?: number): Promise<Adelanto[]> {
  if (trabajadorId != null) {
    return db.getAllAsync<Adelanto>(
      `SELECT ${COLUMNAS_ADELANTO} FROM adelantos d JOIN trabajadores t ON t.id = d.trabajador_id
       WHERE d.trabajador_id = ? ORDER BY d.fecha DESC, d.id DESC LIMIT ?`,
      trabajadorId,
      limite,
    );
  }
  return db.getAllAsync<Adelanto>(
    `SELECT ${COLUMNAS_ADELANTO} FROM adelantos d JOIN trabajadores t ON t.id = d.trabajador_id
     ORDER BY d.fecha DESC, d.id DESC LIMIT ?`,
    limite,
  );
}

export type NuevoAdelanto = {
  trabajadorId: number;
  monto: number;
  fecha: string;
  nota?: string | null;
  tipo?: 'adelanto' | 'descuento';
  /** Trazos de la firma del trabajador (obligatoria en los adelantos, RP-04). */
  firma?: string | null;
  registradoPor?: string | null;
};

/** RN-08: adelantos y descuentos restan en la planilla. RP-04: sin firma no se guarda el adelanto. */
export async function crearAdelanto(db: SQLiteDatabase, a: NuevoAdelanto): Promise<number> {
  const tipo = a.tipo ?? 'adelanto';
  if (!(a.monto > 0)) throw new Error('El monto debe ser mayor que cero');
  if (tipo === 'adelanto' && !firmaValida(a.firma)) throw new Error(MENSAJE_SIN_FIRMA);
  await exigirAbierta(db, a.fecha);
  const r = await db.runAsync(
    'INSERT INTO adelantos (trabajador_id, monto, fecha, nota, tipo, firma, registrado_por) VALUES (?, ?, ?, ?, ?, ?, ?)',
    a.trabajadorId,
    a.monto,
    a.fecha,
    a.nota ?? null,
    tipo,
    a.firma ?? null,
    a.registradoPor ?? null,
  );
  return r.lastInsertRowId;
}

/** Anular un adelanto solo se puede mientras su semana esté abierta (RP-05). */
export async function borrarAdelanto(db: SQLiteDatabase, id: number): Promise<void> {
  const fila = await db.getFirstAsync<{ fecha: string }>('SELECT fecha FROM adelantos WHERE id = ?', id);
  if (!fila) return;
  await exigirAbierta(db, fila.fecha);
  await db.runAsync('DELETE FROM adelantos WHERE id = ?', id);
}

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
