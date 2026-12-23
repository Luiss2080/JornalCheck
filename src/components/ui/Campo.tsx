import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { colores } from '../../theme';
import { neutros, radios } from '../../ui/tokens';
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
    <View className="gap-[6px]">
      <Text className="text-[13px] font-negrita text-tinta ml-[4px]">{etiqueta}</Text>
      <View style={[estilos.caja, varias && estilos.cajaVarias, { borderColor: borde }, enfocado && estilos.cajaEnfocada]}>
        <View className="w-[40px] h-[40px] rounded-[20px] bg-crema items-center justify-center">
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
        {sufijo ? <Text className="text-[14px] font-extra text-gris ml-[6px]">{sufijo}</Text> : null}
        {secreto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((v) => !v)}
            hitSlop={10}
            className="p-[4px]"
          >
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={neutros.gris} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View className="flex-row items-center gap-[4px] ml-[12px]" accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={14} color={colores.peligro} />
          <Text className="text-peligro text-[12.5px] font-negrita flex-1">{error}</Text>
        </View>
      ) : ayuda ? (
        <Text className="text-gris text-[12.5px] ml-[12px]">{ayuda}</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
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
  cajaVarias: { height: undefined, minHeight: 110, alignItems: 'flex-start', borderRadius: radios.boton, paddingVertical: 8 },
  entrada: { flex: 1, fontSize: 15, color: neutros.tinta, marginLeft: 10, paddingVertical: 0, minWidth: 0 },
  entradaVarias: { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 },
});
