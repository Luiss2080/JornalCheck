/** Roles y permisos. El contratista administra todo; el capataz marca asistencia y registra adelantos. */
export type Rol = 'contratista' | 'capataz';

export type Accion =
  | 'marcar'
  | 'corregir_marca'
  | 'registrar_adelanto'
  | 'anular_adelanto'
  | 'ver_personal'
  | 'gestionar_personal'
  | 'gestionar_obras'
  | 'ver_planilla'
  | 'cerrar_planilla'
  | 'configurar'
  | 'usuarios'
  | 'respaldo';

const PERMISOS: Record<Rol, readonly Accion[]> = {
  contratista: [
    'marcar',
    'corregir_marca',
    'registrar_adelanto',
    'anular_adelanto',
    'ver_personal',
    'gestionar_personal',
    'gestionar_obras',
    'ver_planilla',
    'cerrar_planilla',
    'configurar',
    'usuarios',
    'respaldo',
  ],
  capataz: ['marcar', 'registrar_adelanto', 'ver_personal'],
};

export function puede(rol: Rol | null | undefined, accion: Accion): boolean {
  return !!rol && PERMISOS[rol].includes(accion);
}

export const NOMBRE_ROL: Record<Rol, string> = { contratista: 'Contratista', capataz: 'Capataz' };

export const esRol = (valor: string): valor is Rol => valor === 'contratista' || valor === 'capataz';

/** Usuario: letras, números, punto, guion o guion bajo; de 3 a 30 caracteres. */
export function validarUsuario(usuario: string): string | null {
  const limpio = usuario.trim();
  if (!limpio) return 'Completá este campo';
  if (limpio.length < 3) return 'Usá al menos 3 caracteres';
  if (limpio.length > 30) return 'Usá como máximo 30 caracteres';
  if (!/^[a-z0-9._-]+$/i.test(limpio)) return 'Solo letras, números, punto, guion o guion bajo (sin espacios ni tildes)';
  return null;
}

export const CLAVE_MIN = 6;

export function validarClave(clave: string): string | null {
  if (!clave) return 'Completá este campo';
  if (clave.length < CLAVE_MIN) return `Usá al menos ${CLAVE_MIN} caracteres`;
  return null;
}
