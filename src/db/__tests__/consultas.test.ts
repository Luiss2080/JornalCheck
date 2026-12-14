/** Prueba de integración: las consultas reales sobre un SQLite en memoria (node:sqlite). */
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  calcularPlanilla,
  cambiarActivo,
  cerrarPlanilla,
  crearAdelanto,
  crearObra,
  guardarFicha,
  listarTrabajadores,
  guardarAsistencias,
  listarObras,
  MENSAJE_CERRADA,
  planillaCerrada,
} from '../consultas';
import { guardarAjuste } from '../ajustes';
import { MIGRACIONES } from '../schema';

type Sentencia = { all: (...p: never[]) => unknown[]; get: (...p: never[]) => unknown; run: (...p: never[]) => { changes: number | bigint; lastInsertRowid: number | bigint } };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (ruta: string) => { exec: (sql: string) => void; prepare: (sql: string) => Sentencia };
};

function crearBase(): SQLiteDatabase {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  for (const m of MIGRACIONES) sqlite.exec(m);
  const params = (args: unknown[]) => (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) as never[];
  return {
    getAllAsync: async (sql: string, ...args: unknown[]) => sqlite.prepare(sql).all(...params(args)),
    getFirstAsync: async (sql: string, ...args: unknown[]) => sqlite.prepare(sql).get(...params(args)) ?? null,
    runAsync: async (sql: string, ...args: unknown[]) => {
      const r = sqlite.prepare(sql).run(...params(args));
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    withTransactionAsync: async (tarea: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await tarea();
        sqlite.exec('COMMIT');
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as SQLiteDatabase;
}

async function escenario() {
  const db = crearBase();
  await crearObra(db, 'Casa Pérez', null);
  await db.runAsync("INSERT INTO trabajadores (nombre, jornal_diario) VALUES ('Juan', 100), ('Ana', 80)");
  return db;
}

// Semana lunes 2026-12-14 a domingo 2026-12-20
const LUNES = '2026-12-14';
const MARTES = '2026-12-15';

describe('asistencia (RN-04)', () => {
  it('volver a marcar el mismo día reemplaza, no duplica', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'falta', horas: 0 }]);
    const filas = await db.getAllAsync<{ estado: string }>('SELECT estado FROM asistencias WHERE trabajador_id = 1');
    expect(filas).toEqual([{ estado: 'falta' }]);
  });

  it('cuenta presentes por obra en la lista de obras', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [
      { trabajador_id: 1, estado: 'presente', horas: 8 },
      { trabajador_id: 2, estado: 'falta', horas: 0 },
    ]);
    expect((await listarObras(db, LUNES))[0].presentes).toBe(1);
  });
});

describe('planilla (CP-04, RN-05 a RN-08)', () => {
  it('suma días, extras y resta adelantos y descuentos', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [
      { trabajador_id: 1, estado: 'presente', horas: 10 },
      { trabajador_id: 2, estado: 'medio_dia', horas: 4 },
    ]);
    await guardarAsistencias(db, 1, MARTES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await crearAdelanto(db, 1, 30, LUNES, null);
    await crearAdelanto(db, 1, 20, MARTES, 'descuento');

    const filas = await calcularPlanilla(db, LUNES, '2026-12-20');
    const juan = filas.find((f) => f.nombre === 'Juan')!;
    // 2 días × 100 + 2 h extra × 18,75 = 237,5 − 50
    expect(juan).toMatchObject({ dias: 2, extras: 37.5, adelantos: 50, neto: 187.5 });
    expect(filas.find((f) => f.nombre === 'Ana')).toMatchObject({ dias: 0.5, neto: 40 });
  });

  it('RN-07: una planilla cerrada no admite cambios en sus fechas', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await cerrarPlanilla(db, LUNES, '2026-12-20', await calcularPlanilla(db, LUNES, '2026-12-20'));

    await expect(guardarAsistencias(db, 1, MARTES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }])).rejects.toThrow(MENSAJE_CERRADA);
    await expect(crearAdelanto(db, 1, 10, MARTES, null)).rejects.toThrow(MENSAJE_CERRADA);
    await expect(cerrarPlanilla(db, LUNES, '2026-12-20', [])).rejects.toThrow(MENSAJE_CERRADA);
    expect((await planillaCerrada(db, LUNES))?.planilla.total).toBe(100);
  });

  it('RN-06: el saldo negativo se arrastra a la semana siguiente', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await crearAdelanto(db, 1, 160, LUNES, null);
    const semana1 = await calcularPlanilla(db, LUNES, '2026-12-20');
    expect(semana1.find((f) => f.nombre === 'Juan')).toMatchObject({ neto: 0, saldo: 60 });
    await cerrarPlanilla(db, LUNES, '2026-12-20', semana1);

    await guardarAsistencias(db, 1, '2026-12-21', [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    const semana2 = await calcularPlanilla(db, '2026-12-21', '2026-12-27');
    expect(semana2.find((f) => f.nombre === 'Juan')).toMatchObject({ arrastre: 60, neto: 40, saldo: 0 });
  });

  it('una planilla sin movimientos queda vacía', async () => {
    const db = await escenario();
    expect(await calcularPlanilla(db, LUNES, '2026-12-20')).toEqual([]);
  });
});

describe('trabajadores y ajustes', () => {
  it('cambiar el jornal no es retroactivo', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await guardarFicha(db, 1, { nombre: 'Juan', telefono: null, jornal: 150 });
    await guardarAsistencias(db, 1, MARTES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);

    const juan = (await calcularPlanilla(db, LUNES, '2026-12-20')).find((f) => f.nombre === 'Juan')!;
    expect(juan.basico).toBe(250); // 100 del lunes + 150 del martes
  });

  it('dar de baja lo saca de la asistencia pero conserva su planilla', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await cambiarActivo(db, 1, false);

    expect((await listarTrabajadores(db)).map((t) => t.nombre)).toEqual(['Ana']);
    expect((await calcularPlanilla(db, LUNES, '2026-12-20')).map((f) => f.nombre)).toEqual(['Juan']);
  });

  it('RN-03: el factor de horas extra se toma de Ajustes', async () => {
    const db = await escenario();
    await guardarAjuste(db, 'factor_extra', '2');
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 10 }]);
    const juan = (await calcularPlanilla(db, LUNES, '2026-12-20')).find((f) => f.nombre === 'Juan')!;
    expect(juan.extras).toBe(50); // 2 h × 12,5 × 2
  });
});
