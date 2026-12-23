import type { ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espacios } from '../../ui/tokens';
import { BarraInferior, ALTO_TOTAL_BARRA } from './BarraInferior';
import { ANCHO_MAXIMO, usePantalla } from './responsive';

type Props = {
  /** La cabecera (normalmente un EncabezadoApp). */
  encabezado: ReactNode;
  children: ReactNode;
  /** Cuánto sube el contenido sobre la cabecera; igual al `solape` del EncabezadoApp. */
  solape?: number;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Zona fija abajo (por ejemplo el botón Guardar). */
  pie?: ReactNode;
  /** Si se indica, muestra la barra inferior con esa sección activa. */
  barra?: string;
};

/** Marco común: fondo claro, cabecera de marca y contenido que se monta encima con scroll. */
export function Pantalla({ encabezado, children, solape = 30, refreshControl, pie, barra }: Props) {
  const { bottom } = useSafeAreaInsets();
  const { tablet } = usePantalla();
  const abajo = Math.max(bottom, 10);
  const reservado = barra ? ALTO_TOTAL_BARRA + abajo + espacios.l : pie ? espacios.l : espacios.xxl + bottom;
  return (
    <View className="flex-1 bg-fondo-claro">
      {encabezado}
      {/* El margen va en una vista envolvente: en web, el ScrollView aplicaba su marginTop
          también al contenido, que quedaba recortado arriba. zIndex: las capas absolutas de
          la cabecera se pintaban encima del contenido que la solapa. */}
      <View className="flex-1 z-[1]" style={{ marginTop: -solape }}>
        <ScrollView
          className="flex-1 z-[1]"
          contentContainerStyle={[estilos.contenido, tablet && estilos.contenidoTablet, { paddingBottom: reservado }]}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
      {pie ? (
        <View className="z-[2] px-[20px] pt-[12px] bg-white rounded-tl-[24px] rounded-tr-[24px]" style={[estilos.pie, { paddingBottom: bottom + espacios.m }]}>
          <View className="w-full self-center" style={estilos.centrado}>{pie}</View>
        </View>
      ) : null}
      {barra ? (
        <View className="absolute left-0 right-0 bottom-0 z-[3] px-[12px]" style={{ paddingBottom: abajo }} pointerEvents="box-none">
          <BarraInferior activa={barra} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { paddingHorizontal: espacios.l, gap: espacios.l },
  contenidoTablet: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', paddingHorizontal: espacios.xxl, gap: espacios.xl },
  centrado: { maxWidth: ANCHO_MAXIMO },
  pie: { shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
});
