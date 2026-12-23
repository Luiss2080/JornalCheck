import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '../../theme';
import { imagenes } from '../../ui/imagenes';
import { degradados, espacios, fuentes } from '../../ui/tokens';
import { Text } from '../Texto';
import { FondoDegradado } from './FondoDegradado';
import { ImagenFondo } from './ImagenFondo';

type BotonRedondoProps = {
  icono: keyof typeof Ionicons.glyphMap;
  etiqueta: string;
  onPress: () => void;
  /** Número para el globito rojo. */
  contador?: number;
};

/** Botón circular oscuro translúcido para la cabecera. */
export function BotonRedondo({ icono, etiqueta, onPress, contador }: BotonRedondoProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={contador ? `${etiqueta}, ${contador} pendientes` : etiqueta}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [estilos.redondo, pressed && { opacity: 0.8 }]}
    >
      <Ionicons name={icono} size={22} color={colores.blanco} />
      {contador ? (
        <View style={estilos.globo}>
          <Text style={estilos.textoGlobo}>{contador > 9 ? '9+' : contador}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

type Props = {
  titulo: string;
  subtitulo?: string;
  /** Imagen de fondo; por defecto la cabecera de obra. */
  imagen?: ImageSourcePropType;
  /** Elemento a la izquierda del título, por ejemplo el avatar. */
  izquierda?: ReactNode;
  /** Botones redondos a la derecha. */
  acciones?: ReactNode;
  onAtras?: () => void;
  /** Contenido extra debajo del título. */
  children?: ReactNode;
  /** Espacio que deja abajo para que la hoja se monte encima. */
  solape?: number;
  /** Alto mínimo del área de la imagen (sin contar la barra de estado). */
  altoMinimo?: number;
};

/** Cabecera de marca: foto de obra con velo degradado, título blanco y botones redondos. */
export function EncabezadoApp({ titulo, subtitulo, imagen = imagenes.cabeceraInicio, izquierda, acciones, onAtras, children, solape = 30, altoMinimo = 120 }: Props) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[estilos.cabecera, { paddingTop: top + espacios.m, paddingBottom: solape + espacios.l, minHeight: top + altoMinimo + solape }]}>
      <FondoDegradado colores={degradados.boton} />
      <ImagenFondo source={imagen} />
      <FondoDegradado colores={degradados.velo} direccion="vertical" />
      <View style={[estilos.fila, estilos.centrado]}>
        {onAtras ? <BotonRedondo icono="chevron-back" etiqueta="Volver" onPress={onAtras} /> : null}
        {izquierda}
        <View style={estilos.textos}>
          {subtitulo && izquierda ? (
            <Text style={estilos.subtitulo} numberOfLines={1}>
              {subtitulo}
            </Text>
          ) : null}
          <Text accessibilityRole="header" style={[estilos.titulo, izquierda ? estilos.tituloGrande : null]} numberOfLines={1}>
            {titulo}
          </Text>
          {subtitulo && !izquierda ? (
            <Text style={estilos.subtitulo} numberOfLines={1}>
              {subtitulo}
            </Text>
          ) : null}
        </View>
        {acciones ? <View style={estilos.acciones}>{acciones}</View> : null}
      </View>
      <View style={estilos.centrado}>{children}</View>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecera: { paddingHorizontal: espacios.xl, overflow: 'hidden', backgroundColor: colores.secundario },
  fila: { flexDirection: 'row', alignItems: 'center' },
  centrado: { width: '100%', maxWidth: 960, alignSelf: 'center' },
  textos: { flex: 1, marginHorizontal: espacios.m },
  titulo: { color: colores.blanco, fontSize: 22, fontFamily: fuentes.extra, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 },
  tituloGrande: { fontSize: 28 },
  subtitulo: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontFamily: fuentes.negrita, marginTop: 2, textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 },
  acciones: { flexDirection: 'row', gap: espacios.s },
  redondo: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(15,23,42,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  globo: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colores.peligro,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colores.blanco,
  },
  textoGlobo: { color: colores.blanco, fontSize: 10, fontFamily: fuentes.extra },
});
