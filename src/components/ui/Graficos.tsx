import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colores } from '../../theme';
import { Text } from '../Texto';
import { useProgreso } from './useProgreso';
import { useTema } from '../../ui/tema';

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
      <View className="flex-row mb-[4px]">
        {datos.map((d, i) => (
          <Text key={i} className="text-center text-[12px] font-extra text-tinta dark:text-noche-tinta" style={{ width: paso }} numberOfLines={1}>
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
      <View className="flex-row mt-[6px]">
        {datos.map((d, i) => (
          <Text key={i} className={`text-center text-[12px] ${d.resaltada ? 'text-secundario dark:text-noche-marca font-extra' : 'font-negrita text-gris dark:text-noche-gris'}`} style={{ width: paso }} numberOfLines={1}>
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
  const { c } = useTema();
  const p = useProgreso(datos.map((d) => d.valor).join(','), 1100);
  const total = datos.reduce((s, d) => s + d.valor, 0);
  const grosor = 22;
  const r = (tamano - grosor) / 2;
  const circ = 2 * Math.PI * r;
  let acumulado = 0;
  return (
    <View className="flex-row items-center gap-[16px]">
      <View style={{ width: tamano, height: tamano }} accessible accessibilityLabel={`${centro} ${subcentro ?? ''}. ${datos.map((d) => `${d.etiqueta}: ${d.texto ?? d.valor}`).join(', ')}`}>
        <Svg width={tamano} height={tamano}>
          <Circle cx={tamano / 2} cy={tamano / 2} r={r} stroke={c.fondo} strokeWidth={grosor} fill="none" />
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
        <View className="items-center justify-center px-[24px]" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Text className="text-[17px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1} adjustsFontSizeToFit>
            {centro}
          </Text>
          {subcentro ? <Text className="text-[12px] text-gris dark:text-noche-gris">{subcentro}</Text> : null}
        </View>
      </View>
      <View className="flex-1 gap-[8px]">
        {datos.map((d, i) => (
          <View key={i} className="flex-row items-center gap-[8px]">
            <View className="w-[12px] h-[12px] rounded-[6px]" style={{ backgroundColor: d.color }} />
            <View style={{ flex: 1 }}>
              <Text className="text-[14px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                {d.etiqueta}
              </Text>
              <Text className="text-[12.5px] text-gris dark:text-noche-gris">{d.texto ?? d.valor}</Text>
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
      <View className="flex-row justify-between gap-[8px]">
        <Text className="flex-1 text-[15px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text className="text-[13.5px] text-gris dark:text-noche-gris">{texto}</Text>
      </View>
      <View className="h-[12px] rounded-[6px] bg-fondo-claro dark:bg-noche-fondo overflow-hidden">
        <View className="h-[12px] rounded-[6px] bg-secundario" style={{ width: `${Math.max(2, Math.min(1, fraccion) * 100 * p)}%` }} />
      </View>
    </View>
  );
}
