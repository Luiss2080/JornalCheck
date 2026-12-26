/** Avisos, favoritos, reportes, historial y estadísticas sobre un SQLite en memoria (node:sqlite). */
import type { SQLiteDatabase } from 'expo-sqlite';

import { cerrarPlanilla, crearAdelanto, guardarCuadrilla, guardarAsistencias, crearObra } from '../consultas';
import {
  alternarFavorito,
  asistenciaPorDia,
  borrarAviso,
  borrarReporte,
  cambiarEstadoReporte,
  contarNoLeidos,
  costoPorObra,
  crearReporte,
  esFavorito,
  generarAvisos,
  historial,
  horasExtraPorSemana,
  listarAvisos,
  listarFavoritos,
  listarReportes,
  marcarLeido,
  marcarTodosLeidos,
  masJornales,
  tiposVisibles,
  validarReporte,
} from '../extras';
import { MIGRACIONES } from '../schema';
import { trazosATexto } from '../../lib/firma';

const FIRMA = trazosATexto([Array.from({ length: 12 }, (_, i) => ({ x: i * 8, y: 20 + (i % 3) * 6 }))], 300, 150);

type Sentencia = { all: (...p: never[]) => unknown[]; get: (...p: never[]) => unknown; run: (...p: never[]) => { changes: number | bigint; lastInsertRowid: number | bigint } };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (ruta: string) => { exec: (sql: string) => void; prepare: (sql: string) => Sentencia } };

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

// Viernes 18/12/2026 a las 10:00; la semana va del lunes 14 al domingo 20.
const VIERNES = new Date(2026, 11, 18, 10);
const HOY = '2026-12-18';

async function escenario() {
  const db = crearBase();
  const obra = await crearObra(db, 'Mirador', null);
  const cuadrilla = await guardarCuadrilla(db, null, { nombre: 'Estructura', obra_id: obra });
  await db.runAsync('INSERT INTO trabajadores (nombre, jornal_diario, cuadrilla_id) VALUES (?, 160, ?), (?, 120, ?)', 'Juan', cuadrilla, 'Ana', cuadrilla);
  return { db, obra, cuadrilla };
}

