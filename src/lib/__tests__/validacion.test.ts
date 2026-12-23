import { CAMPO_VACIO, leerMonto, validarFactor, validarMonto, validarNombre, validarTrabajador } from '../validacion';

describe('montos (RB-02)', () => {
  it('lee montos con coma o punto decimal y miles', () => {
    expect(leerMonto('150')).toBe(150);
    expect(leerMonto('150,5')).toBe(150.5);
    expect(leerMonto('1.250,50')).toBe(1250.5);
    expect(leerMonto('Bs 80.25')).toBe(80.25);
    expect(leerMonto('abc')).toBeNaN();
    expect(leerMonto('-5')).toBeNaN();
  });
  it('valida vacío, cero y máximo', () => {
    expect(validarMonto('')).toBe(CAMPO_VACIO);
    expect(validarMonto('0')).toMatch(/mayor que cero/);
    expect(validarMonto('9999', { maximo: 2000 })).toMatch(/superar/);
    expect(validarMonto('120')).toBeNull();
  });
});

describe('trabajador (RB-01)', () => {
  it('marca los campos con problemas', () => {
    expect(validarTrabajador({ nombre: '', telefono: '12', jornal: '', documento: '' })).toEqual({
      nombre: CAMPO_VACIO,
      telefono: 'Escribe un teléfono de 7 a 12 dígitos',
      jornal: CAMPO_VACIO,
    });
    expect(validarTrabajador({ nombre: 'Juan Mamani', telefono: '712 34 567', jornal: '150', documento: '6234501 SC' })).toEqual({});
    expect(validarTrabajador({ nombre: 'Juan Mamani', telefono: '', jornal: '0', documento: '' }).jornal).toMatch(/jornal debe ser mayor/);
  });
});

describe('otros campos', () => {
  it('nombre y factor de horas extra', () => {
    expect(validarNombre(' ')).toBe(CAMPO_VACIO);
    expect(validarNombre('A')).toMatch(/al menos 2/);
    expect(validarFactor('1,5')).toBeNull();
    expect(validarFactor('5')).toMatch(/entre 1 y 3/);
    expect(validarFactor('x')).toMatch(/número/);
  });
});
