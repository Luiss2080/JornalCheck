export const NOMBRE = 'JornalCheck';
export const ESLOGAN = 'Tu cuadrilla, tu planilla, sin cuaderno';

export const colores = {
  // Marca
  primario: '#f59e0b',
  secundario: '#b45309',
  claro: '#fde68a',
  crema: '#fef3c7',
  // Superficies y texto
  fondo: '#f8fafc',
  superficie: '#ffffff',
  superficieSuave: '#f1f5f9',
  oscuro: '#0f172a',
  texto: '#0f172a',
  textoSuave: '#64748b',
  borde: '#e2e8f0',
  blanco: '#ffffff',
  // Estados
  exito: '#16a34a',
  peligro: '#dc2626',
} as const;

/** Degradado de marca para botones y barras (oscuro -> claro). */
export const degradadoMarca = [colores.secundario, colores.primario] as const;
/** Degradado de la barra inferior. */
export const degradadoBarra = ['#1e293b', colores.oscuro] as const;

export const radios = { tarjeta: 24, boton: 18, campo: 16, pill: 999 } as const;

export const sombra = {
  shadowColor: '#0f172a',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 6,
} as const;
