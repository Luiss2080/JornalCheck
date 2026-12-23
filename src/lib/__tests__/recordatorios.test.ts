import { planRecordatorios } from '../recordatorios';

describe('recordatorios del teléfono', () => {
  it('el contratista recibe asistencia diaria y cierre del viernes; el capataz solo asistencia', () => {
    expect(planRecordatorios({ encendidos: true, contratista: true, avisosApagados: [] }).map((r) => r.id)).toEqual(['asistencia-diaria', 'cierre-viernes']);
    expect(planRecordatorios({ encendidos: true, contratista: false, avisosApagados: [] }).map((r) => r.id)).toEqual(['asistencia-diaria']);
  });

  it('respeta los avisos apagados y el interruptor general', () => {
    expect(planRecordatorios({ encendidos: true, contratista: true, avisosApagados: ['asistencia'] }).map((r) => r.id)).toEqual(['cierre-viernes']);
    expect(planRecordatorios({ encendidos: false, contratista: true, avisosApagados: [] })).toEqual([]);
  });

  it('el cierre es el viernes a las 17:00 (6 = viernes para expo-notifications)', () => {
    const [, cierre] = planRecordatorios({ encendidos: true, contratista: true, avisosApagados: [] });
    expect(cierre).toMatchObject({ diaSemana: 6, hora: 17, minuto: 0 });
  });
});
