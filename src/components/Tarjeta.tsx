import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colores, radios, sombra } from '../theme';

const CURVA = require('../../assets/images/decor/card-curve.png');

type Props = {
  children: React.ReactNode;
  estilo?: StyleProp<ViewStyle>;
  /** Curva decorativa ámbar en la esquina inferior derecha (como en el diseño de referencia). */
  curva?: boolean;
};

/** Tarjeta blanca de esquinas muy redondeadas con la curva de marca. */
export function Tarjeta({ children, estilo, curva = true }: Props) {
  return (
    <View style={[estilos.tarjeta, sombra, estilo]}>
      {curva ? <Image source={CURVA} style={estilos.curva} resizeMode="stretch" accessibilityIgnoresInvertColors /> : null}
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    overflow: 'hidden',
  },
  curva: { position: 'absolute', right: 0, bottom: 0, width: '100%', height: '55%' },
});
