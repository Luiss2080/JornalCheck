import { csvPlanilla, htmlPlanilla, totalNeto } from '../exportar';
import { calcularSemana } from '../pago';

const filas = [
  { nombre: 'Juan', ...calcularSemana({ jornal: 100, asistencias: [{ estado: 'presente', horas: 8 }, { estado: 'presente', horas: 8 }], adelantos: [50] }) },
  { nombre: 'Ana "la jefa", maestra', ...calcularSemana({ jornal: 80, asistencias: [{ estado: 'medio_dia', horas: 4 }], adelantos: [] }) },
];

describe('exportar', () => {
  it('CP-05-2: el CSV trae una fila por trabajador con encabezado', () => {
    const lineas = csvPlanilla(filas).split('\n');
    expect(lineas).toHaveLength(3);
    expect(lineas[0]).toContain('Trabajador');
    expect(lineas[1].startsWith('Juan,2,0,200,0,50,0,150,0')).toBe(true);
  });

  it('el CSV escapa comillas y comas en los nombres', () => {
    expect(csvPlanilla(filas)).toContain('"Ana ""la jefa"", maestra"');
  });

  it('suma el total a pagar', () => {
    expect(totalNeto(filas)).toBe(190);
  });

  it('CP-05-1: el HTML muestra el detalle, el total y el estado', () => {
    const html = htmlPlanilla('2026-12-14', '2026-12-20', filas, true);
    expect(html).toContain('14/12/2026');
    expect(html).toContain('Bs 190,00');
    expect(html).toContain('Planilla cerrada');
    expect(htmlPlanilla('2026-12-14', '2026-12-20', filas, false)).toContain('Borrador');
  });

  it('el HTML muestra la empresa, el cierre y el factor', () => {
    const html = htmlPlanilla('2026-12-14', '2026-12-20', filas, true, { empresa: 'Constructora Suárez', cerradaEn: '2026-12-19T18:30:00Z', cerradaPor: 'contratista', factor: 1.5 });
    expect(html).toContain('Constructora Suárez · Planilla semanal');
    expect(html).toContain('Planilla cerrada el 19/12/2026 por contratista');
    expect(html).toContain('Horas extra × 1,5');
  });

  it('el HTML escapa nombres con caracteres especiales', () => {
    const html = htmlPlanilla('2026-12-14', '2026-12-20', [{ ...filas[0], nombre: '<b>Pepe</b>' }], false);
    expect(html).not.toContain('<b>Pepe</b>');
    expect(html).toContain('&lt;b&gt;Pepe');
  });
});
