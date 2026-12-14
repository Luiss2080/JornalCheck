import { fechaCorta, fechaLarga, rangoSemana, saludo, sumarDias } from '../fechas';

describe('saludo', () => {
  it('cambia según la hora', () => {
    expect(saludo(new Date(2026, 0, 5, 8))).toBe('Buenos días');
    expect(saludo(new Date(2026, 0, 5, 15))).toBe('Buenas tardes');
    expect(saludo(new Date(2026, 0, 5, 22))).toBe('Buenas noches');
  });
});

describe('rangoSemana', () => {
  it('va de lunes a domingo', () => {
    // 2026-12-16 es miércoles
    expect(rangoSemana(new Date(2026, 11, 16))).toEqual({ desde: '2026-12-14', hasta: '2026-12-20' });
  });

  it('el domingo pertenece a la semana que termina', () => {
    expect(rangoSemana(new Date(2026, 11, 20))).toEqual({ desde: '2026-12-14', hasta: '2026-12-20' });
  });

  it('cruza de mes y de año', () => {
    expect(rangoSemana(new Date(2026, 11, 31))).toEqual({ desde: '2026-12-28', hasta: '2027-01-03' });
  });
});

describe('fechaCorta', () => {
  it('formatea día/mes/año', () => {
    expect(fechaCorta('2026-12-05')).toBe('05/12/2026');
  });
});

describe('sumarDias y fechaLarga', () => {
  it('suma y resta días cruzando mes y año', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('nombra el día de la semana', () => {
    expect(fechaLarga('2026-12-14')).toBe('lunes 14/12/2026');
  });
});
