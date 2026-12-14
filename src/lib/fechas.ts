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
