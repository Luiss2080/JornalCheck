import { colores } from '../../theme';

/** Estados que se pueden marcar en la asistencia, con su color. */
export const OPCIONES_ESTADO = [
  { valor: 'presente', texto: 'Presente', color: colores.exito },
  { valor: 'medio_dia', texto: 'Medio día', color: colores.primario },
  { valor: 'falta', texto: 'Falta', color: colores.peligro },
] as const;

export type MarcaBorrador = { estado: string; horas: number };
