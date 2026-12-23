import { Platform, Text as TextoRN, TextInput as CampoRN, type TextInputProps, type TextProps } from 'react-native';

/** Tipografía base de la app (Nunito). Los pesos se piden con fontFamily en cada estilo. */
export const FUENTE_BASE = 'Nunito_400Regular';

export function Text({ style, ...resto }: TextProps) {
  return <TextoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, style]} />;
}

/** En web se quita el contorno negro del navegador al enfocar: el campo en píldora ya marca el foco. */
const sinContorno = Platform.OS === 'web' ? ({ outlineWidth: 0, outlineColor: 'transparent' } as const) : null;

export function TextInput({ style, ...resto }: TextInputProps) {
  return <CampoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, sinContorno, style]} />;
}
