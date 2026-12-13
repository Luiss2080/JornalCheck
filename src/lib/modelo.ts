export type TipoCampo = 'texto' | 'texto?' | 'positivo' | 'positivo?' | 'numero' | 'fecha' | 'fecha?';
export type CampoDef = { etiqueta: string; tipo: TipoCampo };
/** Cada número es el índice de un campo del formulario; 'id' es el registro abierto, 'prev' el último insertado y 'hoy' la fecha actual. */
export type Arg = number | 'id' | 'prev' | 'hoy';
export type Sentencia = { sql: string; args: Arg[] };
export type Seccion = { titulo: string; campos: CampoDef[]; insertar: Sentencia; listar: string };
export type Config = {
  uno: string;
  resumen: { etiqueta: string; dinero: boolean; sql: string };
  campos: CampoDef[];
  insertar: Sentencia[];
  listar: string;
  secciones: Seccion[];
};
export type Fila = { id: number; titulo: string; detalle: string };
export type Valor = string | number | null;

function fechaValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(texto);
}

/** Convierte lo escrito en el formulario a los valores que se guardan, o explica qué falta. */
export function validar(campos: CampoDef[], textos: string[], hoy: string): { valores: Valor[] } | { error: string } {
  const valores: Valor[] = [];
  for (let i = 0; i < campos.length; i++) {
    const { etiqueta, tipo } = campos[i];
    const texto = (textos[i] ?? '').trim();
    if (texto === '') {
      if (tipo === 'fecha') valores.push(hoy);
      else if (tipo.endsWith('?')) valores.push(null);
      else return { error: `Falta completar: ${etiqueta}` };
    } else if (tipo.startsWith('texto')) {
      valores.push(texto);
    } else if (tipo.startsWith('fecha')) {
      if (!fechaValida(texto)) return { error: `${etiqueta}: usa una fecha como 2026-12-31` };
      valores.push(texto);
    } else {
      const numero = Number(texto.replace(',', '.'));
      if (!Number.isFinite(numero) || numero < 0 || (tipo !== 'numero' && numero === 0)) {
        return { error: `${etiqueta}: escribe un número válido` };
      }
      valores.push(numero);
    }
  }
  return { valores };
}
