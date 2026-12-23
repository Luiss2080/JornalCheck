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
  marcasDelDia,
  corregirAsistencia,
  borrarAdelanto,
  borrarFicha,
  guardarCuadrilla,
  borrarCuadrilla,
  listarCuadrillas,
  MENSAJE_CERRADA,
  MENSAJE_CON_MOVIMIENTOS,
  planillaCerrada,
  anonimizarTrabajador,
  documentoRepetido,
  editarObra,
  MENSAJE_ANONIMIZAR_ACTIVO,
  MENSAJE_DOCUMENTO_REPETIDO,
  MENSAJE_OBRA_REPETIDA,
  MENSAJE_SIN_CONSENTIMIENTO,
} from '../consultas';
import { guardarAjuste } from '../ajustes';
import { MIGRACIONES } from '../schema';
import { MENSAJE_SIN_FIRMA, trazosATexto } from '../../lib/firma';

const FIRMA = trazosATexto([Array.from({ length: 12 }, (_, i) => ({ x: i * 8, y: 20 + (i % 3) * 6 }))], 300, 150);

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
  it('RP-01: volver a marcar el mismo día no duplica ni pisa la marca', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    const r = await guardarAsistencias(db, 1, LUNES, [
      { trabajador_id: 1, estado: 'falta', horas: 0 },
      { trabajador_id: 2, estado: 'presente', horas: 8 },
    ]);
    expect(r).toEqual({ guardados: 1, omitidos: [1] });
    const filas = await db.getAllAsync<{ estado: string }>('SELECT estado FROM asistencias WHERE trabajador_id = 1');
    expect(filas).toEqual([{ estado: 'presente' }]);
  });

  it('la corrección explícita cambia la marca y queda señalada', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    const [marca] = await marcasDelDia(db, LUNES);
    await corregirAsistencia(db, marca.id, 'medio_dia', 4);
    expect((await marcasDelDia(db, LUNES))[0]).toMatchObject({ estado: 'medio_dia', horas: 4, corregida: 1 });
  });

  it('HU-02 / RP-02: guarda foto, hora y coordenadas, o la marca de sin ubicación', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }], {
      hora: '07:30',
      foto_uri: 'file:///fotos/1.jpg',
      lat: -17.78,
      lon: -63.18,
      precision_m: 10,
      marcado_por: 'capataz',
    });
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 2, estado: 'presente', horas: 8 }], { hora: '07:31', foto_uri: 'f2' });
    const [juan, ana] = (await marcasDelDia(db, LUNES)).sort((a, b) => a.trabajador_id - b.trabajador_id);
    expect(juan).toMatchObject({ hora: '07:30', foto_uri: 'file:///fotos/1.jpg', lat: -17.78, sin_ubicacion: 0, marcado_por: 'capataz' });
    expect(ana).toMatchObject({ lat: null, sin_ubicacion: 1 });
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
    await crearAdelanto(db, { trabajadorId: 1, monto: 30, fecha: LUNES, firma: FIRMA });
    await crearAdelanto(db, { trabajadorId: 1, monto: 20, fecha: MARTES, tipo: 'descuento' });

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
    await expect(crearAdelanto(db, { trabajadorId: 1, monto: 10, fecha: MARTES, firma: FIRMA })).rejects.toThrow(MENSAJE_CERRADA);
    await expect(cerrarPlanilla(db, LUNES, '2026-12-20', [])).rejects.toThrow(MENSAJE_CERRADA);
    expect((await planillaCerrada(db, LUNES))?.planilla.total).toBe(100);
  });

  it('RN-06: el saldo negativo se arrastra a la semana siguiente', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await crearAdelanto(db, { trabajadorId: 1, monto: 160, fecha: LUNES, firma: FIRMA });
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

describe('adelantos con firma (HU-04)', () => {
  it('RP-04: sin firma no se guarda el adelanto; el descuento no la pide', async () => {
    const db = await escenario();
    await expect(crearAdelanto(db, { trabajadorId: 1, monto: 50, fecha: LUNES })).rejects.toThrow(MENSAJE_SIN_FIRMA);
    await expect(crearAdelanto(db, { trabajadorId: 1, monto: 0, fecha: LUNES, firma: FIRMA })).rejects.toThrow(/mayor que cero/);
    await crearAdelanto(db, { trabajadorId: 1, monto: 15, fecha: LUNES, tipo: 'descuento', nota: 'Casco perdido' });
    const id = await crearAdelanto(db, { trabajadorId: 1, monto: 50, fecha: LUNES, firma: FIRMA, registradoPor: 'capataz' });
    const fila = await db.getFirstAsync<{ firma: string; registrado_por: string }>('SELECT firma, registrado_por FROM adelantos WHERE id = ?', id);
    expect(fila).toEqual({ firma: FIRMA, registrado_por: 'capataz' });
  });

  it('anular solo mientras la semana está abierta', async () => {
    const db = await escenario();
    const id = await crearAdelanto(db, { trabajadorId: 1, monto: 50, fecha: LUNES, firma: FIRMA });
    await cerrarPlanilla(db, LUNES, '2026-12-20', await calcularPlanilla(db, LUNES, '2026-12-20'));
    await expect(borrarAdelanto(db, id)).rejects.toThrow(MENSAJE_CERRADA);
  });
});

describe('cuadrillas (HU-01)', () => {
  it('crea, cuenta miembros y al borrar deja a los trabajadores sin cuadrilla', async () => {
    const db = await escenario();
    const id = await guardarCuadrilla(db, null, { nombre: 'Cuadrilla A', obra_id: 1 });
    await guardarFicha(db, 1, { nombre: 'Juan', telefono: null, jornal: 100, cuadrilla_id: id, oficio: 'albanil' });
    expect(await listarCuadrillas(db)).toEqual([{ id, nombre: 'Cuadrilla A', obra_id: 1, obra: 'Casa Pérez', miembros: 1 }]);
    await borrarCuadrilla(db, id);
    expect(await listarCuadrillas(db)).toEqual([]);
    expect((await db.getFirstAsync<{ c: number | null }>('SELECT cuadrilla_id AS c FROM trabajadores WHERE id = 1'))?.c).toBeNull();
  });

  it('no se borra a un trabajador con movimientos', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 8 }]);
    await expect(borrarFicha(db, 1)).rejects.toThrow(MENSAJE_CON_MOVIMIENTOS);
    await borrarFicha(db, 2);
    expect((await listarTrabajadores(db)).map((t) => t.nombre)).toEqual(['Juan']);
  });

  it('RP-03: la planilla cerrada guarda el factor y no cambia con la tarifa nueva', async () => {
    const db = await escenario();
    await guardarAsistencias(db, 1, LUNES, [{ trabajador_id: 1, estado: 'presente', horas: 10 }]);
    await cerrarPlanilla(db, LUNES, '2026-12-20', await calcularPlanilla(db, LUNES, '2026-12-20'), { por: 'contratista', en: '2026-12-20T18:00:00Z' });
    await guardarAjuste(db, 'factor_extra', '3');
    const cerrada = (await planillaCerrada(db, LUNES))!;
    expect(cerrada.planilla).toMatchObject({ factor: 1.5, cerrada_por: 'contratista', total: 137.5 });
    expect(cerrada.filas[0].extras).toBe(37.5);
  });
});

