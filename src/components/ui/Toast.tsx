import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { Text } from '../Texto';
import { useReducirMovimiento } from './movimiento';

export type DatosToast = { texto: string; icono?: keyof typeof Ionicons.glyphMap; accion?: string; onAccion?: () => void; id: number };

/** Mensaje breve que entra desde abajo con resorte y se va solo a los 4 s; puede tener «Deshacer». */
export function Toast({ datos, onCerrar }: { datos: DatosToast | null; onCerrar: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const reducir = useReducirMovimiento();
  const p = useState(() => new Animated.Value(0))[0];
  const visible = datos;

  useEffect(() => {
    if (!datos) return;
    p.setValue(reducir ? 1 : 0);
    if (!reducir) Animated.spring(p, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 8, speed: 14 }).start();
    const t = setTimeout(() => {
      Animated.timing(p, { toValue: 0, duration: reducir ? 0 : 220, useNativeDriver: Platform.OS !== 'web' }).start(() => onCerrar());
    }, 4000);
    return () => clearTimeout(t);
  }, [datos, onCerrar, p, reducir]);

  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
      className="absolute left-[16px] right-[16px] z-[50] items-center" style={{ bottom: bottom + 110, opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}
    >
      <View className="w-full max-w-[480px] flex-row items-center gap-[12px] bg-tinta rounded-boton py-[14px] px-[16px]" style={estilos.caja}>
        <Ionicons name={visible.icono ?? 'checkmark-circle'} size={22} color={colores.primario} />
        <Text className="flex-1 text-white text-[14.5px] font-negrita" numberOfLines={2}>
          {visible.texto}
        </Text>
        {visible.accion && visible.onAccion ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              visible.onAccion?.();
              onCerrar();
            }}
          >
            <Text className="text-primario text-[14.5px] font-extra">{visible.accion}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  caja: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12 },
});
