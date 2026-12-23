/** Validaciones de formularios (RB-01, RB-02). Devuelven el mensaje por campo; vacío si todo está bien. */

export const CAMPO_VACIO = 'Completá este campo';

/** «1.250,50», «1250.5» o «150» → número; NaN si no es un monto. */
export function leerMonto(texto: string): number {
  const limpio = texto.trim().replace(/\s|Bs/gi, '');
  if (!limpio) return NaN;
  // Con coma decimal, los puntos son de miles; sin coma, el punto es decimal.
  const normal = limpio.includes(',') ? limpio.replace(/\./g, '').replace(',', '.') : limpio;
  return /^\d+(\.\d{1,2})?$/.test(normal) ? Number(normal) : NaN;
}

export function validarMonto(texto: string, { maximo = 100000 }: { maximo?: number } = {}): string | null {
  if (!texto.trim()) return CAMPO_VACIO;
  const n = leerMonto(texto);
  if (Number.isNaN(n)) return 'Escribí un monto válido, por ejemplo 150 o 150,50';
  if (n <= 0) return 'El monto debe ser mayor que cero';
  if (n > maximo) return `El monto no puede superar Bs ${maximo.toLocaleString('es-BO')}`;
  return null;
}

export type DatosTrabajador = { nombre: string; telefono: string; jornal: string; documento: string };

export function validarTrabajador(d: DatosTrabajador): Partial<Record<keyof DatosTrabajador, string>> {
  const errores: Partial<Record<keyof DatosTrabajador, string>> = {};
  const nombre = d.nombre.trim();
  if (!nombre) errores.nombre = CAMPO_VACIO;
  else if (nombre.length < 3) errores.nombre = 'Escribí nombre y apellido';
  else if (nombre.length > 60) errores.nombre = 'Usá como máximo 60 caracteres';
  const telefono = d.telefono.replace(/[\s-]/g, '');
  if (telefono && !/^\+?\d{7,12}$/.test(telefono)) errores.telefono = 'Escribí un teléfono de 7 a 12 dígitos';
  if (d.documento.trim().length > 20) errores.documento = 'Usá como máximo 20 caracteres';
  const jornal = validarMonto(d.jornal, { maximo: 2000 });
  if (jornal) errores.jornal = jornal === CAMPO_VACIO ? CAMPO_VACIO : jornal.replace('El monto', 'El jornal');
  return errores;
}

export function validarNombre(texto: string, { minimo = 2, maximo = 60 } = {}): string | null {
  const t = texto.trim();
  if (!t) return CAMPO_VACIO;
  if (t.length < minimo) return `Usá al menos ${minimo} caracteres`;
  if (t.length > maximo) return `Usá como máximo ${maximo} caracteres`;
  return null;
}

/** Factor de horas extra entre 1 y 3 (por ejemplo 1,5). */
export function validarFactor(texto: string): string | null {
  if (!texto.trim()) return CAMPO_VACIO;
  const n = Number(texto.trim().replace(',', '.'));
  if (!Number.isFinite(n)) return 'Escribí un número, por ejemplo 1,5';
  if (n < 1 || n > 3) return 'Usá un valor entre 1 y 3';
  return null;
}
