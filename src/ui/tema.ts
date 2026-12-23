/**
 * Tema claro / oscuro. Las clases usan variantes `dark:` (paleta `noche` de tailwind.config.js); lo que va en
 * estilos en línea (color de íconos, fondos de imágenes, la pila de navegación) toma los colores de `useTema()`.
 */
import { colorScheme, useColorScheme } from 'nativewind';

import { colores } from '../theme';

export type ModoTema = 'claro' | 'oscuro' | 'sistema';
export const MODOS_TEMA: { valor: ModoTema; texto: string; icono: 'sunny' | 'moon' | 'phone-portrait' }[] = [
  { valor: 'claro', texto: 'Claro', icono: 'sunny' },
  { valor: 'oscuro', texto: 'Oscuro', icono: 'moon' },
  { valor: 'sistema', texto: 'Sistema', icono: 'phone-portrait' },
];

export const esModoTema = (v: unknown): v is ModoTema => v === 'claro' || v === 'oscuro' || v === 'sistema';

export const PALETAS = {
  claro: {
    fondo: '#F1F4F7',
    superficie: '#FFFFFF',
    suave: '#F1F5F9',
    tinta: colores.texto,
    gris: colores.textoSuave,
    linea: colores.borde,
    crema: colores.crema,
    marca: colores.secundario,
    peligro: '#B91C1C',
  },
  oscuro: {
    fondo: '#0B1220',
    superficie: '#172033',
    suave: '#22304A',
    tinta: '#F1F5F9',
    gris: '#A3B1C6',
    linea: '#2E3B52',
    crema: '#3A2A12',
    marca: '#FBBF24',
    peligro: '#F87171',
  },
} as const;

export type Paleta = { [K in keyof (typeof PALETAS)['claro']]: string };

/** Valor que se pasa a NativeWind para cada modo elegido. */
export const esquemaDe = (modo: ModoTema) => (modo === 'claro' ? 'light' : modo === 'oscuro' ? 'dark' : 'system');

/** Aplica el modo a toda la app (clases dark: y useTema). */
export function aplicarTema(modo: ModoTema): void {
  try {
    colorScheme.set(esquemaDe(modo));
  } catch (e) {
    console.error(e);
  }
}

/** Paleta del tema que se ve ahora. */
export function useTema(): { oscuro: boolean; c: Paleta } {
  const { colorScheme: actual } = useColorScheme();
  const oscuro = actual === 'dark';
  return { oscuro, c: oscuro ? PALETAS.oscuro : PALETAS.claro };
}