describe('datos repetidos, consentimiento y datos personales', () => {
  const HOY_ISO = '2026-12-23T10:00:00.000Z';

  it('no deja dos trabajadores con el mismo carnet, aunque cambien espacios o mayúsculas', async () => {
    const db = crearBase();
    const id = await guardarFicha(db, null, { nombre: 'Juan Mamani', telefono: null, jornal: 150, documento: '6234501 SC', consentimiento_en: HOY_ISO });
    expect(await documentoRepetido(db, '6234501sc')).toBe('Juan Mamani');
    expect(await documentoRepetido(db, '6234501sc', id)).toBeNull();
    await expect(guardarFicha(db, null, { nombre: 'Otro', telefono: null, jornal: 150, documento: '6234501-SC', consentimiento_en: HOY_ISO })).rejects.toThrow(MENSAJE_DOCUMENTO_REPETIDO);
    // Editar al mismo trabajador con su carnet sí se puede.
    await expect(guardarFicha(db, id, { nombre: 'Juan Mamani', telefono: null, jornal: 160, documento: '6234501 SC' })).resolves.toBe(id);
  });

  it('el alta pide el consentimiento del trabajador', async () => {
    const db = crearBase();
    await expect(guardarFicha(db, null, { nombre: 'Sin permiso', telefono: null, jornal: 100 })).rejects.toThrow(MENSAJE_SIN_CONSENTIMIENTO);
    const id = await guardarFicha(db, null, { nombre: 'Con permiso', telefono: null, jornal: 100, consentimiento_en: HOY_ISO });
    expect(await db.getFirstAsync('SELECT consentimiento_en FROM trabajadores WHERE id = ?', id)).toEqual({ consentimiento_en: HOY_ISO });
  });

  it('no deja dos obras con el mismo nombre', async () => {
    const db = crearBase();
    const id = await crearObra(db, 'Mirador Norte', null);
    await expect(crearObra(db, '  mirador   norte ', null)).rejects.toThrow(MENSAJE_OBRA_REPETIDA);
    const otra = await crearObra(db, 'Urubó', null);
    await expect(editarObra(db, otra, 'MIRADOR NORTE', null)).rejects.toThrow(MENSAJE_OBRA_REPETIDA);
    await expect(editarObra(db, id, 'Mirador Norte', 'Av. Banzer')).resolves.toBeUndefined();
  });

  it('borra los datos personales de un trabajador de baja y conserva sus montos', async () => {
    const db = crearBase();
    const id = await guardarFicha(db, null, { nombre: 'Hugo Salvatierra', telefono: '71234567', jornal: 100, documento: '555 LP', consentimiento_en: HOY_ISO });
    await guardarAsistencias(db, null, '2026-12-14', [{ trabajador_id: id, estado: 'presente', horas: 8 }]);
    const filas = await calcularPlanilla(db, '2026-12-14', '2026-12-20');
    await cerrarPlanilla(db, '2026-12-14', '2026-12-20', filas);
    await db.runAsync('INSERT INTO favoritos (trabajador_id, creado_en) VALUES (?, ?)', id, HOY_ISO);
    await expect(anonimizarTrabajador(db, id)).rejects.toThrow(MENSAJE_ANONIMIZAR_ACTIVO);
    await cambiarActivo(db, id, false);
    await anonimizarTrabajador(db, id);
    expect(await db.getFirstAsync('SELECT nombre, telefono, documento, anonimizado FROM trabajadores WHERE id = ?', id)).toEqual({ nombre: `Trabajador ${id}`, telefono: null, documento: null, anonimizado: 1 });
    expect(await db.getAllAsync('SELECT nombre, neto FROM planilla_detalle WHERE trabajador_id = ?', id)).toEqual([{ nombre: `Trabajador ${id}`, neto: 100 }]);
    expect(await db.getFirstAsync('SELECT COUNT(*) AS n FROM favoritos')).toEqual({ n: 0 });
    expect(await db.getFirstAsync('SELECT COUNT(*) AS n FROM asistencias WHERE trabajador_id = ?', id)).toEqual({ n: 1 });
  });

  it('lista 1.000 trabajadores rápido (lista fluida con 1.000 registros)', async () => {
    const db = crearBase();
    for (let i = 0; i < 1000; i++) await db.runAsync('INSERT INTO trabajadores (nombre, jornal_diario) VALUES (?, 100)', `Trabajador de prueba ${i}`);
    const inicio = Date.now();
    const lista = await listarTrabajadores(db);
    expect(lista.length).toBeGreaterThanOrEqual(1000);
    expect(Date.now() - inicio).toBeLessThan(1000);
  });
});
