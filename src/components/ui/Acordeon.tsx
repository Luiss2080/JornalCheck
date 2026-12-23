import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { fuentes, neutros, sombra } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { useReducirMovimiento } from './movimiento';
import { Pulsa } from './Pulsa';

type Props = {
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  children: ReactNode;
  abierto: boolean;
  onAlternar: () => void;
  oscuro?: boolean;
};

/** Pregunta frecuente: al tocarla se despliega la respuesta con altura y flecha animadas. */
export function Acordeon({ titulo, icono, children, abierto, onAlternar, oscuro }: Props) {
  const reducir = useReducirMovimiento();
  const [alto, setAlto] = useState(0);
  const p = useState(() => new Animated.Value(abierto ? 1 : 0))[0];

  useEffect(() => {
    if (reducir) {
      p.setValue(abierto ? 1 : 0);
      return;
    }
    Animated.timing(p, { toValue: abierto ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [abierto, p, reducir]);

  return (
    <View className="bg-white rounded-tarjeta" style={estilos.tarjeta}>
      <Pulsa onPress={onAlternar} accessibilityState={{ expanded: abierto }} accessibilityLabel={titulo} className="flex-row items-center gap-[12px] p-[12px]">
        <IconoMarca icono={icono} tamano={46} variante={oscuro ? 'oscuro' : 'marca'} />
        <Text className="flex-1 text-[15.5px] font-extra text-tinta">{titulo}</Text>
        <Animated.View style={{ transform: [{ rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
          <Ionicons name="chevron-down" size={22} color={neutros.gris} />
        </Animated.View>
      </Pulsa>
      <Animated.View style={{ height: alto ? p.interpolate({ inputRange: [0, 1], outputRange: [0, alto] }) : abierto ? undefined : 0, opacity: p, overflow: 'hidden' }}>
        <View
          className="px-[16px] pb-[16px] pl-[70px]"
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h && h !== alto) setAlto(h);
          }}
        >
          {children}
        </View>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { ...sombra },
});

export const estilosAcordeon = { texto: { fontSize: 14, color: neutros.gris, lineHeight: 20 }, enlace: { color: colores.secundario, fontFamily: fuentes.extra } } as const;
