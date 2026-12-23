/** Texto y tono de cada estado de asistencia, para insignias y chips. */
export const ESTADOS: Record<string, { texto: string; tono: 'exito' | 'marca' | 'peligro' }> = {
  presente: { texto: 'Presente', tono: 'exito' },
  medio_dia: { texto: 'Medio día', tono: 'marca' },
  falta: { texto: 'Falta', tono: 'peligro' },
};

/** Oficios del catálogo (la imagen se toma de src/ui/imagenes.ts). */
export const OFICIOS = [
  { valor: 'albanil', texto: 'Albañil' },
  { valor: 'ayudante', texto: 'Ayudante' },
  { valor: 'armador', texto: 'Armador' },
  { valor: 'carpintero', texto: 'Carpintero' },
  { valor: 'electricista', texto: 'Electricista' },
  { valor: 'plomero', texto: 'Plomero' },
  { valor: 'pintor', texto: 'Pintor' },
  { valor: 'operador', texto: 'Operador' },
] as const;

export type Oficio = (typeof OFICIOS)[number]['valor'];

export const nombreOficio = (valor: string) => OFICIOS.find((o) => o.valor === valor)?.texto ?? 'Ayudante';
