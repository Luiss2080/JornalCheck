import { Image, useWindowDimensions, type ImageSourcePropType } from 'react-native';

/**
 * Ilustración de cabecera a todo el ancho, anclada arriba y con alto calculado según su proporción.
 * Va dentro de un contenedor con `overflow: 'hidden'` que recorta la parte que sobra.
 */
export function Hero({ fuente, proporcion }: { fuente: ImageSourcePropType; proporcion: number }) {
  const { width } = useWindowDimensions();
  return (
    <Image
      source={fuente}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
      style={{ position: 'absolute', top: 0, left: 0, width, height: width / proporcion }}
    />
  );
}
