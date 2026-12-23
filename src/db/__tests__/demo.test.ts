import type { SQLiteDatabase } from 'expo-sqlite';

import { sembrarDemo } from '../demo';
import { calcularPlanilla, listarAdelantos, listarCuadrillas, listarFichas, listarPlanillasCerradas, marcasDelDia } from '../consultas';
import { guardarAjuste, leerAjuste } from '../ajustes';
import { MIGRACIONES } from '../schema';
import { firmaValida } from '../../lib/firma';
import { firmaDemo, CUENTAS_DEMO } from '../../lib/demo';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (ruta: string) => { exec: (s: string) => void; prepare: (s: string) => { all: (...p: never[]) => unknown[]; get: (...p: never[]) => unknown; run: (...p: never[]) => { lastInsertRowid: number | bigint; changes: number | bigint } } } };

function base(): SQLiteDatabase {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  for (const m of MIGRACIONES) sqlite.exec(m);
  return {
    getAllAsync: async (sql: string, ...a: never[]) => sqlite.prepare(sql).all(...a),
    getFirstAsync: async (sql: string, ...a: never[]) => sqlite.prepare(sql).get(...a) ?? null,
    runAsync: async (sql: string, ...a: never[]) => {
      const r = sqlite.prepare(sql).run(...a);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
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

describe('datos de demostración', () => {
  it('siembra una vez: cuadrillas, dos semanas cerradas y la semana en curso', async () => {
    const db = base();
    const martes = new Date(2026, 11, 22, 10);
    expect(await sembrarDemo(db, martes)).toBe(true);
    expect(await sembrarDemo(db, martes)).toBe(false);

    expect((await listarCuadrillas(db)).map((c) => [c.nombre, c.miembros])).toEqual([
      ['Acabados', 3],
      ['Albañilería', 3],
      ['Estructura', 4],
    ]);
    const cerradas = await listarPlanillasCerradas(db);
    expect(cerradas.map((p) => p.desde)).toEqual(['2026-12-14', '2026-12-07']);
    expect(cerradas.every((p) => p.total > 0)).toBe(true);
    // Hoy solo está marcada la cuadrilla Estructura (4 personas): el capataz marca el resto.
    expect(await marcasDelDia(db, '2026-12-22')).toHaveLength(4);
    expect((await calcularPlanilla(db, '2026-12-21', '2026-12-27')).length).toBeGreaterThan(5);
    // La semana en curso ya tiene adelantos firmados aunque hoy sea martes.
    expect((await listarAdelantos(db, 50)).some((a) => a.fecha >= '2026-12-21')).toBe(true);
  });

  it('si la siembra se cortó a mitad, la vuelve a hacer completa', async () => {
    const db = base();
    const martes = new Date(2026, 11, 22, 10);
    await guardarAjuste(db, 'demo_en_curso', '1');
    await db.runAsync("INSERT INTO trabajadores (nombre, jornal_diario) VALUES ('A medias', 100)");
    expect(await sembrarDemo(db, martes)).toBe(true);
    const fichas = await listarFichas(db);
    expect(fichas.some((f) => f.nombre === 'A medias')).toBe(false);
    expect(fichas.filter((f) => !f.activo).map((f) => f.nombre)).toEqual(['Hugo Salvatierra']);
    expect(await leerAjuste(db, 'demo_en_curso')).toBeNull();
  });

  it('las firmas de demostración son válidas y las cuentas cubren los dos roles y la vacía', () => {
    expect(firmaValida(firmaDemo(3))).toBe(true);
    expect(new Set(CUENTAS_DEMO.map((c) => c.rol))).toEqual(new Set(['contratista', 'capataz']));
    expect(CUENTAS_DEMO.some((c) => c.empresa === 'vacia')).toBe(true);
  });
});
