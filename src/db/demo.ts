import type { SQLiteDatabase } from 'expo-sqlite';

import { borrarAjuste, guardarAjuste, leerAjuste } from './ajustes';
import { calcularPlanilla, cerrarPlanilla, crearAdelanto, crearObra, guardarAsistencias, guardarCuadrilla, guardarFicha, cambiarActivo } from './consultas';
import { aleatorio, CUADRILLAS_DEMO, firmaDemo, OBRAS_DEMO, TRABAJADORES_DEMO } from '../lib/demo';
import { rangoSemana, sumarDias } from '../lib/fechas';
import { TABLAS } from './schema';
import { hoyISO } from '../lib/format';

/**
 * Siembra la empresa de demostración: 2 obras, 3 cuadrillas, 10 trabajadores (y uno dado de baja),
 * dos semanas cerradas y la semana actual con asistencias (foto/ubicación) y adelantos firmados.
 * Solo se ejecuta una vez por base (queda la marca `demo_sembrado`).
 */
export async function sembrarDemo(db: SQLiteDatabase, hoy: Date = new Date()): Promise<boolean> {
  if (await leerAjuste(db, 'demo_sembrado')) return false;
  if (await leerAjuste(db, 'demo_en_curso')) {
    // Una siembra anterior se cortó (se cerró la app o se recargó la página): se empieza de cero.
    for (const t of [...TABLAS].reverse()) if (t !== 'ajustes') await db.runAsync(`DELETE FROM ${t}`);
  } else {
    const existentes = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM trabajadores');
    if ((existentes?.n ?? 0) > 0) return false;
  }
  await guardarAjuste(db, 'demo_en_curso', '1');

  const r = aleatorio(2026);
  const obras: number[] = [];
  for (const o of OBRAS_DEMO) obras.push(await crearObra(db, o.nombre, o.direccion));
  const cuadrillas: number[] = [];
  for (const c of CUADRILLAS_DEMO) cuadrillas.push(await guardarCuadrilla(db, null, { nombre: c.nombre, obra_id: obras[c.obra] }));
  const ids: number[] = [];
  for (const t of TRABAJADORES_DEMO) {
    ids.push(await guardarFicha(db, null, { nombre: t.nombre, telefono: t.telefono, jornal: t.jornal, oficio: t.oficio, cuadrilla_id: cuadrillas[t.cuadrilla], documento: t.documento, consentimiento_en: hoy.toISOString() }));
  }
  const baja = await guardarFicha(db, null, { nombre: 'Hugo Salvatierra', telefono: null, jornal: 110, oficio: 'ayudante', consentimiento_en: hoy.toISOString() });

  const hoyTexto = hoyISO(hoy);
  const { desde: lunesActual } = rangoSemana(hoy);
  const semanas = [sumarDias(lunesActual, -14), sumarDias(lunesActual, -7), lunesActual];

  const marcarDia = async (fecha: string, soloCuadrilla?: number) => {
    for (let c = 0; c < CUADRILLAS_DEMO.length; c++) {
      if (soloCuadrilla != null && c !== soloCuadrilla) continue;
      const obra = OBRAS_DEMO[CUADRILLAS_DEMO[c].obra];
      const miembros = TRABAJADORES_DEMO.map((t, i) => ({ t, id: ids[i] })).filter((x) => x.t.cuadrilla === c);
      const marcas = miembros.map(({ id }) => {
        const azar = r();
        if (azar < 0.08) return { trabajador_id: id, estado: 'falta', horas: 0 };
        if (azar < 0.16) return { trabajador_id: id, estado: 'medio_dia', horas: 4 };
        return { trabajador_id: id, estado: 'presente', horas: azar > 0.8 ? 8 + 1 + Math.floor(r() * 3) : 8 };
      });
      const conUbicacion = r() > 0.1;
      await guardarAsistencias(db, obras[CUADRILLAS_DEMO[c].obra], fecha, marcas, {
        hora: `07:${String(10 + Math.floor(r() * 40)).padStart(2, '0')}`,
        lat: conUbicacion ? obra.lat + (r() - 0.5) * 0.0004 : null,
        lon: conUbicacion ? obra.lon + (r() - 0.5) * 0.0004 : null,
        precision_m: conUbicacion ? 6 + Math.round(r() * 20) : null,
        marcado_por: 'capataz',
      });
    }
  };

  let firma = 1;
  for (let s = 0; s < semanas.length; s++) {
    const lunes = semanas[s];
    // Lunes a sábado; en la semana actual, solo hasta ayer (hoy marca la cuadrilla Estructura).
    for (let d = 0; d < 6; d++) {
      const fecha = sumarDias(lunes, d);
      if (fecha > hoyTexto) break;
      if (fecha === hoyTexto) await marcarDia(fecha, 0);
      else await marcarDia(fecha);
    }
    if (s === 0) {
      // El dado de baja trabajó en la primera semana y recibió un adelanto mayor a lo ganado (arrastre).
      await guardarAsistencias(db, obras[0], sumarDias(lunes, 1), [{ trabajador_id: baja, estado: 'presente', horas: 8 }], { hora: '07:20', marcado_por: 'capataz' });
      await crearAdelanto(db, { trabajadorId: baja, monto: 150, fecha: sumarDias(lunes, 1), nota: 'Pasaje de vuelta a su comunidad', firma: firmaDemo(firma++), registradoPor: 'capataz' });
    }
    const adelantosSemana = [
      { i: 0, monto: 200, nota: 'Compra de herramientas' },
      { i: 4, monto: 150, nota: 'Gastos de salud' },
      { i: 7, monto: 300, nota: null },
    ];
    for (const a of adelantosSemana) {
      let fecha = sumarDias(lunes, 2 + (a.i % 3));
      // En la semana actual, lo que caería después de hoy se registra hoy (así la semana tiene adelantos).
      if (fecha > hoyTexto) fecha = hoyTexto;
      await crearAdelanto(db, { trabajadorId: ids[a.i], monto: a.monto - s * 50, fecha, nota: a.nota, firma: firmaDemo(firma++), registradoPor: s % 2 ? 'contratista' : 'capataz' });
    }
    const fechaDescuento = sumarDias(lunes, 3);
    if (fechaDescuento < hoyTexto) await crearAdelanto(db, { trabajadorId: ids[6], monto: 40, fecha: fechaDescuento, tipo: 'descuento', nota: 'Casco extraviado', registradoPor: 'contratista' });

    if (s < 2) {
      const hasta = sumarDias(lunes, 6);
      await cerrarPlanilla(db, lunes, hasta, await calcularPlanilla(db, lunes, hasta), { por: 'contratista', en: `${sumarDias(lunes, 5)}T18:30:00.000Z` });
    }
  }
  await cambiarActivo(db, baja, false);
  await guardarAjuste(db, 'empresa_nombre', 'Constructora Suárez y Asociados');
  await guardarAjuste(db, 'demo_sembrado', hoyTexto);
  await borrarAjuste(db, 'demo_en_curso');
  return true;
}
