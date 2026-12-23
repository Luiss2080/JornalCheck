import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { colores } from '../../theme';
import { espacios, fuentes, neutros, radios } from '../../ui/tokens';
import { Text } from '../Texto';
import { Pulsa } from './Pulsa';

export type CuentaDemo = {
  /** Texto corto del chip, por ejemplo «Rodrigo». */
  etiqueta: string;
  /** Rol o detalle debajo, por ejemplo «Contratista». */
  detalle: string;
  icono: keyof typeof Ionicons.glyphMap;
  usuario: string;
  clave: string;
};

type Props = {
  cuentas: CuentaDemo[];
  /** Rellena el formulario; el usuario luego pulsa «Iniciar sesión». */
  onElegir: (cuenta: CuentaDemo) => void;
  /** Usuario de la cuenta elegida, para marcarla. */
  elegida?: string | null;
};

/**
 * Fila «Acceso rápido de prueba»: al tocar una cuenta se rellenan usuario y contraseña (no entra solo).
 * Solo se muestra en desarrollo (__DEV__): en la app publicada no aparece.
 */
export function CuentasDemo({ cuentas, onElegir, elegida }: Props) {
  if (!__DEV__) return null;
  return (
    <View style={estilos.caja}>
      <View style={estilos.cabeza}>
        <Ionicons name="flash" size={14} color={colores.secundario} />
        <Text style={estilos.titulo}>Acceso rápido de prueba</Text>
      </View>
      {/* Fila que pasa a la línea siguiente si no caben (un ScrollView horizontal cortaba chips en web). */}
      <View style={estilos.fila}>
        {cuentas.map((c) => {
          const activa = c.usuario === elegida;
          return (
            <Pulsa
              key={c.usuario}
              accessibilityLabel={`Rellenar con la cuenta de ${c.etiqueta}, ${c.detalle}`}
              accessibilityState={{ selected: activa }}
              onPress={() => onElegir(c)}
              style={[estilos.chip, activa && estilos.chipActivo]}
            >
              <View style={[estilos.icono, activa && estilos.iconoActivo]}>
                <Ionicons name={c.icono} size={16} color={activa ? colores.blanco : colores.secundario} />
              </View>
              <View>
                <Text style={[estilos.etiqueta, activa && estilos.textoActivo]}>{c.etiqueta}</Text>
                <Text style={[estilos.detalle, activa && estilos.detalleActivo]} numberOfLines={1}>
                  {c.detalle}
                </Text>
              </View>
            </Pulsa>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { gap: espacios.s },
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  titulo: { fontSize: 12.5, fontFamily: fuentes.extra, color: neutros.gris, letterSpacing: 0.3 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.s },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.s,
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 14,
    borderRadius: radios.pildora,
    borderWidth: 1.5,
    borderColor: neutros.linea,
    backgroundColor: neutros.blanco,
  },
  chipActivo: { borderColor: colores.primario, backgroundColor: colores.crema },
  icono: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.crema },
  iconoActivo: { backgroundColor: colores.secundario },
  etiqueta: { fontSize: 13.5, fontFamily: fuentes.extra, color: neutros.tinta },
  textoActivo: { color: colores.secundario },
  detalle: { fontSize: 11.5, color: neutros.gris, marginTop: 1 },
  detalleActivo: { color: colores.secundario },
});
