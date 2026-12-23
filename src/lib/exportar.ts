import { aCSV } from './csv';
import { fechaCorta } from './fechas';
import { formatearMonto } from './format';
import { formatearDias, type LineaPlanilla } from './pago';

export type FilaExportable = LineaPlanilla & { nombre: string };

export const totalNeto = (filas: FilaExportable[]) => Math.round(filas.reduce((s, f) => s + f.neto, 0) * 100) / 100;

const num = (n: number) => String(n).replace('.', ',');

/** CSV con una fila por trabajador (HU-05). Números con punto decimal para abrir bien en hojas de cálculo. */
export function csvPlanilla(filas: FilaExportable[]): string {
  return aCSV(
    ['Trabajador', 'Días', 'Horas extra', 'Básico', 'Extras', 'Adelantos', 'Arrastre', 'Neto a pagar', 'Saldo a favor de la obra'],
    filas.map((f) => [f.nombre, f.dias, f.horasExtra, f.basico, f.extras, f.adelantos, f.arrastre, f.neto, f.saldo]),
  );
}

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** HTML de la planilla para generar el PDF con expo-print. */
export type DatosCierre = { empresa?: string | null; cerradaEn?: string | null; cerradaPor?: string | null; factor?: number | null };

export function htmlPlanilla(desde: string, hasta: string, filas: FilaExportable[], cerrada: boolean, extra: DatosCierre = {}): string {
  const cierre = cerrada && extra.cerradaEn ? ` el ${fechaCorta(extra.cerradaEn.slice(0, 10))}${extra.cerradaPor ? ` por ${escapar(extra.cerradaPor)}` : ''}` : '';
  const factor = extra.factor ? ` · Horas extra × ${num(extra.factor)}` : '';
  const cuerpo = filas
    .map(
      (f) => `<tr>
        <td>${escapar(f.nombre)}</td>
        <td class="n">${formatearDias(f.dias)}</td>
        <td class="n">${num(f.horasExtra)}</td>
        <td class="n">${formatearMonto(f.ganado)}</td>
        <td class="n">${formatearMonto(f.adelantos + f.arrastre)}</td>
        <td class="n total">${formatearMonto(f.neto)}</td>
      </tr>`,
    )
    .join('');
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; }
  .cabecera { border-radius: 16px; padding: 18px 20px; background: linear-gradient(90deg, #b45309, #f59e0b); color: #fff; margin-bottom: 16px; }
  .cabecera h1 { color: #fff; } .cabecera p { color: #fef3c7; margin: 4px 0 0; }
  h1 { margin: 0; color: #b45309; font-size: 24px; }
  .firma { margin-top: 48px; display: flex; gap: 48px; } .firma div { flex: 1; border-top: 1px solid #0f172a; padding-top: 6px; font-size: 12px; color: #64748b; text-align: center; }
  p { margin: 4px 0 16px; color: #64748b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { background: #b45309; color: #fff; text-align: left; padding: 8px; }
  td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
  .n { text-align: right; } .total { font-weight: bold; }
  tfoot td { border-top: 2px solid #b45309; font-weight: bold; font-size: 15px; }
  .estado { margin-top: 24px; color: #64748b; font-size: 12px; }
</style></head><body>
  <div class="cabecera">
    <h1>${escapar(extra.empresa ?? 'JornalCheck')} · Planilla semanal</h1>
    <p>Del ${fechaCorta(desde)} al ${fechaCorta(hasta)} · ${cerrada ? `Planilla cerrada${cierre}` : 'Borrador (sin cerrar)'}${factor}</p>
  </div>
  <table>
    <thead><tr><th>Trabajador</th><th class="n">Días</th><th class="n">H. extra</th><th class="n">Ganado</th><th class="n">Adelantos</th><th class="n">A pagar</th></tr></thead>
    <tbody>${cuerpo}</tbody>
    <tfoot><tr><td colspan="5">Total a pagar</td><td class="n">${formatearMonto(totalNeto(filas))}</td></tr></tfoot>
  </table>
  <p class="estado">Montos en bolivianos (Bs). Total = jornales + horas extra − adelantos y descuentos − saldo arrastrado de la semana anterior. Generado con JornalCheck.</p>
  <div class="firma"><div>Entregué conforme (contratista)</div><div>Recibí conforme (trabajadores)</div></div>
</body></html>`;
}
