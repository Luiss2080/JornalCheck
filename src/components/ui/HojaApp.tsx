import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { espacios, fuentes, neutros, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { IconoMarca } from './IconoMarca';
import { useReducirMovimiento } from './movimiento';
import { Pulsa } from './Pulsa';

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
  const contenido = (
    <>
      {peligro ? (
        <View style={estilos.iconoPeligro}>
          <Ionicons name={icono} size={22} color={colores.peligro} />
        </View>
      ) : imagen ? (
        <View style={estilos.cajaImagen}>
          <Image source={imagen} style={estilos.imagen} accessibilityIgnoresInvertColors />
        </View>
      ) : (
        <IconoMarca icono={icono} tamano={44} />
      )}
      <View style={estilos.textos}>
        <Text style={[estilos.texto, peligro && { color: colores.peligro }]} numberOfLines={2}>
          {texto}
        </Text>
        {detalle ? (
          <Text style={estilos.detalle} numberOfLines={2}>
            {detalle}
          </Text>
        ) : null}
      </View>
      {derecha ?? (elegida ? <Ionicons name="checkmark-circle" size={22} color={colores.secundario} /> : onPress ? <Ionicons name="chevron-forward" size={20} color={neutros.gris} /> : null)}
    </>
  );
  if (!onPress) {
    return (
      <View style={estilos.opcion} accessible accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto}>
        {contenido}
      </View>
    );
  }
  return (
    <Pulsa onPress={onPress} accessibilityLabel={detalle ? `${texto}. ${detalle}` : texto} accessibilityState={{ selected: !!elegida }} style={estilos.opcion}>
      {contenido}
    </Pulsa>
  );
}

/** Separador fino entre filas dentro de una hoja. */
export function Separador() {
  return <View style={estilos.separador} />;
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
      <View style={estilos.contenedor}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" accessibilityRole="button" />
        <Animated.View style={[estilos.hoja, { paddingBottom: bottom + espacios.l, transform: [{ translateY: subida.interpolate({ inputRange: [0, 1], outputRange: [420, 0] }) }] }]}>
          <View style={estilos.asa} />
          <Text accessibilityRole="header" style={estilos.titulo}>
            {titulo}
          </Text>
          {subtitulo ? <Text style={estilos.subtitulo}>{subtitulo}</Text> : null}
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
          <Pressable accessibilityRole="button" onPress={onCerrar} style={estilos.cancelar}>
            <Text style={estilos.textoCancelar}>Cancelar</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.45)' },
  hoja: {
    maxHeight: '88%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: neutros.blanco,
    borderTopLeftRadius: radios.tarjeta,
    borderTopRightRadius: radios.tarjeta,
    paddingHorizontal: espacios.xl,
    paddingTop: espacios.m,
  },
  asa: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: neutros.linea },
  titulo: { fontSize: 19, fontFamily: fuentes.extra, color: neutros.tinta, marginTop: espacios.l },
  subtitulo: { fontSize: 13.5, color: neutros.gris, marginTop: 2 },
  opcion: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: espacios.s, gap: espacios.m },
  iconoPeligro: { width: 44, height: 44, borderRadius: 13, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  cajaImagen: { width: 44, height: 44, borderRadius: radios.icono, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imagen: { width: 40, height: 40 },
  textos: { flex: 1 },
  texto: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 13, color: neutros.gris, marginTop: 1 },
  separador: { height: 1, backgroundColor: neutros.linea, marginLeft: 56 },
  cancelar: { marginTop: espacios.s, alignItems: 'center', paddingVertical: 14 },
  textoCancelar: { fontSize: 15, fontFamily: fuentes.extra, color: colores.secundario },
});
