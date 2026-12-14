import { calcularSemana, formatearDias, pagoDia } from '../pago';

describe('pagoDia', () => {
  it('RN-01: presente paga el jornal completo', () => {
    expect(pagoDia(100, 'presente', 8)).toMatchObject({ dias: 1, basico: 100, extra: 0 });
  });

  it('RN-02: medio día paga 50 % y falta paga 0', () => {
    expect(pagoDia(100, 'medio_dia', 4)).toMatchObject({ dias: 0.5, basico: 50 });
    expect(pagoDia(100, 'falta', 0)).toMatchObject({ dias: 0, basico: 0, extra: 0 });
  });

  it('RN-03: horas extra a (jornal ÷ 8) × 1,5', () => {
    // 100/8 = 12,5 por hora × 1,5 = 18,75; 2 horas = 37,5
    expect(pagoDia(100, 'presente', 10).extra).toBeCloseTo(37.5);
  });

  it('RN-03: el factor se puede configurar', () => {
    expect(pagoDia(80, 'presente', 9, 2).extra).toBeCloseTo(20);
  });

  it('no paga extras en medio día ni en falta', () => {
    expect(pagoDia(100, 'medio_dia', 12).extra).toBe(0);
    expect(pagoDia(100, 'falta', 12).extra).toBe(0);
  });
});

describe('calcularSemana', () => {
  const semana = [
    { estado: 'presente', horas: 8 },
    { estado: 'presente', horas: 10 },
    { estado: 'medio_dia', horas: 4 },
    { estado: 'falta', horas: 0 },
  ];

  it('RN-05: días + extras − adelantos', () => {
    const r = calcularSemana({ jornal: 100, asistencias: semana, adelantos: [50, 30] });
    expect(r.dias).toBe(2.5);
    expect(r.basico).toBe(250);
    expect(r.extras).toBe(37.5);
    expect(r.ganado).toBe(287.5);
    expect(r.adelantos).toBe(80);
    expect(r.neto).toBe(207.5);
    expect(r.saldo).toBe(0);
  });

  it('RN-06: si el neto es negativo queda en 0 y el saldo se arrastra', () => {
    const r = calcularSemana({ jornal: 100, asistencias: [{ estado: 'presente', horas: 8 }], adelantos: [160] });
    expect(r.neto).toBe(0);
    expect(r.saldo).toBe(60);
  });

  it('RN-06: el saldo de la semana anterior se descuenta', () => {
    const r = calcularSemana({
      jornal: 100,
      asistencias: [
        { estado: 'presente', horas: 8 },
        { estado: 'presente', horas: 8 },
      ],
      adelantos: [],
      arrastre: 60,
    });
    expect(r.neto).toBe(140);
    expect(r.arrastre).toBe(60);
  });

  it('un cambio de jornal no es retroactivo: cada día usa el jornal con el que se marcó', () => {
    const r = calcularSemana({
      jornal: 120,
      asistencias: [
        { estado: 'presente', horas: 8, jornal: 100 },
        { estado: 'presente', horas: 8, jornal: 120 },
        { estado: 'presente', horas: 8 },
      ],
      adelantos: [],
    });
    expect(r.basico).toBe(340);
  });

  it('semana sin asistencia ni adelantos da cero', () => {
    expect(calcularSemana({ jornal: 100, asistencias: [], adelantos: [] })).toMatchObject({ neto: 0, saldo: 0, dias: 0 });
  });

  it('redondea a dos decimales', () => {
    const r = calcularSemana({ jornal: 100, asistencias: [{ estado: 'presente', horas: 8.333 }], adelantos: [] });
    expect(r.extras).toBe(6.24);
  });
});

describe('formatearDias', () => {
  it('usa coma decimal', () => {
    expect(formatearDias(4.5)).toBe('4,5');
    expect(formatearDias(5)).toBe('5');
  });
});
