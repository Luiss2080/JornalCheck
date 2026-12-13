import { config } from '../../config';
import { validar, type CampoDef, type Sentencia } from '../modelo';

const campos: CampoDef[] = [
  { etiqueta: 'Nombre', tipo: 'texto' },
  { etiqueta: 'Monto', tipo: 'positivo' },
  { etiqueta: 'Fecha', tipo: 'fecha' },
  { etiqueta: 'Nota', tipo: 'texto?' },
];

describe('validar', () => {
  it('convierte los textos y completa la fecha de hoy', () => {
    expect(validar(campos, [' Ana ', '12,5', '', ''], '2026-01-05')).toEqual({ valores: ['Ana', 12.5, '2026-01-05', null] });
  });

  it('rechaza datos faltantes, montos en cero y fechas imposibles', () => {
    expect(validar(campos, ['', '5', '', ''], '2026-01-05')).toHaveProperty('error');
    expect(validar(campos, ['Ana', '0', '', ''], '2026-01-05')).toHaveProperty('error');
    expect(validar(campos, ['Ana', '5', '2026-02-30', ''], '2026-01-05')).toHaveProperty('error');
  });
});

describe('config', () => {
  const revisar = ({ sql, args }: Sentencia, total: number) => {
    expect(sql.split('?').length - 1).toBe(args.length);
    for (const arg of args) if (typeof arg === 'number') expect(arg).toBeLessThan(total);
  };

  it('cada consulta recibe los datos que necesita', () => {
    for (const sentencia of config.insertar) revisar(sentencia, config.campos.length);
    for (const seccion of config.secciones) revisar(seccion.insertar, seccion.campos.length);
  });
});
