import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { colores, radios } from '../theme';
import { Text, TextInput } from './Texto';

type Props = Omit<TextInputProps, 'style'> & {
  etiqueta: string;
  icono: keyof typeof Ionicons.glyphMap;
  error?: string | null;
  /** Muestra el ojo para ver u ocultar el texto. */
  secreto?: boolean;
};

/** Campo de formulario con ícono, etiqueta accesible y error visible junto al campo. */
export function Campo({ etiqueta, icono, error, secreto, ...resto }: Props) {
  const [visible, setVisible] = useState(false);
  const [enfocado, setEnfocado] = useState(false);

  return (
    <View style={estilos.grupo}>
      <View style={[estilos.campo, enfocado && estilos.enfocado, !!error && estilos.conError]}>
        <View style={estilos.icono}>
          <Ionicons name={icono} size={20} color={colores.secundario} />
        </View>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholder={etiqueta}
          placeholderTextColor={colores.textoSuave}
          style={estilos.entrada}
          secureTextEntry={secreto && !visible}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setEnfocado(true)}
          onBlur={() => setEnfocado(false)}
          {...resto}
        />
        {secreto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            hitSlop={12}
            onPress={() => setVisible((v) => !v)}
            style={estilos.ojo}
          >
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={22} color={colores.textoSuave} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={estilos.error}>{error}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 4 },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    backgroundColor: colores.superficieSuave,
    borderRadius: radios.campo,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingRight: 12,
  },
  enfocado: { borderColor: colores.primario, backgroundColor: colores.blanco },
  conError: { borderColor: colores.peligro },
  icono: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colores.crema,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  entrada: { flex: 1, fontSize: 16, color: colores.texto, paddingVertical: 12 },
  ojo: { padding: 4 },
  error: { color: colores.peligro, fontSize: 13, marginLeft: 8 },
});
