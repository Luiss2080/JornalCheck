import { createContext, useContext } from 'react';
import { Platform, StyleSheet, Text as TextoRN, TextInput as CampoRN, type TextInputProps, type TextProps } from 'react-native';

/** Tipografía base de la app (Nunito). Los pesos se piden con las clases font-media, font-negrita o font-extra. */
export const FUENTE_BASE = 'Nunito_400Regular';

/** Escala del texto elegida en Preferencias (1 = normal). */
export const EscalaTexto = createContext(1);

/** Clase de Tailwind que ya trae su propia familia de Nunito. */
const CLASE_FUENTE = /(^|\s)font-(nunito|media|negrita|extra)(\s|$)/;

/** Tamaño y alto de línea escritos como clases arbitrarias (text-[15px], leading-[20px]). */
function medidasDeClase(className?: string) {
  const tam = className?.match(/(?:^|\s)text-\[(\d+(?:\.\d+)?)px\]/);
  const alto = className?.match(/(?:^|\s)leading-\[(\d+(?:\.\d+)?)px\]/);
  return { fontSize: tam ? Number(tam[1]) : undefined, lineHeight: alto ? Number(alto[1]) : undefined };
}

function escalar(style: TextProps['style'], escala: number, className?: string) {
  if (escala === 1) return style;
  const plano = StyleSheet.flatten(style) ?? {};
  const deClase = medidasDeClase(className);
  const fontSize = plano.fontSize ?? deClase.fontSize;
  const lineHeight = plano.lineHeight ?? deClase.lineHeight;
  // Sin tamaño propio el texto anidado hereda el del padre, que ya está escalado.
  if (!fontSize) return style;
  return [style, { fontSize: fontSize * escala, ...(lineHeight ? { lineHeight: lineHeight * escala } : null) }];
}

/** La familia base va en línea solo si la clase no trae una (en línea pisaría a la clase). */
function base(className?: string) {
  return className && CLASE_FUENTE.test(className) ? null : { fontFamily: FUENTE_BASE };
}

export function Text({ style, className, ...resto }: TextProps) {
  const escala = useContext(EscalaTexto);
  return <TextoRN {...resto} className={className} style={[base(className), escalar(style, escala, className)]} />;
}

/** En web se quita el contorno negro del navegador al enfocar: el campo en píldora ya marca el foco. */
const sinContorno = Platform.OS === 'web' ? ({ outlineWidth: 0, outlineColor: 'transparent' } as const) : null;

export function TextInput({ style, className, ...resto }: TextInputProps) {
  const escala = useContext(EscalaTexto);
  return <CampoRN {...resto} className={className} style={[base(className), sinContorno, escalar(style, escala, className)]} />;
}
