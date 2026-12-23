/** Utilidades puras para listas: agrupar por fecha, totales de estadísticas y textos de grupo. */
import { pagoDia, redondear } from './pago';
import { fechaCorta, sumarDias } from './fechas';

/** Agrupa filas ya ordenadas por fecha, manteniendo el orden de llegada. */
export function agruparPorFecha<T extends { fecha: string }>(filas: T[]): { fecha: string; items: T[] }[] {
  const grupos: { fecha: string; items: T[] }[] = [];
  for (const f of filas) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.fecha === f.fecha) ultimo.items.push(f);
    else grupos.push({ fecha: f.fecha, items: [f] });
  }
  return grupos;
}

/** «Hoy», «Ayer» o la fecha corta, para el título de cada grupo. */
export function tituloFecha(fecha: string, hoy: string): string {
  if (fecha === hoy) return 'Hoy';
  if (fecha === sumarDias(hoy, -1)) return 'Ayer';
  return fechaCorta(fecha);
}

export type MarcaCosto = { obra: string | null; estado: string; horas: number; jornal: number };

/** Costo de mano de obra por obra (jornales + horas extra), de mayor a menor. */
export function sumarPorObra(filas: MarcaCosto[], factor: number): { obra: string; monto: number; dias: number; horasExtra: number }[] {
  const mapa = new Map<string, { monto: number; dias: number; horasExtra: number }>();
  for (const f of filas) {
    const clave = f.obra ?? 'Sin obra';
    const p = pagoDia(f.jornal, f.estado, f.horas, factor);
    const actual = mapa.get(clave) ?? { monto: 0, dias: 0, horasExtra: 0 };
    actual.monto += p.basico + p.extra;
    actual.dias += p.dias;
    actual.horasExtra += p.horasExtra;
    mapa.set(clave, actual);
  }
  return [...mapa.entries()]
    .map(([obra, v]) => ({ obra, monto: redondear(v.monto), dias: v.dias, horasExtra: v.horasExtra }))
    .sort((a, b) => b.monto - a.monto || a.obra.localeCompare(b.obra));
}

/** Porcentaje entero de una parte sobre el total (0 si el total es 0). */
export function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

/** Tamaño de página de las listas largas: se pintan de a 50 y se agregan más al pedirlo. */
export const POR_PAGINA = 50;

/** Primeras `paginas` páginas de la lista y cuántas filas quedan sin mostrar. */
export function paginar<T>(filas: T[], paginas: number, porPagina = POR_PAGINA): { visibles: T[]; quedan: number } {
  const n = Math.max(1, paginas) * porPagina;
  return { visibles: filas.slice(0, n), quedan: Math.max(0, filas.length - n) };
}
