import type { ReactElement, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type RefreshControlProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { espacios, neutros } from '../../ui/tokens';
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
    <View style={estilos.raiz}>
      {encabezado}
      {/* El margen va en una vista envolvente: en web, el ScrollView aplicaba su marginTop
          también al contenido, que quedaba recortado arriba. zIndex: las capas absolutas de
          la cabecera se pintaban encima del contenido que la solapa. */}
      <View style={[estilos.scroll, { marginTop: -solape }]}>
        <ScrollView
          style={estilos.scroll}
          contentContainerStyle={[estilos.contenido, tablet && estilos.contenidoTablet, { paddingBottom: reservado }]}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </View>
      {pie ? (
        <View style={[estilos.pie, { paddingBottom: bottom + espacios.m }]}>
          <View style={estilos.centrado}>{pie}</View>
        </View>
      ) : null}
      {barra ? (
        <View style={[estilos.barra, { paddingBottom: abajo }]} pointerEvents="box-none">
          <BarraInferior activa={barra} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: neutros.fondoClaro },
  scroll: { flex: 1, zIndex: 1 },
  contenido: { paddingHorizontal: espacios.l, gap: espacios.l },
  // Tablet y navegador ancho: columna centrada con ancho máximo.
  contenidoTablet: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', paddingHorizontal: espacios.xxl, gap: espacios.xl },
  centrado: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center' },
  pie: {
    zIndex: 2,
    paddingHorizontal: espacios.xl,
    paddingTop: espacios.m,
    backgroundColor: neutros.blanco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  barra: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 3, paddingHorizontal: 12 },
});
