import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { OPCIONES_ESTADO, type MarcaBorrador } from './opciones';
import { Text } from '../Texto';
import { Insignia, Separador } from '../ui';
import type { MarcaGuardada, Trabajador } from '../../db/consultas';
import { HORAS_JORNADA } from '../../lib/pago';
import { colores } from '../../theme';
import { ESTADOS, nombreOficio } from '../../ui/estados';
import { imagenOficio } from '../../ui/imagenes';
import { useTema } from '../../ui/tema';

type Props = {
  trabajador: Trabajador;
  marca: MarcaGuardada | undefined;
  borrador: MarcaBorrador;
  separador: boolean;
  editable: boolean;
  onCorregir: () => void;
  onEstado: (estado: string) => void;
  onHoras: (delta: number) => void;
};

/** Un trabajador en la lista de asistencia: su marca guardada o los botones para marcarlo. */
export function FilaMarcado({ trabajador: t, marca, borrador: b, separador, editable, onCorregir, onEstado, onHoras }: Props) {
  const { c } = useTema();
  const extra = Math.max(0, b.horas - HORAS_JORNADA);
  return (
    <View>
      {separador ? <Separador /> : null}
      <View className="py-[12px] gap-[8px]">
        <View className="flex-row items-center gap-[12px]">
          <View className="w-[46px] h-[46px] rounded-icono bg-crema dark:bg-noche-crema items-center justify-center">
            <Image source={imagenOficio(t.oficio)} style={estilos.avatarImagen} accessibilityIgnoresInvertColors />
          </View>
          <View style={{ flex: 1 }}>
            <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
              {t.nombre}
            </Text>
            <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
              {nombreOficio(t.oficio)} · Bs {t.jornal_diario}/día
            </Text>
          </View>
          {marca ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${t.nombre}: ${ESTADOS[marca.estado]?.texto}. Ya marcado`} onPress={onCorregir} className="items-end gap-[3px]">
              <Insignia texto={ESTADOS[marca.estado]?.texto ?? marca.estado} tono={ESTADOS[marca.estado]?.tono ?? 'neutro'} icono="lock-closed" />
              <Text className="text-[11.5px] text-gris dark:text-noche-gris">
                {marca.hora ?? 'Manual'}
                {marca.horas > HORAS_JORNADA ? ` · +${marca.horas - HORAS_JORNADA} h` : ''}
                {marca.corregida ? ' · corregida' : ''}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {!marca && editable ? (
          <>
            <View className="flex-row gap-[6px]" accessibilityRole="radiogroup" accessibilityLabel={`Estado de ${t.nombre}`}>
              {OPCIONES_ESTADO.map((o) => {
                const activo = b.estado === o.valor;
                return (
                  <Pressable
                    key={o.valor}
                    accessibilityRole="radio"
                    accessibilityLabel={`${t.nombre}: ${o.texto}`}
                    accessibilityState={{ selected: activo }}
                    onPress={() => onEstado(o.valor)}
                    className="flex-1 min-h-[42px] rounded-pildora border-[1.5px] border-linea dark:border-noche-linea bg-fondo-claro dark:bg-noche-fondo items-center justify-center" style={activo && { backgroundColor: o.color, borderColor: o.color }}
                  >
                    <Text className="font-extra text-gris dark:text-noche-gris text-[13px]" style={activo && { color: colores.blanco }}>{o.texto}</Text>
                  </Pressable>
                );
              })}
            </View>
            {b.estado === 'presente' ? (
              <View className="flex-row items-center justify-between">
                <Text className="text-tinta dark:text-noche-tinta font-negrita">
                  {b.horas} h{extra > 0 ? <Text className="text-secundario dark:text-noche-marca font-extra">{`  +${extra} h extra`}</Text> : null}
                </Text>
                <View className="flex-row gap-[8px]">
                  <Pressable accessibilityRole="button" accessibilityLabel={`Menos horas para ${t.nombre}`} onPress={() => onHoras(-1)} hitSlop={4} className="w-[44px] h-[38px] rounded-pildora bg-crema dark:bg-noche-crema items-center justify-center">
                    <Ionicons name="remove" size={20} color={c.marca} />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Más horas para ${t.nombre}`} onPress={() => onHoras(1)} hitSlop={4} className="w-[44px] h-[38px] rounded-pildora bg-crema dark:bg-noche-crema items-center justify-center">
                    <Ionicons name="add" size={20} color={c.marca} />
                  </Pressable>
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  avatarImagen: { width: 40, height: 40 },
});
