/** Límite de intentos del acceso: tras varias contraseñas incorrectas seguidas, el usuario espera un rato. */
export const MAX_INTENTOS = 5;
export const ESPERA_MS = 60_000;

export type EstadoIntentos = { fallos: number; hasta: number | null };
export const SIN_FALLOS: EstadoIntentos = { fallos: 0, hasta: null };

/** Segundos que faltan para volver a intentar (0 si no está bloqueado). */
export function segundosBloqueo(e: EstadoIntentos, ahora = Date.now()): number {
  return e.hasta && e.hasta > ahora ? Math.ceil((e.hasta - ahora) / 1000) : 0;
}

/** Suma un fallo; al llegar al máximo bloquea y vuelve a contar desde cero. */
export function sumarFallo(e: EstadoIntentos, ahora = Date.now()): EstadoIntentos {
  const fallos = (segundosBloqueo(e, ahora) ? 0 : e.fallos) + 1;
  return fallos >= MAX_INTENTOS ? { fallos: 0, hasta: ahora + ESPERA_MS } : { fallos, hasta: null };
}

export function mensajeBloqueo(segundos: number): string {
  return `Demasiados intentos. Espera ${segundos} s y vuelve a probar`;
}

export function leerIntentos(texto: string | null | undefined): EstadoIntentos {
  try {
    const e = JSON.parse(texto ?? '') as Partial<EstadoIntentos>;
    return { fallos: Number(e.fallos) || 0, hasta: typeof e.hasta === 'number' ? e.hasta : null };
  } catch {
    return SIN_FALLOS;
  }
}
