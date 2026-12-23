import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colores } from '../../theme';
import { espacios, fuentes, neutros } from '../../ui/tokens';
import { Text } from '../Texto';
import { useProgreso } from './useProgreso';

export type Barra = { etiqueta: string; valor: number; resaltada?: boolean; texto?: string };

let contadorIds = 0;
const nuevoId = (base: string) => `${base}-${++contadorIds}`;

/** Barras verticales hechas con SVG que crecen desde abajo al aparecer. */
export function GraficoBarras({ datos, alto = 120, formato = (n: number) => String(n).replace('.', ',') }: { datos: Barra[]; alto?: number; formato?: (n: number) => string }) {
  const [ancho, setAncho] = useState(0);
  const [id] = useState(() => nuevoId('barra'));
  const p = useProgreso(datos.map((d) => d.valor).join(','));
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  const paso = datos.length ? ancho / datos.length : 0;
  const grosor = Math.min(26, Math.max(8, paso * 0.55));
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessible accessibilityLabel={datos.map((d) => `${d.etiqueta}: ${d.texto ?? formato(d.valor)}`).join(', ')}>
      <View style={estilos.valores}>
        {datos.map((d, i) => (
          <Text key={i} style={[estilos.valor, { width: paso }]} numberOfLines={1}>
            {d.valor > 0 ? (d.texto ?? formato(d.valor)) : ''}
          </Text>
        ))}
      </View>
      {ancho > 0 ? (
        <Svg width={ancho} height={alto}>
          <Defs>
            <LinearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colores.primario} />
              <Stop offset="1" stopColor={colores.secundario} />
            </LinearGradient>
            <LinearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colores.claro} />
              <Stop offset="1" stopColor={colores.crema} />
            </LinearGradient>
          </Defs>
          {datos.map((d, i) => {
            const h = Math.max(6, (d.valor / maximo) * (alto - 4) * p);
            return <Rect key={i} x={i * paso + (paso - grosor) / 2} y={alto - h} width={grosor} height={h} rx={Math.min(8, grosor / 2)} fill={`url(#${id}-${d.resaltada ? 'a' : 'b'})`} />;
          })}
        </Svg>
      ) : (
        <View style={{ height: alto }} />
      )}
      <View style={estilos.etiquetas}>
        {datos.map((d, i) => (
          <Text key={i} style={[estilos.etiqueta, { width: paso }, d.resaltada && estilos.resaltada]} numberOfLines={1}>
            {d.etiqueta}
          </Text>
        ))}
      </View>
    </View>
  );
}

export type Porcion = { etiqueta: string; valor: number; color: string; texto?: string };

/** Paleta de porciones (ámbar, pizarra, naranja, azul, rosa, gris). */
export const COLORES_PORCION = [colores.primario, colores.oscuro, colores.secundario, '#2563EB', '#DB2777', '#94A3B8'];

/** Gráfico de dona con SVG que se dibuja girando al aparecer, con su leyenda. */
export function Dona({ datos, centro, subcentro, tamano = 150 }: { datos: Porcion[]; centro: string; subcentro?: string; tamano?: number }) {
  const p = useProgreso(datos.map((d) => d.valor).join(','), 1100);
  const total = datos.reduce((s, d) => s + d.valor, 0);
  const grosor = 22;
  const r = (tamano - grosor) / 2;
  const circ = 2 * Math.PI * r;
  let acumulado = 0;
  return (
    <View style={estilos.dona}>
      <View style={{ width: tamano, height: tamano }} accessible accessibilityLabel={`${centro} ${subcentro ?? ''}. ${datos.map((d) => `${d.etiqueta}: ${d.texto ?? d.valor}`).join(', ')}`}>
        <Svg width={tamano} height={tamano}>
          <Circle cx={tamano / 2} cy={tamano / 2} r={r} stroke={neutros.fondoClaro} strokeWidth={grosor} fill="none" />
          <G transform={`rotate(-90 ${tamano / 2} ${tamano / 2})`}>
            {total > 0
              ? datos.map((d, i) => {
                  const largo = (d.valor / total) * circ * p;
                  const desplazamiento = -acumulado * p;
                  acumulado += (d.valor / total) * circ;
                  return (
                    <Circle
                      key={i}
                      cx={tamano / 2}
                      cy={tamano / 2}
                      r={r}
                      stroke={d.color}
                      strokeWidth={grosor}
                      fill="none"
                      strokeDasharray={`${Math.max(0, largo - 2)} ${circ}`}
                      strokeDashoffset={desplazamiento}
                    />
                  );
                })
              : null}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, estilos.centro]} pointerEvents="none">
          <Text style={estilos.centroTexto} numberOfLines={1} adjustsFontSizeToFit>
            {centro}
          </Text>
          {subcentro ? <Text style={estilos.centroSub}>{subcentro}</Text> : null}
        </View>
      </View>
      <View style={estilos.leyenda}>
        {datos.map((d, i) => (
          <View key={i} style={estilos.leyendaFila}>
            <View style={[estilos.punto, { backgroundColor: d.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={estilos.leyendaTexto} numberOfLines={1}>
                {d.etiqueta}
              </Text>
              <Text style={estilos.leyendaValor}>{d.texto ?? d.valor}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Barra horizontal de progreso con degradado que se llena al aparecer (ranking). */
export function BarraProgreso({ etiqueta, texto, fraccion }: { etiqueta: string; texto: string; fraccion: number }) {
  const p = useProgreso(fraccion, 900);
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${etiqueta}: ${texto}`}>
      <View style={estilos.progresoFila}>
        <Text style={estilos.progresoEtiqueta} numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text style={estilos.progresoTexto}>{texto}</Text>
      </View>
      <View style={estilos.pista}>
        <View style={[estilos.relleno, { width: `${Math.max(2, Math.min(1, fraccion) * 100 * p)}%` }]} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  valores: { flexDirection: 'row', marginBottom: 4 },
  valor: { textAlign: 'center', fontSize: 12, fontFamily: fuentes.extra, color: neutros.tinta },
  etiquetas: { flexDirection: 'row', marginTop: 6 },
  etiqueta: { textAlign: 'center', fontSize: 12, fontFamily: fuentes.negrita, color: neutros.gris },
  resaltada: { color: colores.secundario, fontFamily: fuentes.extra },
  dona: { flexDirection: 'row', alignItems: 'center', gap: espacios.l },
  centro: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  centroTexto: { fontSize: 17, fontFamily: fuentes.extra, color: neutros.tinta },
  centroSub: { fontSize: 12, color: neutros.gris },
  leyenda: { flex: 1, gap: espacios.s },
  leyendaFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  punto: { width: 12, height: 12, borderRadius: 6 },
  leyendaTexto: { fontSize: 14, fontFamily: fuentes.extra, color: neutros.tinta },
  leyendaValor: { fontSize: 12.5, color: neutros.gris },
  progresoFila: { flexDirection: 'row', justifyContent: 'space-between', gap: espacios.s },
  progresoEtiqueta: { flex: 1, fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
  progresoTexto: { fontSize: 13.5, color: neutros.gris },
  pista: { height: 12, borderRadius: 6, backgroundColor: neutros.fondoClaro, overflow: 'hidden' },
  relleno: { height: 12, borderRadius: 6, backgroundColor: colores.secundario },
});
