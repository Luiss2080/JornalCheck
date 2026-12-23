import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { colores } from '../../theme';
import { fuentes, neutros, radios } from '../../ui/tokens';
import { Text, TextInput } from '../Texto';

type Props = Omit<TextInputProps, 'style'> & {
  etiqueta: string;
  icono: keyof typeof Ionicons.glyphMap;
  error?: string | null | false;
  /** Muestra el ojo para ver u ocultar el texto (contraseñas). */
  secreto?: boolean;
  /** Texto de ayuda debajo, cuando no hay error. */
  ayuda?: string;
  /** Texto fijo a la derecha, por ejemplo «Bs». */
  sufijo?: string;
};

/** Campo en píldora con etiqueta, ícono en círculo y error visible (equivale a `Campo`). */
export function Campo({ etiqueta, icono, error, secreto, ayuda, sufijo, ...resto }: Props) {
  const [visible, setVisible] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const borde = error ? colores.peligro : enfocado ? colores.primario : neutros.linea;
  const varias = !!resto.multiline;

  return (
    <View style={estilos.bloque}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={[estilos.caja, varias && estilos.cajaVarias, { borderColor: borde }, enfocado && estilos.cajaEnfocada]}>
        <View style={estilos.circulo}>
          <Ionicons name={icono} size={18} color={colores.secundario} />
        </View>
        <TextInput
          accessibilityLabel={etiqueta}
          placeholderTextColor={neutros.gris}
          secureTextEntry={secreto && !visible}
          autoCorrect={false}
          {...resto}
          autoCapitalize={secreto ? 'none' : resto.autoCapitalize}
          onFocus={(e) => {
            setEnfocado(true);
            resto.onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            resto.onBlur?.(e);
          }}
          style={[estilos.entrada, varias && estilos.entradaVarias]}
        />
        {sufijo ? <Text style={estilos.sufijo}>{sufijo}</Text> : null}
        {secreto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            style={estilos.ojo}
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={neutros.gris} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={estilos.errorFila} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={colores.peligro} />
          <Text style={estilos.error}>{error}</Text>
        </View>
      ) : ayuda ? (
        <Text style={estilos.ayuda}>{ayuda}</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: { gap: 6 },
  etiqueta: { fontSize: 13, fontFamily: fuentes.negrita, color: neutros.tinta, marginLeft: 4 },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: neutros.fondoClaro,
    borderRadius: radios.pildora,
    borderWidth: 1.5,
    paddingLeft: 6,
    paddingRight: 14,
    height: 54,
  },
  cajaEnfocada: { backgroundColor: neutros.blanco },
  // Texto largo: la caja crece y deja de ser una píldora.
  cajaVarias: { height: undefined, minHeight: 110, alignItems: 'flex-start', borderRadius: radios.boton, paddingVertical: 8 },
  circulo: { width: 40, height: 40, borderRadius: 20, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  entrada: { flex: 1, fontSize: 15, color: neutros.tinta, marginLeft: 10, paddingVertical: 0, minWidth: 0 },
  entradaVarias: { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 },
  sufijo: { fontSize: 14, fontFamily: fuentes.extra, color: neutros.gris, marginLeft: 6 },
  ojo: { padding: 4 },
  errorFila: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 12 },
  error: { color: colores.peligro, fontSize: 12.5, fontFamily: fuentes.negrita, flex: 1 },
  ayuda: { color: neutros.gris, fontSize: 12.5, marginLeft: 12 },
});
