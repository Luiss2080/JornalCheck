import { agruparPorFecha, porcentaje, sumarPorObra, tituloFecha } from '../listas';

describe('listas', () => {
  it('agrupa por fecha sin cambiar el orden', () => {
    const g = agruparPorFecha([
      { fecha: '2026-12-20', n: 1 },
      { fecha: '2026-12-20', n: 2 },
      { fecha: '2026-12-19', n: 3 },
    ]);
    expect(g.map((x) => [x.fecha, x.items.length])).toEqual([
      ['2026-12-20', 2],
      ['2026-12-19', 1],
    ]);
    expect(agruparPorFecha([])).toEqual([]);
  });

  it('titula hoy, ayer y el resto con la fecha corta', () => {
    expect(tituloFecha('2026-12-23', '2026-12-23')).toBe('Hoy');
    expect(tituloFecha('2026-12-22', '2026-12-23')).toBe('Ayer');
    expect(tituloFecha('2026-12-01', '2026-12-23')).toBe('01/12/2026');
  });

  it('suma el costo por obra con jornales, medios días y horas extra', () => {
    const r = sumarPorObra(
      [
        { obra: 'Mirador', estado: 'presente', horas: 10, jornal: 160 },
        { obra: 'Mirador', estado: 'medio_dia', horas: 4, jornal: 160 },
        { obra: null, estado: 'presente', horas: 8, jornal: 100 },
        { obra: 'Urubó', estado: 'falta', horas: 0, jornal: 200 },
      ],
      1.5,
    );
    // Mirador: 160 + 2 h × 20 × 1,5 = 220, más medio día 80 = 300
    expect(r[0]).toEqual({ obra: 'Mirador', monto: 300, dias: 1.5, horasExtra: 2 });
    expect(r[1]).toEqual({ obra: 'Sin obra', monto: 100, dias: 1, horasExtra: 0 });
    expect(r[2]).toEqual({ obra: 'Urubó', monto: 0, dias: 0, horasExtra: 0 });
  });

  it('calcula porcentajes sin dividir por cero', () => {
    expect(porcentaje(1, 4)).toBe(25);
    expect(porcentaje(3, 0)).toBe(0);
  });
});
