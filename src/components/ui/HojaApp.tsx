import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { espacios } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { useReducirMovimiento } from './movimiento';
import { Pulsa } from './Pulsa';
import { useTema } from '../../ui/tema';

export type OpcionHojaDatos = {
  icono: keyof typeof Ionicons.glyphMap;
  texto: string;
  detalle?: string;
  onPress?: () => void;
  /** Acción destructiva (se pinta en rojo). */
  peligro?: boolean;
  /** Imagen de catálogo en lugar del ícono (por ejemplo, el oficio del trabajador). */
  imagen?: ImageSourcePropType;
  /** Elemento a la derecha en lugar de la flecha (monto, insignia). */
  derecha?: ReactNode;
  /** Opción marcada como elegida. */
  elegida?: boolean;
};

/** Fila de lista con ícono de marca, texto, detalle y flecha (equivale a `OpcionHoja`). */
export function OpcionHoja({ icono, texto, detalle, onPress, peligro, imagen, derecha, elegida }: OpcionHojaDatos) {
  const { c } = useTema();
  const contenido = (
    <>
      {peligro ? (
        <View className="w-[44px] h-[44px] rounded-[13px] bg-[#FEE2E2] items-center justify-center">
          <Ionicons name={icono} size={22} color={colores.peligro} />
        </View>
      ) : imagen ? (
        <View className="w-[44px] h-[44px] rounded-icono bg-crema dark:bg-noche-crema items-center justify-center overflow-hidden">
          <Image source={imagen} style={estilos.imagen} accessibilityIgnoresInvertColors />
        </View>
      ) : (
        <IconoMarca icono={icono} tamano={44} />
      )}
      <View className="flex-1">
        <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta" style={peligro && { color: colores.peligro }} numberOfLines={2}>
          {texto}
        </Text>
        {detalle ? (
          <Text className="text-[13px] text-gris dark:text-noche-gris mt-[1px]" numberOfLines={2}>
            {detalle}
          </Text>
        ) : null}
      </View>
      {derecha ?? (elegida ? <Ionicons name="checkmark-circle" size={22} color={c.marca} /> : onPress ? <Ionicons name="chevron-forward" size={20} color={c.gris} /> : null)}
    </>
  );
  if (!onPress) {
    return (
      <View className="flex-row items-center min-h-[60px] py-[8px] gap-[12px]" accessible accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto}>
        {contenido}
      </View>
    );
  }
  return (
    <Pulsa onPress={onPress} accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto} accessibilityState={{ selected: !!elegida }} className="flex-row items-center min-h-[60px] py-[8px] gap-[12px]">
      {contenido}
    </Pulsa>
  );
}

/** Separador fino entre filas dentro de una hoja. */
export function Separador() {
  return <View className="h-[1px] bg-linea dark:bg-noche-linea ml-[56px]" />;
}

type Props = {
  visible: boolean;
  titulo: string;
  subtitulo?: string;
  opciones?: OpcionHojaDatos[];
  onCerrar: () => void;
  /** Contenido libre (por ejemplo un formulario) en lugar de opciones. */
  children?: ReactNode;
};

/** Hoja inferior con opciones o contenido (equivale a `HojaApp`). Tocar fuera o «Cancelar» la cierra. */
export function HojaApp({ visible, titulo, subtitulo, opciones = [], onCerrar, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  const reducir = useReducirMovimiento();
  const subida = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!visible) return;
    if (reducir) {
      subida.setValue(1);
      return;
    }
    subida.setValue(0);
    // Hoja con resorte, como en CrucePass.
    Animated.spring(subida, { toValue: 1, useNativeDriver: Platform.OS !== 'web', bounciness: 7, speed: 13 }).start();
  }, [visible, reducir, subida]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View className="flex-1 justify-end bg-[rgba(15,23,42,0.45)]">
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" accessibilityRole="button" />
        <Animated.View className="max-h-[88%] w-full max-w-[640px] self-center bg-white dark:bg-noche-superficie rounded-tl-[24px] rounded-tr-[24px] px-[20px] pt-[12px]" style={{ paddingBottom: bottom + espacios.l, transform: [{ translateY: subida.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }] }}>
          <View className="self-center w-[44px] h-[5px] rounded-[3px] bg-linea dark:bg-noche-linea" />
          <Text accessibilityRole="header" className="text-[19px] font-extra text-tinta dark:text-noche-tinta mt-[16px]">
            {titulo}
          </Text>
          {subtitulo ? <Text className="text-[13.5px] text-gris dark:text-noche-gris mt-[2px]">{subtitulo}</Text> : null}
          <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {opciones.map((o, i) => (
              <OpcionHoja
                key={o.texto + i}
                {...o}
                onPress={
                  o.onPress
                    ? () => {
                        onCerrar();
                        o.onPress?.();
                      }
                    : undefined
                }
              />
            ))}
            {children}
          </ScrollView>
          <Pressable accessibilityRole="button" onPress={onCerrar} className="mt-[8px] items-center py-[14px]">
            <Text className="text-[15px] font-extra text-secundario dark:text-noche-marca">Cancelar</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  imagen: { width: 40, height: 40 },
});
