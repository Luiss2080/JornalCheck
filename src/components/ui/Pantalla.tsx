import type { ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espacios } from '../../ui/tokens';
import { BarraInferior, ALTO_TOTAL_BARRA } from './BarraInferior';
import { usePantalla } from './responsive';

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
  const { top, bottom } = useSafeAreaInsets();
  const { tablet } = usePantalla();
  const abajo = Math.max(bottom, 10);
  const reservado = barra ? ALTO_TOTAL_BARRA + abajo + espacios.l : pie ? espacios.l : espacios.xxl + bottom;
  return (
    <View className="flex-1 bg-fondo-claro dark:bg-noche-fondo">
      {/* La cabecera va dentro del scroll y se desplaza con el contenido, como en CrucePass:
          fija, los títulos sin tarjeta pasaban por encima de su borde inferior. zIndex: la
          hoja que la solapa se pinta encima de sus capas absolutas. */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: reservado }}
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {encabezado}
        <View className={tablet ? 'z-[1] w-full max-w-[960px] self-center px-[24px] gap-[20px]' : 'z-[1] px-[16px] gap-[16px]'} style={{ marginTop: -solape }}>
          {children}
        </View>
      </ScrollView>
      {/* Franja de marca bajo la barra de estado: al irse la cabecera, los íconos claros siguen legibles. */}
      {top > 0 ? <View className="absolute top-0 left-0 right-0 z-[4] bg-secundario" style={{ height: top }} pointerEvents="none" /> : null}
      {pie ? (
        <View className="z-[2] px-[20px] pt-[12px] bg-white dark:bg-noche-superficie rounded-tl-[24px] rounded-tr-[24px]" style={[estilos.pie, { paddingBottom: bottom + espacios.m }]}>
          <View className="w-full max-w-[960px] self-center">{pie}</View>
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
  // Sombra hacia arriba del pie fijo (desplazamiento negativo: no hay clase equivalente).
  pie: { shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
});
