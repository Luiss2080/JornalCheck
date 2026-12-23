/**
 * En el navegador no hay notificaciones programadas: los recordatorios del teléfono no se ofrecen
 * (los avisos dentro de la app, la campana del Inicio, sí funcionan).
 */
import type { Recordatorio } from './recordatorios';

export async function pedirPermisoAvisos(): Promise<boolean> {
  return false;
}

export async function programarRecordatorios(_lista: Recordatorio[]): Promise<void> {}

export const AVISOS_DEL_SISTEMA = false;
