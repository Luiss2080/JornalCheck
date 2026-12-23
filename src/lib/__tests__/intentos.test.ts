import { ESPERA_MS, leerIntentos, MAX_INTENTOS, mensajeBloqueo, segundosBloqueo, SIN_FALLOS, sumarFallo } from '../intentos';

describe('límite de intentos del acceso', () => {
  it('bloquea al quinto fallo seguido y desbloquea al pasar la espera', () => {
    let e = SIN_FALLOS;
    const t = 1_000_000;
    for (let i = 1; i < MAX_INTENTOS; i++) {
      e = sumarFallo(e, t);
      expect(segundosBloqueo(e, t)).toBe(0);
    }
    e = sumarFallo(e, t);
    expect(segundosBloqueo(e, t)).toBe(ESPERA_MS / 1000);
    expect(segundosBloqueo(e, t + 30_500)).toBe(30);
    expect(segundosBloqueo(e, t + ESPERA_MS)).toBe(0);
    // Tras la espera se cuenta de nuevo desde uno.
    expect(sumarFallo(e, t + ESPERA_MS)).toEqual({ fallos: 1, hasta: null });
  });

  it('lee el estado guardado y tolera texto dañado', () => {
    expect(leerIntentos(JSON.stringify({ fallos: 3, hasta: null }))).toEqual({ fallos: 3, hasta: null });
    expect(leerIntentos('basura')).toEqual(SIN_FALLOS);
    expect(leerIntentos(null)).toEqual(SIN_FALLOS);
    expect(mensajeBloqueo(42)).toBe('Demasiados intentos. Espera 42 s y vuelve a probar');
  });
});