describe('avisos', () => {
  it('crea los avisos de semana, adelantos y cuadrillas sin repetirlos', async () => {
    const { db } = await escenario();
    await crearAdelanto(db, { trabajadorId: 1, monto: 50, fecha: HOY, firma: FIRMA, nota: 'Pasaje' });
    expect(await generarAvisos(db, { ahora: VIERNES })).toBe(3);
    expect(await generarAvisos(db, { ahora: VIERNES })).toBe(0);
    const avisos = await listarAvisos(db);
    expect(avisos.map((a) => a.tipo).sort()).toEqual(['adelanto', 'asistencia', 'semana']);
    expect(avisos.find((a) => a.tipo === 'adelanto')).toMatchObject({ titulo: 'Adelanto de Bs 50,00', ruta: '/ficha/1' });
    expect(await contarNoLeidos(db)).toBe(3);
    expect(await contarNoLeidos(db, ['adelanto'])).toBe(1);
    expect(await listarAvisos(db, [])).toEqual([]);
  });

  it('el capataz no recibe el aviso de cierre y una cuadrilla completa deja su aviso leído', async () => {
    const { db } = await escenario();
    await generarAvisos(db, { ahora: VIERNES, contratista: false });
    expect((await listarAvisos(db)).map((a) => a.tipo)).toEqual(['asistencia']);
    await guardarAsistencias(db, null, HOY, [
      { trabajador_id: 1, estado: 'presente', horas: 8 },
      { trabajador_id: 2, estado: 'presente', horas: 8 },
    ]);
    await generarAvisos(db, { ahora: VIERNES, contratista: false });
    expect(await contarNoLeidos(db)).toBe(0);
  });

  it('no avisa el cierre si la semana ya está cerrada, pero sí la semana anterior abierta', async () => {
    const { db } = await escenario();
    await guardarAsistencias(db, null, '2026-12-09', [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await cerrarPlanilla(db, '2026-12-14', '2026-12-20', []);
    await generarAvisos(db, { ahora: VIERNES });
    const semana = (await listarAvisos(db, ['semana'])).map((a) => a.clave);
    expect(semana).toEqual(['pendiente:2026-12-07']);
  });

  it('marca leído, marca todos, borra y deshace el borrado', async () => {
    const { db } = await escenario();
    await generarAvisos(db, { ahora: VIERNES });
    const [primero] = await listarAvisos(db);
    await marcarLeido(db, primero.id);
    expect(await contarNoLeidos(db)).toBe(1);
    await marcarTodosLeidos(db);
    expect(await contarNoLeidos(db)).toBe(0);
    await borrarAviso(db, primero.id);
    expect((await listarAvisos(db)).some((a) => a.id === primero.id)).toBe(false);
    // Borrado no vuelve a generarse
    await generarAvisos(db, { ahora: VIERNES });
    expect((await listarAvisos(db)).some((a) => a.clave === primero.clave)).toBe(false);
    await borrarAviso(db, primero.id, false);
    expect((await listarAvisos(db)).some((a) => a.id === primero.id)).toBe(true);
  });
});

describe('avisos por usuario', () => {
  it('leído y borrado son de cada usuario', async () => {
    const { db } = await escenario();
    await generarAvisos(db, { ahora: VIERNES });
    const [primero] = await listarAvisos(db, undefined, 1);
    await marcarLeido(db, primero.id, true, 1);
    await borrarAviso(db, primero.id, true, 1);
    expect(await contarNoLeidos(db, undefined, 1)).toBe(1);
    // El otro usuario lo sigue viendo sin leer.
    expect(await contarNoLeidos(db, undefined, 2)).toBe(2);
    expect((await listarAvisos(db, undefined, 2)).find((a) => a.id === primero.id)).toMatchObject({ leido: 0 });
    await marcarTodosLeidos(db, 2);
    expect(await contarNoLeidos(db, undefined, 2)).toBe(0);
    expect(await contarNoLeidos(db, undefined, 1)).toBe(1);
    await marcarLeido(db, primero.id, false, 2);
    expect(await contarNoLeidos(db, undefined, 2)).toBe(1);
  });

  it('el aviso que el sistema da por resuelto queda leído para todos', async () => {
    const { db } = await escenario();
    await generarAvisos(db, { ahora: VIERNES });
    await guardarAsistencias(db, null, HOY, [
      { trabajador_id: 1, estado: 'presente', horas: 8 },
      { trabajador_id: 2, estado: 'presente', horas: 8 },
    ]);
    await generarAvisos(db, { ahora: VIERNES });
    for (const u of [1, 2]) expect(await contarNoLeidos(db, ['asistencia'], u)).toBe(0);
  });

  it('el capataz no ve los avisos de cierre de semana', () => {
    expect(tiposVisibles([], false)).toEqual(['adelanto', 'asistencia', 'reporte']);
    expect(tiposVisibles(['reporte'], true)).toEqual(['semana', 'adelanto', 'asistencia']);
  });
});

describe('favoritos', () => {
  it('agrega, lista y quita', async () => {
    const { db } = await escenario();
    expect(await alternarFavorito(db, 2)).toBe(true);
    expect(await esFavorito(db, 2)).toBe(true);
    expect(await listarFavoritos(db)).toEqual([expect.objectContaining({ id: 2, nombre: 'Ana', cuadrilla: 'Estructura' })]);
    expect(await alternarFavorito(db, 2)).toBe(false);
    expect(await listarFavoritos(db)).toEqual([]);
  });

  it('se borra solo si se borra el trabajador', async () => {
    const { db } = await escenario();
    await alternarFavorito(db, 1);
    await db.runAsync('DELETE FROM trabajadores WHERE id = 1');
    expect(await listarFavoritos(db)).toEqual([]);
  });
});

describe('reportes', () => {
  it('valida, crea y sigue el estado con un aviso por cambio', async () => {
    const { db } = await escenario();
    expect(validarReporte('', 'corto')).toEqual({ tema: 'Elige un tema', detalle: 'Cuenta qué pasó en al menos 10 caracteres' });
    await expect(crearReporte(db, { tema: 'Asistencia', detalle: 'corto' })).rejects.toThrow('al menos 10');
    const id = await crearReporte(db, { tema: 'Asistencia', detalle: 'La foto de Juan no se guardó', creadoPor: 'Marcos' });
    expect((await listarReportes(db))[0]).toMatchObject({ id, estado: 'abierto', creado_por: 'Marcos' });
    await cambiarEstadoReporte(db, id, 'resuelto', 'Ya se corrigió la marca', VIERNES);
    expect((await listarReportes(db))[0]).toMatchObject({ estado: 'resuelto', respuesta: 'Ya se corrigió la marca' });
    expect(await listarAvisos(db, ['reporte'])).toEqual([expect.objectContaining({ titulo: 'Tu reporte pasó a «Resuelto»', ruta: '/reclamos' })]);
    await expect(cambiarEstadoReporte(db, 999, 'resuelto')).rejects.toThrow('no existe');
    await borrarReporte(db, id);
    expect(await listarReportes(db)).toEqual([]);
  });
});

describe('historial y estadísticas', () => {
  async function conDatos() {
    const e = await escenario();
    await guardarAsistencias(e.db, e.obra, '2026-12-14', [
      { trabajador_id: 1, estado: 'presente', horas: 10 },
      { trabajador_id: 2, estado: 'medio_dia', horas: 4 },
    ]);
    await guardarAsistencias(e.db, null, '2026-12-15', [{ trabajador_id: 1, estado: 'falta', horas: 0 }]);
    await crearAdelanto(e.db, { trabajadorId: 2, monto: 30, fecha: '2026-12-15', firma: FIRMA });
    await crearAdelanto(e.db, { trabajadorId: 1, monto: 15, fecha: '2026-12-16', tipo: 'descuento', nota: 'Casco' });
    return e;
  }

  it('combina asistencias y adelantos con filtro, búsqueda y orden', async () => {
    const { db } = await conDatos();
    const todo = await historial(db);
    expect(todo).toHaveLength(5);
    expect(todo[0]).toMatchObject({ tipo: 'descuento', fecha: '2026-12-16', monto: 15, detalle: 'Casco' });
    expect((await historial(db, { filtro: 'asistencia' })).every((m) => m.tipo === 'asistencia')).toBe(true);
    expect(await historial(db, { filtro: 'adelanto' })).toHaveLength(1);
    expect((await historial(db, { texto: 'an' })).every((m) => m.nombre === 'Juan' || m.nombre === 'Ana')).toBe(true);
    expect((await historial(db, { texto: 'Ana' })).map((m) => m.tipo).sort()).toEqual(['adelanto', 'asistencia']);
    expect((await historial(db, { orden: 'antiguo' }))[0].fecha).toBe('2026-12-14');
    expect((await historial(db, { orden: 'nombre' }))[0].nombre).toBe('Ana');
  });

  it('cuenta presentes por día, costo por obra, horas extra y quién trabajó más', async () => {
    const { db } = await conDatos();
    const dias = await asistenciaPorDia(db, '2026-12-14', 3);
    expect(dias).toEqual([
      { fecha: '2026-12-14', presentes: 1, medio: 1, faltas: 0 },
      { fecha: '2026-12-15', presentes: 0, medio: 0, faltas: 1 },
      { fecha: '2026-12-16', presentes: 0, medio: 0, faltas: 0 },
    ]);
    // Juan: 160 + 2 × 20 × 1,5 = 220; Ana medio día 60. La falta del martes no cuesta.
    expect(await costoPorObra(db, '2026-12-14', '2026-12-20')).toEqual([{ obra: 'Mirador', monto: 280, dias: 1.5, horasExtra: 2 }]);
    const extra = await horasExtraPorSemana(db, 2, VIERNES);
    expect(extra).toEqual([
      { desde: '2026-12-07', horas: 0 },
      { desde: '2026-12-14', horas: 2 },
    ]);
    expect(await masJornales(db, '2026-12-14', '2026-12-20')).toEqual([
      expect.objectContaining({ nombre: 'Juan', dias: 1 }),
      expect.objectContaining({ nombre: 'Ana', dias: 0.5 }),
    ]);
  });
});
