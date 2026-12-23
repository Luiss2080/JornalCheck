/** Cuentas y datos de demostración (ficticios, sin marcas reales). */
import type { Ionicons } from '@expo/vector-icons';

import { trazosATexto, type Trazo } from './firma';
import type { Rol } from './roles';

export type CuentaDemoDatos = {
  usuario: string;
  clave: string;
  nombre: string;
  rol: Rol;
  empresa: string;
  /** Texto corto del chip de acceso rápido. */
  etiqueta: string;
  detalle: string;
  icono: keyof typeof Ionicons.glyphMap;
};

export const CLAVE_DEMO = 'obra2026';

export const CUENTAS_DEMO: CuentaDemoDatos[] = [
  { usuario: 'contratista', clave: CLAVE_DEMO, nombre: 'Rodrigo Suárez', rol: 'contratista', empresa: 'demo', etiqueta: 'Rodrigo', detalle: 'Contratista', icono: 'briefcase' },
  { usuario: 'capataz', clave: CLAVE_DEMO, nombre: 'Marcos Choque', rol: 'capataz', empresa: 'demo', etiqueta: 'Marcos', detalle: 'Capataz', icono: 'construct' },
  { usuario: 'nuevo', clave: CLAVE_DEMO, nombre: 'Elena Rojas', rol: 'contratista', empresa: 'vacia', etiqueta: 'Elena', detalle: 'Sin datos', icono: 'sparkles' },
];

export const OBRAS_DEMO = [
  { nombre: 'Edificio Mirador Norte', direccion: 'Av. Banzer, 4.º anillo, Santa Cruz', lat: -17.7512, lon: -63.1789 },
  { nombre: 'Condominio Jardines del Urubó', direccion: 'Carretera al Urubó km 3, Porongo', lat: -17.7664, lon: -63.2215 },
];

export const CUADRILLAS_DEMO = [
  { nombre: 'Estructura', obra: 0 },
  { nombre: 'Albañilería', obra: 0 },
  { nombre: 'Acabados', obra: 1 },
];

export const TRABAJADORES_DEMO = [
  { nombre: 'Luis Flores', oficio: 'armador', jornal: 160, cuadrilla: 0, telefono: '71234501', documento: '6234501 SC' },
  { nombre: 'Carlos Gutiérrez', oficio: 'carpintero', jornal: 170, cuadrilla: 0, telefono: '71234502', documento: '5823402 SC' },
  { nombre: 'Wilson Condori', oficio: 'ayudante', jornal: 110, cuadrilla: 0, telefono: '71234503', documento: null },
  { nombre: 'Simón Apaza', oficio: 'operador', jornal: 220, cuadrilla: 0, telefono: '71234504', documento: '4712204 LP' },
  { nombre: 'Juan Mamani', oficio: 'albanil', jornal: 150, cuadrilla: 1, telefono: '71234505', documento: '7012305 SC' },
  { nombre: 'Nelson Guzmán', oficio: 'albanil', jornal: 150, cuadrilla: 1, telefono: '71234506', documento: null },
  { nombre: 'Pedro Quispe', oficio: 'ayudante', jornal: 110, cuadrilla: 1, telefono: null, documento: '8123407 CB' },
  { nombre: 'Ramiro Vargas', oficio: 'electricista', jornal: 190, cuadrilla: 2, telefono: '71234508', documento: '5523408 SC' },
  { nombre: 'Freddy Rojas', oficio: 'plomero', jornal: 180, cuadrilla: 2, telefono: '71234509', documento: null },
  { nombre: 'Edwin Torrez', oficio: 'pintor', jornal: 150, cuadrilla: 2, telefono: '71234510', documento: '6623410 SC' },
];

/** Generador pseudoaleatorio con semilla: los datos de demostración salen siempre iguales. */
export function aleatorio(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Firma garabateada distinta para cada semilla (para los adelantos de demostración). */
export function firmaDemo(semilla: number): string {
  const r = aleatorio(semilla);
  const trazos: Trazo[] = [];
  let x = 30;
  for (let t = 0; t < 2; t++) {
    const trazo: Trazo = [];
    const largo = 18 + Math.floor(r() * 10);
    for (let i = 0; i < largo; i++) {
      x += 4 + r() * 6;
      trazo.push({ x, y: 75 + Math.sin(i * (0.7 + r() * 0.5)) * (18 + r() * 14) });
    }
    trazos.push(trazo);
    x += 10;
  }
  return trazosATexto(trazos, 320, 150);
}
