import { createContext, useContext } from 'react';
import { Platform, StyleSheet, Text as TextoRN, TextInput as CampoRN, type TextInputProps, type TextProps } from 'react-native';

/** Tipografía base de la app (Nunito). Los pesos se piden con fontFamily en cada estilo. */
export const FUENTE_BASE = 'Nunito_400Regular';

/** Escala del texto elegida en Preferencias (1 = normal). */
export const EscalaTexto = createContext(1);

function escalar(style: TextProps['style'], escala: number) {
  if (escala === 1) return style;
  const plano = StyleSheet.flatten(style) ?? {};
  // Sin tamaño propio el texto anidado hereda el del padre, que ya está escalado.
  if (!plano.fontSize) return style;
  return [style, { fontSize: plano.fontSize * escala, ...(plano.lineHeight ? { lineHeight: plano.lineHeight * escala } : null) }];
}

export function Text({ style, ...resto }: TextProps) {
  const escala = useContext(EscalaTexto);
  return <TextoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, escalar(style, escala)]} />;
}

/** En web se quita el contorno negro del navegador al enfocar: el campo en píldora ya marca el foco. */
const sinContorno = Platform.OS === 'web' ? ({ outlineWidth: 0, outlineColor: 'transparent' } as const) : null;

export function TextInput({ style, ...resto }: TextInputProps) {
  const escala = useContext(EscalaTexto);
  return <CampoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, sinContorno, escalar(style, escala)]} />;
}
