import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { espacios, fuentes, neutros, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { BotonDegradado } from './BotonDegradado';
import { Hoja } from './Hoja';
import { IconoMarca } from './IconoMarca';

type Props = {
  visible: boolean;
  titulo: string;
  mensaje?: string;
  icono?: keyof typeof Ionicons.glyphMap;
  textoAceptar?: string;
  onAceptar: () => void;
  /** Si se indica, aparece un botón secundario «Cancelar». */
  textoCancelar?: string;
  onCancelar?: () => void;
  /** Acción destructiva: botón rojo e ícono de alerta. */
  peligro?: boolean;
};

/** Diálogo centrado con el estilo de la app, en lugar de Alert.alert (equivale a `DialogoApp`). */
export function DialogoApp({ visible, titulo, mensaje, icono = 'information-circle-outline', textoAceptar = 'Aceptar', onAceptar, textoCancelar, onCancelar, peligro }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancelar ?? onAceptar}>
      <View style={estilos.velo}>
        <Hoja style={estilos.hoja} relleno={espacios.xxl} curva>
          {peligro ? (
            <View style={estilos.iconoPeligro}>
              <Ionicons name={icono} size={28} color={colores.peligro} />
            </View>
          ) : (
            <IconoMarca icono={icono} tamano={56} />
          )}
          <Text accessibilityRole="header" style={estilos.titulo}>
            {titulo}
          </Text>
          {mensaje ? <Text style={estilos.mensaje}>{mensaje}</Text> : null}
          <View style={estilos.botones}>
            {textoCancelar && onCancelar ? (
              <Pressable accessibilityRole="button" onPress={onCancelar} style={estilos.cancelar}>
                <Text style={estilos.textoCancelar}>{textoCancelar}</Text>
              </Pressable>
            ) : null}
            <BotonDegradado texto={textoAceptar} onPress={onAceptar} variante={peligro ? 'peligro' : 'marca'} style={estilos.aceptar} />
          </View>
        </Hoja>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: espacios.xxl },
  hoja: { borderRadius: radios.tarjeta, maxWidth: 440, width: '100%', alignSelf: 'center' },
  iconoPeligro: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  titulo: { marginTop: espacios.l, fontSize: 21, fontFamily: fuentes.extra, color: neutros.tinta },
  mensaje: { marginTop: espacios.s, fontSize: 15, color: neutros.gris, lineHeight: 21 },
  botones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: espacios.m, marginTop: espacios.xl },
  aceptar: { minWidth: 140 },
  cancelar: { paddingHorizontal: espacios.m, paddingVertical: espacios.m },
  textoCancelar: { color: colores.secundario, fontFamily: fuentes.extra, fontSize: 15 },
});
