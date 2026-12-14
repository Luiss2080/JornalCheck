/** Reglas de pago (SPEC §3, RN-01 a RN-06). Funciones puras, sin acceso a la base. */

export const HORAS_JORNADA = 8;
export const FACTOR_EXTRA = 1.5;

export type EstadoAsistencia = 'presente' | 'medio_dia' | 'falta';

export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type PagoDia = { dias: number; basico: number; extra: number; horasExtra: number };

/**
 * Pago de un día.
 * RN-01 presente paga el jornal completo; RN-02 medio día paga el 50 % y falta 0;
 * RN-03 cada hora sobre las 8 se paga a (jornal ÷ 8) × factor.
 */
export function pagoDia(jornal: number, estado: string, horas: number, factor: number = FACTOR_EXTRA): PagoDia {
  if (estado === 'presente') {
    const horasExtra = Math.max(0, horas - HORAS_JORNADA);
    return { dias: 1, basico: jornal, extra: (jornal / HORAS_JORNADA) * factor * horasExtra, horasExtra };
  }
  if (estado === 'medio_dia') return { dias: 0.5, basico: jornal / 2, extra: 0, horasExtra: 0 };
  return { dias: 0, basico: 0, extra: 0, horasExtra: 0 };
}

export type EntradaSemana = {
  jornal: number;
  /** `jornal` es el jornal vigente ese día; si falta se usa el jornal actual (cambio no retroactivo). */
  asistencias: { estado: string; horas: number; jornal?: number | null }[];
  /** Adelantos y descuentos de la semana (RN-08: ambos restan). */
  adelantos: number[];
  /** Deuda que viene de la semana anterior (RN-06). */
  arrastre?: number;
  factor?: number;
};

export type LineaPlanilla = {
  dias: number;
  horasExtra: number;
  basico: number;
  extras: number;
  ganado: number;
  adelantos: number;
  arrastre: number;
  /** A pagar esta semana (RN-05); nunca negativo. */
  neto: number;
  /** Saldo a favor de la obra que se arrastra a la semana siguiente (RN-06). */
  saldo: number;
};

export function calcularSemana({ jornal, asistencias, adelantos, arrastre = 0, factor = FACTOR_EXTRA }: EntradaSemana): LineaPlanilla {
  let dias = 0;
  let horasExtra = 0;
  let basico = 0;
  let extras = 0;
  for (const a of asistencias) {
    const p = pagoDia(a.jornal ?? jornal, a.estado, a.horas, factor);
    dias += p.dias;
    horasExtra += p.horasExtra;
    basico += p.basico;
    extras += p.extra;
  }
  const ganado = basico + extras;
  const totalAdelantos = adelantos.reduce((s, m) => s + m, 0);
  const total = ganado - totalAdelantos - arrastre;
  return {
    dias,
    horasExtra,
    basico: redondear(basico),
    extras: redondear(extras),
    ganado: redondear(ganado),
    adelantos: redondear(totalAdelantos),
    arrastre: redondear(arrastre),
    neto: redondear(Math.max(0, total)),
    saldo: redondear(Math.max(0, -total)),
  };
}

/** Texto de días: 5 -> "5", 4.5 -> "4,5". */
export function formatearDias(dias: number): string {
  return String(dias).replace('.', ',');
}
