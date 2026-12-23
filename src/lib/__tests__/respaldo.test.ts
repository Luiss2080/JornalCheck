import type { SQLiteDatabase } from 'expo-sqlite';

import { sembrarDemo } from '../../db/demo';
import { calcularPlanilla, listarFichas } from '../../db/consultas';
import { MIGRACIONES } from '../../db/schema';
import { crearRespaldo, leerRespaldo, MENSAJE_ARCHIVO_INVALIDO, restaurarRespaldo, resumenRespaldo } from '../respaldo';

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

const HOY = '2026-12-16';
const DIA = new Date('2026-12-16T12:00:00');

describe('respaldo (HU-06)', () => {
  it('lo que se respalda se restaura igual en otra base', async () => {
    const origen = base();
    await sembrarDemo(origen, DIA);
    const r = await crearRespaldo(origen, 'demo', new Date('2026-12-16T20:00:00Z'));
    const texto = JSON.stringify(r);

    const destino = base();
    await destino.runAsync("INSERT INTO trabajadores (nombre, jornal_diario) VALUES ('Se borra', 1)");
    await restaurarRespaldo(destino, leerRespaldo(texto));

    expect(await listarFichas(destino)).toEqual(await listarFichas(origen));
    expect(await calcularPlanilla(destino, '2026-12-14', '2026-12-20')).toEqual(await calcularPlanilla(origen, '2026-12-14', '2026-12-20'));
    expect(resumenRespaldo(r).trabajadores).toBe((await listarFichas(origen)).length);
    expect(resumenRespaldo(r).asistencias).toBeGreaterThan(0);
  });

  it('rechaza archivos que no son respaldos', () => {
    expect(() => leerRespaldo('hola')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo('{"formato":"otro","tablas":{}}')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo('{"formato":"jornalcheck-respaldo","version":1,"tablas":{"obras":"x"}}')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
    expect(() => leerRespaldo('{"formato":"jornalcheck-respaldo","version":9,"tablas":{}}')).toThrow(/versión más nueva/);
  });

  it('si algo falla al restaurar no se pierde nada', async () => {
    const db = base();
    await sembrarDemo(db, DIA);
    const antes = await listarFichas(db);
    // Asistencia de un trabajador que no existe: viola la clave foránea y revierte todo.
    const malo = leerRespaldo(JSON.stringify({ formato: 'jornalcheck-respaldo', version: 1, tablas: { asistencias: [{ id: 1, trabajador_id: 999, obra_id: 999, fecha: HOY, estado: 'presente', horas: 8 }] } }));
    await expect(restaurarRespaldo(db, malo)).rejects.toThrow();
    expect(await listarFichas(db)).toEqual(antes);
  });
});
