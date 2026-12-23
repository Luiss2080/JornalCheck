import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { BotonDegradado, FondoDegradado, useReducirMovimiento } from '../src/components/ui';
import { colores, NOMBRE } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

const PASOS: { imagen: ImageSourcePropType; titulo: string; resaltado: string; texto: string }[] = [
  { imagen: imagenes.bienvenida.asistencia, titulo: 'Marca la asistencia', resaltado: 'con foto', texto: 'Una foto de la cuadrilla, la hora y la ubicación quedan como constancia. Sin internet.' },
  { imagen: imagenes.bienvenida.adelantos, titulo: 'Adelantos', resaltado: 'firmados', texto: 'El trabajador firma con el dedo y el adelanto se descuenta solo en la planilla.' },
  { imagen: imagenes.bienvenida.planilla, titulo: 'La planilla', resaltado: 'sin cuaderno', texto: 'Jornales, horas extra y adelantos calculados. Cierra la semana y comparte el PDF.' },
];

/** Bienvenida de 3 pasos: aparece la primera vez antes del acceso y luego desde el Centro de ayuda. */
export default function Bienvenida() {
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const { usuario, terminarBienvenida } = useSesion();
  const reducir = useReducirMovimiento();
  const ancho = Math.min(width, 520);
  const desplazamiento = useState(() => new Animated.Value(0))[0];
  const lista = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void } | null>(null);
  const [paso, setPaso] = useState(0);

  async function terminar() {
    await terminarBienvenida();
    // Sin sesión, la navegación protegida pasa sola al acceso.
    if (usuario) router.back();
  }

  function ir(i: number) {
    lista.current?.scrollTo({ x: i * ancho, animated: !reducir });
    setPaso(i);
  }

  return (
    <View style={[estilos.raiz, { paddingTop: top + espacios.m, paddingBottom: bottom + espacios.xl }]}>
      <View style={estilos.fondo} pointerEvents="none">
        <FondoDegradado colores={[colores.crema, neutros.fondoClaro]} direccion="vertical" />
      </View>
      <View style={[estilos.barra, { width: ancho }]}>
        <View style={estilos.marca}>
          <Image source={imagenes.logo} style={estilos.logo} accessibilityIgnoresInvertColors />
          <Text style={estilos.nombre}>{NOMBRE}</Text>
        </View>
        {paso < PASOS.length - 1 ? (
          <Pressable accessibilityRole="button" onPress={() => void terminar()} hitSlop={10}>
            <Text style={estilos.saltar}>Saltar</Text>
          </Pressable>
        ) : null}
      </View>

      <Animated.ScrollView
        ref={lista as never}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width: ancho, flexGrow: 0 }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: desplazamiento } } }], { useNativeDriver: Platform.OS !== 'web' })}
        onMomentumScrollEnd={(e) => setPaso(Math.round(e.nativeEvent.contentOffset.x / ancho))}
        onScrollEndDrag={(e) => Platform.OS === 'web' && setPaso(Math.round(e.nativeEvent.contentOffset.x / ancho))}
      >
        {PASOS.map((p, i) => {
          const entrada = { inputRange: [(i - 1) * ancho, i * ancho, (i + 1) * ancho], extrapolate: 'clamp' as const };
          return (
            <View key={p.titulo} style={[estilos.pagina, { width: ancho }]} accessibilityLabel={`Paso ${i + 1} de ${PASOS.length}. ${p.titulo} ${p.resaltado}. ${p.texto}`}>
              <Animated.Image
                source={p.imagen}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
                style={[
                  estilos.imagen,
                  { width: ancho * 0.78, height: ancho * 0.78 },
                  reducir ? null : { transform: [{ scale: desplazamiento.interpolate({ ...entrada, outputRange: [0.7, 1, 0.7] }) }], opacity: desplazamiento.interpolate({ ...entrada, outputRange: [0.2, 1, 0.2] }) },
                ]}
              />
              <Text style={estilos.titulo}>
                {p.titulo} <Text style={estilos.resaltado}>{p.resaltado}</Text>
              </Text>
              <Text style={estilos.texto}>{p.texto}</Text>
            </View>
          );
        })}
      </Animated.ScrollView>

      <View style={[estilos.pie, { width: ancho }]}>
        <View style={estilos.puntos} accessibilityRole="tablist">
          {PASOS.map((_, i) => {
            const rango = { inputRange: [(i - 1) * ancho, i * ancho, (i + 1) * ancho], extrapolate: 'clamp' as const };
            return (
              <Pressable key={i} accessibilityRole="tab" accessibilityLabel={`Paso ${i + 1}`} accessibilityState={{ selected: paso === i }} onPress={() => ir(i)} hitSlop={8}>
                <Animated.View
                  style={[
                    estilos.punto,
                    reducir
                      ? { width: paso === i ? 26 : 10, backgroundColor: paso === i ? colores.secundario : colores.claro }
                      : {
                          width: desplazamiento.interpolate({ ...rango, outputRange: [10, 26, 10] }),
                          backgroundColor: desplazamiento.interpolate({ ...rango, outputRange: [colores.claro, colores.secundario, colores.claro] }),
                        },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
        <BotonDegradado
          texto={paso < PASOS.length - 1 ? 'Siguiente' : usuario ? 'Listo' : 'Empezar'}
          icono={paso < PASOS.length - 1 ? 'arrow-forward' : 'checkmark'}
          onPress={() => (paso < PASOS.length - 1 ? ir(paso + 1) : void terminar())}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, alignItems: 'center', justifyContent: 'space-between', backgroundColor: neutros.fondoClaro },
  fondo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: espacios.xl },
  marca: { flexDirection: 'row', alignItems: 'center', gap: espacios.s },
  logo: { width: 40, height: 40, borderRadius: 12 },
  nombre: { fontSize: 19, fontFamily: fuentes.extra, color: neutros.tinta },
  saltar: { fontSize: 15.5, fontFamily: fuentes.extra, color: colores.secundario },
  pagina: { alignItems: 'center', paddingHorizontal: espacios.xxl },
  imagen: { maxHeight: 380, maxWidth: 380 },
  titulo: { fontSize: 28, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'center', marginTop: espacios.m },
  resaltado: { color: colores.secundario },
  texto: { fontSize: 16, color: neutros.gris, textAlign: 'center', lineHeight: 23, marginTop: espacios.s, maxWidth: 340 },
  pie: { paddingHorizontal: espacios.xl, gap: espacios.xl, alignItems: 'center' },
  puntos: { flexDirection: 'row', gap: espacios.s, alignItems: 'center' },
  punto: { height: 10, borderRadius: 5 },
});
