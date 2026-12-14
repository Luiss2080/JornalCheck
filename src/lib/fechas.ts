import { hoyISO } from './format';

/** Saludo según la hora local. */
export function saludo(fecha: Date = new Date()): string {
  const hora = fecha.getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/** Lunes y domingo (AAAA-MM-DD) de la semana de la fecha dada. Las semanas van de lunes a domingo. */
export function rangoSemana(fecha: Date = new Date()): { desde: string; hasta: string } {
  const dia = (fecha.getDay() + 6) % 7; // lunes = 0
  const lunes = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - dia);
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
  return { desde: hoyISO(lunes), hasta: hoyISO(domingo) };
}

/** AAAA-MM-DD -> DD/MM/AAAA. */
export function fechaCorta(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

/** AAAA-MM-DD -> Date local (mediodía, para evitar saltos por zona horaria). */
export function fechaDeISO(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

/** Suma (o resta) días a una fecha AAAA-MM-DD. */
export function sumarDias(iso: string, dias: number): string {
  const f = fechaDeISO(iso);
  f.setDate(f.getDate() + dias);
  return hoyISO(f);
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** "lunes 14/12/2026". */
export function fechaLarga(iso: string): string {
  return `${DIAS[fechaDeISO(iso).getDay()]} ${fechaCorta(iso)}`;
}
