import type { SQLiteDatabase } from 'expo-sqlite';

import { sembrarDemo } from '../../db/demo';
import { calcularPlanilla, listarFichas } from '../../db/consultas';
import { MIGRACIONES } from '../../db/schema';
import { crearRespaldo, leerRespaldo, MENSAJE_ARCHIVO_INVALIDO, restaurarRespaldo, resumenRespaldo, TOPE_FOTO } from '../respaldo';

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

  it('lleva las fotos dentro del archivo y al restaurar las marcas apuntan a las fotos nuevas', async () => {
    const origen = base();
    await sembrarDemo(origen, DIA);
    const [a, b, c] = await origen.getAllAsync<{ id: number }>('SELECT id FROM asistencias ORDER BY id LIMIT 3');
    await origen.runAsync("UPDATE asistencias SET foto_uri = 'file:///fotos/a.jpg' WHERE id = ?", a.id);
    await origen.runAsync("UPDATE asistencias SET foto_uri = 'file:///fotos/grande.jpg' WHERE id = ?", b.id);
    await origen.runAsync("UPDATE asistencias SET foto_uri = 'file:///fotos/borrada.jpg' WHERE id = ?", c.id);
    const disco: Record<string, string> = { 'file:///fotos/a.jpg': 'data:image/jpeg;base64,QUFB', 'file:///fotos/grande.jpg': `data:image/jpeg;base64,${'A'.repeat(TOPE_FOTO)}` };
    const r = await crearRespaldo(origen, 'demo', new Date(), async (uri) => disco[uri] ?? null);
    expect(r.version).toBe(2);
    expect(r.fotos).toEqual({ 'file:///fotos/a.jpg': 'data:image/jpeg;base64,QUFB' });
    expect(resumenRespaldo(r)).toMatchObject({ fotos: 1, fotosOmitidas: 2 });

    const destino = base();
    const guardadas: string[] = [];
    await restaurarRespaldo(destino, leerRespaldo(JSON.stringify(r)), async (dato) => {
      guardadas.push(dato);
      return 'file:///nuevo/foto-1.jpg';
    });
    expect(guardadas).toEqual(['data:image/jpeg;base64,QUFB']);
    expect(await destino.getFirstAsync('SELECT foto_uri FROM asistencias WHERE id = ?', a.id)).toEqual({ foto_uri: 'file:///nuevo/foto-1.jpg' });
    // La que no entró conserva su enlace viejo (se ve como foto no disponible).
    expect(await destino.getFirstAsync('SELECT foto_uri FROM asistencias WHERE id = ?', b.id)).toEqual({ foto_uri: 'file:///fotos/grande.jpg' });
  });

  it('lee los respaldos v1 sin fotos y rechaza fotos que no son imágenes', () => {
    expect(leerRespaldo('{"formato":"jornalcheck-respaldo","version":1,"tablas":{}}').fotos).toBeUndefined();
    expect(() => leerRespaldo('{"formato":"jornalcheck-respaldo","version":2,"tablas":{},"fotos":{"x":"javascript:alert(1)"}}')).toThrow(MENSAJE_ARCHIVO_INVALIDO);
  });
});
