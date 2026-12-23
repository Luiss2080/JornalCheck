import { ajustarHoras, enlaceMapa, horaActual, horasPorEstado, separarMarcas, textoUbicacion, validarMarcado } from '../asistencia';

describe('RP-01: no se marca dos veces el mismo día', () => {
  it('omite a quien ya tiene marca y a los repetidos en el mismo envío', () => {
    const r = separarMarcas([2], [
      { trabajador_id: 1, estado: 'presente' },
      { trabajador_id: 2, estado: 'presente' },
      { trabajador_id: 1, estado: 'falta' },
    ]);
    expect(r.nuevas).toEqual([{ trabajador_id: 1, estado: 'presente' }]);
    expect(r.omitidos).toEqual([2, 1]);
  });
});

describe('validación del marcado (HU-02)', () => {
  it('pide al menos un trabajador', () => {
    expect(validarMarcado({ seleccionados: 0, foto: 'x' })).toMatch(/al menos un trabajador/);
  });
  it('pide la foto salvo que se acepte marcar sin cámara', () => {
    expect(validarMarcado({ seleccionados: 3, foto: null })).toMatch(/foto/);
    expect(validarMarcado({ seleccionados: 3, foto: null, sinFotoAceptado: true })).toBeNull();
    expect(validarMarcado({ seleccionados: 3, foto: 'file://f.jpg' })).toBeNull();
  });
});

describe('horas y textos', () => {
  it('horas sugeridas por estado y límites de horas extra', () => {
    expect(horasPorEstado('presente')).toBe(8);
    expect(horasPorEstado('medio_dia')).toBe(4);
    expect(horasPorEstado('falta')).toBe(0);
    expect(ajustarHoras(8, -1)).toBe(8);
    expect(ajustarHoras(15, 3)).toBe(16);
  });
  it('RP-02: sin coordenadas indica que no hay ubicación', () => {
    expect(textoUbicacion(null, null)).toMatch(/Sin ubicación/);
    expect(textoUbicacion(-17.78331, -63.18209, 11.6)).toBe('-17.78331, -63.18209 · ±12 m');
  });
  it('hora local y enlace al mapa', () => {
    expect(horaActual(new Date(2026, 11, 22, 7, 5))).toBe('07:05');
    expect(enlaceMapa(-17.7833, -63.1821)).toContain('mlat=-17.78330');
  });
});
