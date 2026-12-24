import type { SQLiteDatabase } from 'expo-sqlite';

import { leerAjuste } from './ajustes';
import { FACTOR_EXTRA, type LineaPlanilla } from '../lib/pago';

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

export const COLUMNAS_TRABAJADOR = 'id, nombre, jornal_diario, cuadrilla_id, oficio';

/* ───────── Planillas cerradas (RP-05) ───────── */

/** Planilla cerrada que contiene la fecha, si existe. */
export function planillaQueContiene(db: SQLiteDatabase, fecha: string): Promise<PlanillaCerrada | null> {
  return db.getFirstAsync<PlanillaCerrada>(
    'SELECT id, desde, hasta, total, cerrada_en, cerrada_por, factor FROM planillas WHERE ? BETWEEN desde AND hasta LIMIT 1',
    fecha,
  );
}

export async function exigirAbierta(db: SQLiteDatabase, fecha: string): Promise<void> {
  if (await planillaQueContiene(db, fecha)) throw new Error(MENSAJE_CERRADA);
}
