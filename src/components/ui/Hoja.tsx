import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { imagenes } from '../../ui/imagenes';
import { espacios, neutros, radios, sombra } from '../../ui/tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Relleno interno; por defecto 16. */
  relleno?: number;
  /** Curva ámbar decorativa en la esquina inferior derecha (como la ola verde de CrucePass). */
  curva?: boolean;
};

/** Tarjeta blanca de esquinas 24 con sombra suave (equivale a `Hoja` de CrucePass). */
export function Hoja({ children, style, relleno = espacios.l, curva }: Props) {
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  return (
    <View
      style={[estilos.hoja, { padding: relleno }, style]}
      onLayout={curva ? (e) => setMedida({ ancho: Math.round(e.nativeEvent.layout.width), alto: Math.round(e.nativeEvent.layout.height) }) : undefined}
    >
      {curva && medida.ancho > 0 ? (
        <View style={[StyleSheet.absoluteFill, estilos.recorte]} pointerEvents="none">
          <Image
            source={imagenes.curva}
            resizeMode="stretch"
            accessibilityIgnoresInvertColors
            style={{ position: 'absolute', right: 0, bottom: 0, width: medida.ancho, height: Math.round(Math.min(medida.alto * 0.5, medida.ancho * 0.4)) }}
          />
        </View>
      ) : null}
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  hoja: { backgroundColor: neutros.blanco, borderRadius: radios.tarjeta, ...sombra },
  recorte: { borderRadius: radios.tarjeta, overflow: 'hidden' },
});
