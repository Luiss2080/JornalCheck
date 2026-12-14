import { Text as TextoRN, TextInput as CampoRN, type TextInputProps, type TextProps } from 'react-native';

/** Tipografía base de la app (Nunito). Los pesos se piden con fontFamily en cada estilo. */
export const FUENTE_BASE = 'Nunito_400Regular';

export function Text({ style, ...resto }: TextProps) {
  return <TextoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, style]} />;
}

export function TextInput({ style, ...resto }: TextInputProps) {
  return <CampoRN {...resto} style={[{ fontFamily: FUENTE_BASE }, style]} />;
}
