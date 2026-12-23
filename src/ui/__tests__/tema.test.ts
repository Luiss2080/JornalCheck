import { esModoTema, esquemaDe, MODOS_TEMA, PALETAS } from '../tema';

/** Contraste WCAG entre dos colores #RRGGBB. */
function contraste(a: string, b: string): number {
  const luz = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe('tema', () => {
  it('tiene los tres modos y los traduce para NativeWind', () => {
    expect(MODOS_TEMA.map((m) => m.valor)).toEqual(['claro', 'oscuro', 'sistema']);
    expect(esquemaDe('claro')).toBe('light');
    expect(esquemaDe('oscuro')).toBe('dark');
    expect(esquemaDe('sistema')).toBe('system');
    expect(esModoTema('oscuro')).toBe(true);
    expect(esModoTema('violeta')).toBe(false);
  });

  it('el texto se lee bien sobre las superficies en los dos temas (contraste AA)', () => {
    for (const p of [PALETAS.claro, PALETAS.oscuro]) {
      expect(contraste(p.tinta, p.superficie)).toBeGreaterThanOrEqual(7);
      expect(contraste(p.gris, p.superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(p.marca, p.superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(p.tinta, p.fondo)).toBeGreaterThanOrEqual(7);
    }
  });

  it('la paleta oscura de Tailwind es la misma que la de los estilos en línea', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const noche = require('../../../tailwind.config.js').theme.extend.colors.noche;
    for (const k of ['fondo', 'superficie', 'suave', 'tinta', 'gris', 'linea', 'crema', 'marca', 'peligro'] as const) expect(noche[k]).toBe(PALETAS.oscuro[k]);
  });
});
