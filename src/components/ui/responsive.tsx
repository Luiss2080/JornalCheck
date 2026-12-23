import { Children, type ReactNode } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { espacios } from '../../ui/tokens';
import { Hoja } from './Hoja';
import { useTema } from '../../ui/tema';

/** Ancho desde el que la app se arma como tablet. */
export const ANCHO_TABLET = 768;
/** Ancho máximo del contenido centrado en tablet y en el navegador. */
export const ANCHO_MAXIMO = 960;

/** Medidas de la ventana y si es tablet (se recalcula al girar o cambiar el tamaño). */
export function usePantalla() {
  const { width, height } = useWindowDimensions();
  const tablet = width >= ANCHO_TABLET;
  return { ancho: width, alto: height, tablet, columnas: width >= 1100 ? 3 : tablet ? 2 : 1 };
}

type Props = {
  children: ReactNode;
  /** Columnas en tablet (por defecto 2; 3 en pantallas muy anchas si se pide `maximo={3}`). */
  maximo?: 2 | 3;
  separacion?: number;
  style?: StyleProp<ViewStyle>;
  /** `inicio` evita estirar las tarjetas de una fila (acordeones). */
  alinear?: 'stretch' | 'inicio';
};

/** En celular apila los hijos; en tablet los reparte en 2 o 3 columnas del mismo ancho. */
export function Grilla({
  children,
  maximo = 2,
  separacion = espacios.l,
  style,
  alinear = 'stretch',
}: Props) {
  const { columnas } = usePantalla();
  const n = Math.min(columnas, maximo);
  const hijos = Children.toArray(children).filter(Boolean);
  if (n === 1) return <View style={[{ gap: separacion }, style]}>{hijos}</View>;
  const filas: ReactNode[][] = [];
  hijos.forEach((h, i) => {
    if (i % n === 0) filas.push([]);
    filas[filas.length - 1].push(h);
  });
  return (
    <View style={[{ gap: separacion }, style]}>
      {filas.map((fila, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: separacion,
            alignItems: alinear === 'inicio' ? 'flex-start' : 'stretch',
          }}
        >
          {Array.from({ length: n }, (_, j) => (
            <View key={j} style={{ flex: 1, minWidth: 0 }}>
              {fila[j] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * Lista de filas dentro de hojas blancas con separadores: una sola hoja en celular y,
 * en tablet, las filas repartidas en 2 columnas (una hoja por columna).
 */
export function ListaHojas({
  children,
  relleno = espacios.m,
}: {
  children: ReactNode;
  relleno?: number;
}) {
  const { c } = useTema();
  const { tablet } = usePantalla();
  const filas = Children.toArray(children).filter(Boolean);
  const columnas = tablet && filas.length > 3 ? 2 : 1;
  const mitad = Math.ceil(filas.length / columnas);
  const grupos = columnas === 1 ? [filas] : [filas.slice(0, mitad), filas.slice(mitad)];
  return (
    <View style={{ flexDirection: 'row', gap: espacios.l, alignItems: 'flex-start' }}>
      {grupos.map((g, i) => (
        <Hoja key={i} relleno={relleno} style={{ flex: 1, minWidth: 0 }}>
          {g.map((fila, j) => (
            <View key={j}>
              {j > 0 ? (
                <View style={{ height: 1, backgroundColor: c.linea, marginLeft: 56 }} />
              ) : null}
              {fila}
            </View>
          ))}
        </Hoja>
      ))}
    </View>
  );
}
