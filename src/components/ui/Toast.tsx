import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { espacios, fuentes, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { useReducirMovimiento } from './movimiento';

export type DatosToast = { texto: string; icono?: keyof typeof Ionicons.glyphMap; accion?: string; onAccion?: () => void; id: number };

/** Mensaje breve que entra desde abajo con resorte y se va solo a los 4 s; puede tener «Deshacer». */
export function Toast({ datos, onCerrar }: { datos: DatosToast | null; onCerrar: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const reducir = useReducirMovimiento();
  const p = useState(() => new Animated.Value(0))[0];
  const [visible, setVisible] = useState<DatosToast | null>(null);

  useEffect(() => {
    if (!datos) return;
    setVisible(datos);
    p.setValue(reducir ? 1 : 0);
    if (!reducir) Animated.spring(p, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 8, speed: 14 }).start();
    const t = setTimeout(() => {
      Animated.timing(p, { toValue: 0, duration: reducir ? 0 : 220, useNativeDriver: Platform.OS !== 'web' }).start(() => {
        setVisible(null);
        onCerrar();
      });
    }, 4000);
    return () => clearTimeout(t);
  }, [datos, onCerrar, p, reducir]);

  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      style={[estilos.raiz, { bottom: bottom + 110, opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }]}
    >
      <View style={estilos.caja}>
        <Ionicons name={visible.icono ?? 'checkmark-circle'} size={22} color={colores.primario} />
        <Text style={estilos.texto} numberOfLines={2}>
          {visible.texto}
        </Text>
        {visible.accion && visible.onAccion ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              visible.onAccion?.();
              setVisible(null);
              onCerrar();
            }}
          >
            <Text style={estilos.accion}>{visible.accion}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  raiz: { position: 'absolute', left: espacios.l, right: espacios.l, zIndex: 50, alignItems: 'center' },
  caja: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.m,
    backgroundColor: colores.oscuro,
    borderRadius: radios.boton,
    paddingVertical: 14,
    paddingHorizontal: espacios.l,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  texto: { flex: 1, color: colores.blanco, fontSize: 14.5, fontFamily: fuentes.negrita },
  accion: { color: colores.primario, fontSize: 14.5, fontFamily: fuentes.extra },
});
