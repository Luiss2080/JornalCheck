/**
 * Recordatorios del sistema (notificaciones locales del teléfono, sin servidor): qué se programa según el rol
 * y los avisos que la persona dejó encendidos en Preferencias. La programación real está en `notificaciones.ts`.
 */
export type Recordatorio = {
  id: string;
  titulo: string;
  cuerpo: string;
  /** Día de la semana como lo pide expo-notifications (1 = domingo … 7 = sábado); null = todos los días. */
  diaSemana: number | null;
  hora: number;
  minuto: number;
};

export const RECORDATORIOS: (Recordatorio & { tipo: 'asistencia' | 'semana'; soloContratista: boolean })[] = [
  { id: 'asistencia-diaria', tipo: 'asistencia', soloContratista: false, titulo: 'Marca la asistencia', cuerpo: 'Saca la foto de la cuadrilla y marca a cada uno.', diaSemana: null, hora: 9, minuto: 0 },
  { id: 'cierre-viernes', tipo: 'semana', soloContratista: true, titulo: 'La semana se cierra pronto', cuerpo: 'Revisa la planilla y ciérrala para pagar el sábado.', diaSemana: 6, hora: 17, minuto: 0 },
];

/** Recordatorios que corresponden al usuario (vacío si los apagó). */
export function planRecordatorios({ encendidos, contratista, avisosApagados }: { encendidos: boolean; contratista: boolean; avisosApagados: string[] }): Recordatorio[] {
  if (!encendidos) return [];
  return RECORDATORIOS.filter((r) => (contratista || !r.soloContratista) && !avisosApagados.includes(r.tipo)).map(({ tipo: _t, soloContratista: _s, ...r }) => r);
}
