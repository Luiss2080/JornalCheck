import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { BotonDegradado, FondoDegradado, useReducirMovimiento } from '../src/components/ui';
import { colores, NOMBRE } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';
import { useTema } from '../src/ui/tema';

const PASOS: { imagen: ImageSourcePropType; titulo: string; resaltado: string; texto: string }[] = [
  { imagen: imagenes.bienvenida.asistencia, titulo: 'Marca la asistencia', resaltado: 'con foto', texto: 'Una foto de la cuadrilla, la hora y la ubicación quedan como constancia. Sin internet.' },
  { imagen: imagenes.bienvenida.adelantos, titulo: 'Adelantos', resaltado: 'firmados', texto: 'El trabajador firma con el dedo y el adelanto se descuenta solo en la planilla.' },
  { imagen: imagenes.bienvenida.planilla, titulo: 'La planilla', resaltado: 'sin cuaderno', texto: 'Jornales, horas extra y adelantos calculados. Cierra la semana y comparte el PDF.' },
];

/** Bienvenida de 3 pasos: aparece la primera vez antes del acceso y luego desde el Centro de ayuda. */
export default function Bienvenida() {
  const { c } = useTema();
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
    <View className="flex-1 items-center justify-between bg-fondo-claro dark:bg-noche-fondo" style={{ paddingTop: top + espacios.m, paddingBottom: bottom + espacios.xl }}>
      <View className="absolute top-0 left-0 right-0 bottom-0" pointerEvents="none">
        <FondoDegradado colores={[c.crema, c.fondo]} direccion="vertical" />
      </View>
      <View className="flex-row items-center justify-between px-[20px]" style={{ width: ancho }}>
        <View className="flex-row items-center gap-[8px]">
          <Image source={imagenes.logo} style={estilos.logo} accessibilityIgnoresInvertColors />
          <Text className="text-[19px] font-extra text-tinta dark:text-noche-tinta">{NOMBRE}</Text>
        </View>
        {paso < PASOS.length - 1 ? (
          <Pressable accessibilityRole="button" onPress={() => void terminar()} hitSlop={10}>
            <Text className="text-[15.5px] font-extra text-secundario dark:text-noche-marca">Saltar</Text>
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
            <View key={p.titulo} className="items-center px-[24px]" style={{ width: ancho }} accessibilityLabel={`Paso ${i + 1} de ${PASOS.length}. ${p.titulo} ${p.resaltado}. ${p.texto}`}>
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
              <Text className="text-[28px] font-extra text-tinta dark:text-noche-tinta text-center mt-[12px]">
                {p.titulo} <Text className="text-secundario dark:text-noche-marca">{p.resaltado}</Text>
              </Text>
              <Text className="text-[16px] text-gris dark:text-noche-gris text-center leading-[23px] mt-[8px] max-w-[340px]">{p.texto}</Text>
            </View>
          );
        })}
      </Animated.ScrollView>

      <View className="px-[20px] gap-[20px] items-center" style={{ width: ancho }}>
        <View className="flex-row gap-[8px] items-center" accessibilityRole="tablist">
          {PASOS.map((_, i) => {
            const rango = { inputRange: [(i - 1) * ancho, i * ancho, (i + 1) * ancho], extrapolate: 'clamp' as const };
            return (
              <Pressable key={i} accessibilityRole="tab" accessibilityLabel={`Paso ${i + 1}`} accessibilityState={{ selected: paso === i }} onPress={() => ir(i)} hitSlop={8}>
                <Animated.View
                  className="h-[10px] rounded-[5px]" style={reducir
                      ? { width: paso === i ? 26 : 10, backgroundColor: paso === i ? colores.secundario : colores.claro }
                      : {
                          width: desplazamiento.interpolate({ ...rango, outputRange: [10, 26, 10] }),
                          backgroundColor: desplazamiento.interpolate({ ...rango, outputRange: [colores.claro, colores.secundario, colores.claro] }),
                        }}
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
  logo: { width: 40, height: 40, borderRadius: 12 },
  imagen: { maxHeight: 380, maxWidth: 380 },
});
