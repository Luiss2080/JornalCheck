import { NOMBRE_ROL, esRol, puede, validarClave, validarUsuario } from '../roles';

describe('permisos por rol', () => {
  it('el contratista puede todo', () => {
    expect(puede('contratista', 'cerrar_planilla')).toBe(true);
    expect(puede('contratista', 'usuarios')).toBe(true);
  });
  it('el capataz marca y registra adelantos, pero no cierra planillas ni configura', () => {
    expect(puede('capataz', 'marcar')).toBe(true);
    expect(puede('capataz', 'registrar_adelanto')).toBe(true);
    expect(puede('capataz', 'cerrar_planilla')).toBe(false);
    expect(puede('capataz', 'anular_adelanto')).toBe(false);
    expect(puede('capataz', 'gestionar_personal')).toBe(false);
    expect(puede(null, 'marcar')).toBe(false);
  });
  it('nombres y validación de rol', () => {
    expect(NOMBRE_ROL.capataz).toBe('Capataz');
    expect(esRol('capataz')).toBe(true);
    expect(esRol('admin')).toBe(false);
  });
});

describe('validación de usuario y contraseña', () => {
  it('usuario', () => {
    expect(validarUsuario('')).toBe('Completá este campo');
    expect(validarUsuario('ab')).toMatch(/3 caracteres/);
    expect(validarUsuario('juan pérez')).toMatch(/sin espacios/);
    expect(validarUsuario('juan.perez')).toBeNull();
  });
  it('contraseña', () => {
    expect(validarClave('')).toBe('Completá este campo');
    expect(validarClave('12345')).toMatch(/6 caracteres/);
    expect(validarClave('obra2026')).toBeNull();
  });
});
