import type { SQLiteDatabase } from 'expo-sqlite';

import { separarMarcas, type Evidencia } from '../lib/asistencia';
import { MENSAJE_SIN_FIRMA, firmaValida } from '../lib/firma';
import { exigirAbierta, type Adelanto, type Marca, type MarcaGuardada } from './comun';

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
