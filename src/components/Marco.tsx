import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../theme';
import { BarraInferior } from './BarraInferior';

const HERO = require('../../assets/images/home-hero.png');
const ALTO_HERO = 150;
const SOLAPE = 30;

type Props = {
  titulo: string;
  subtitulo?: string;
  /** Botón de volver. Por defecto se muestra salvo en las secciones con barra inferior. */
  atras?: boolean;
  /** Si se indica, se muestra la barra inferior con esa sección activa. */
  activa?: string;
  /** Botones redondos a la derecha de la cabecera. */
  acciones?: ReactNode;
  /** Zona fija al pie (por ejemplo, el botón Guardar). */
  pie?: ReactNode;
  children: ReactNode;
};

/** Botón redondo oscuro para la cabecera. */
export function BotonCabecera({ icono, etiqueta, onPress }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} style={estilos.boton}>
      <Ionicons name={icono} size={22} color={colores.blanco} />
    </Pressable>
  );
}

/**
 * Marco común de las pantallas: ilustración arriba con título, hoja de contenido con esquinas
 * redondeadas que se superpone, y barra inferior o zona fija opcionales.
 */
export function Marco({ titulo, subtitulo, atras, activa, acciones, pie, children }: Props) {
  const insets = useSafeAreaInsets();
  const conAtras = atras ?? !activa;
  const abajo = Math.max(insets.bottom, 10);
  const reservado = activa ? 84 + abajo : pie ? 96 + abajo : 24;

  return (
    <View style={estilos.raiz}>
      <ScrollView contentContainerStyle={{ paddingBottom: reservado }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ height: ALTO_HERO + insets.top }}>
          <Image source={HERO} style={estilos.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={[estilos.titulos, { top: insets.top + 10 }]}>
            {conAtras ? <BotonCabecera icono="chevron-back" etiqueta="Volver" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={estilos.titulo} numberOfLines={1} accessibilityRole="header">
                {titulo}
              </Text>
              {subtitulo ? (
                <Text style={estilos.subtitulo} numberOfLines={1}>
                  {subtitulo}
                </Text>
              ) : null}
            </View>
            {acciones}
          </View>
        </View>
        <View style={estilos.hoja}>{children}</View>
      </ScrollView>

      {pie ? <View style={[estilos.pie, { paddingBottom: abajo }]}>{pie}</View> : null}
      {activa ? (
        <View style={[estilos.barra, { paddingBottom: abajo }]}>
          <BarraInferior activa={activa} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  hero: { position: 'absolute', top: 0, left: 0, width: '100%', aspectRatio: 1080 / 620 },
  titulos: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  titulo: { fontSize: 24, fontWeight: '800', color: colores.oscuro },
  subtitulo: { fontSize: 13, fontWeight: '600', color: colores.oscuro, opacity: 0.8 },
  boton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(15,23,42,0.8)', alignItems: 'center', justifyContent: 'center' },
  hoja: {
    marginTop: -SOLAPE,
    backgroundColor: colores.fondo,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
    minHeight: 300,
  },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde },
  barra: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 6 },
});
