import { firmaValida, leerFirma, MENSAJE_SIN_FIRMA, trazoAPath, trazosATexto } from '../firma';

const garabato = Array.from({ length: 20 }, (_, i) => ({ x: 10 + i * 5, y: 40 + Math.sin(i) * 10 }));

describe('firma del adelanto (RP-04)', () => {
  it('guarda y vuelve a leer los trazos', () => {
    const texto = trazosATexto([garabato, []], 300, 150);
    const firma = leerFirma(texto)!;
    expect(firma.ancho).toBe(300);
    expect(firma.trazos).toHaveLength(1);
    expect(firma.trazos[0][1]).toEqual({ x: 15, y: 48.4 });
  });

  it('un toque o una raya corta no cuentan como firma', () => {
    expect(firmaValida(null)).toBe(false);
    expect(firmaValida('no es json')).toBe(false);
    expect(firmaValida(trazosATexto([[{ x: 5, y: 5 }]], 300, 150))).toBe(false);
    expect(firmaValida(trazosATexto([garabato.slice(0, 4)], 300, 150))).toBe(false);
    expect(firmaValida(trazosATexto([garabato], 300, 150))).toBe(true);
  });

  it('dibuja el path SVG', () => {
    expect(trazoAPath([{ x: 1, y: 2 }, { x: 3, y: 4 }])).toBe('M 1 2 L 3 4');
    expect(trazoAPath([{ x: 1, y: 2 }])).toBe('M 1 2 L 1.5 2.5');
    expect(MENSAJE_SIN_FIRMA).toBe('Sin firma no se guarda el adelanto');
  });
});
