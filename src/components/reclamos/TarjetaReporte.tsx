import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { ESTADOS_REPORTE, TEMAS_SUGERENCIA, type EstadoReporte, type Reporte } from '../../db/extras';
import { fechaCorta } from '../../lib/fechas';
import { useTema } from '../../ui/tema';
import { Text } from '../Texto';
import { Hoja, Insignia, Pulsa } from '../ui';

const PASOS: EstadoReporte[] = ['abierto', 'en_revision', 'resuelto'];
type Icono = keyof typeof Ionicons.glyphMap;
const ICONO: Record<EstadoReporte, Icono> = { abierto: 'ellipse', en_revision: 'time', resuelto: 'checkmark' };

/** ¿Es una sugerencia (idea o duda) y no un reclamo? */
export const esSugerencia = (tema: string) => (TEMAS_SUGERENCIA as readonly string[]).includes(tema) && tema !== 'La app';

/** Un reclamo o sugerencia con su estado, la línea de seguimiento y la respuesta si la hay. */
export function TarjetaReporte({ reporte: r, onPress }: { reporte: Reporte; onPress: () => void }) {
  const { c } = useTema();
  const estado = ESTADOS_REPORTE[r.estado];
  const sugerencia = esSugerencia(r.tema);
  return (
    <Pulsa onPress={onPress} accessibilityLabel={`${r.tema}, ${estado.texto}. ${r.detalle}`}>
      <Hoja className="gap-s">
        <View className="flex-row items-center gap-s">
          <View className="h-[36px] w-[36px] items-center justify-center rounded-icono bg-crema dark:bg-noche-crema">
            <Ionicons name={sugerencia ? 'bulb' : 'alert-circle'} size={18} color={c.marca} />
          </View>
          <View className="flex-1">
            <Text className="font-extra text-[15.5px] text-tinta dark:text-noche-tinta">{r.tema}</Text>
            <Text className="text-[12px] text-gris dark:text-noche-gris">{sugerencia ? 'Sugerencia' : 'Reclamo'}{r.creado_por ? ` · ${r.creado_por}` : ''}</Text>
          </View>
          <Insignia texto={estado.texto} tono={estado.tono} icono={ICONO[r.estado]} />
        </View>
        <Text className="text-[14px] leading-[20px] text-gris dark:text-noche-gris" numberOfLines={3}>
          {r.detalle}
        </Text>
        {r.respuesta ? (
          <View className="rounded-campo bg-suave dark:bg-noche-suave p-m">
            <Text className="text-[12px] font-extra text-gris dark:text-noche-gris">Respuesta</Text>
            <Text className="text-[14px] text-tinta dark:text-noche-tinta">{r.respuesta}</Text>
          </View>
        ) : null}
        <Seguimiento estado={r.estado} />
        <View className="flex-row items-center justify-between">
          <Text className="text-[12px] text-gris dark:text-noche-gris">
            Creado el {fechaCorta(r.creado_en.slice(0, 10))} · actualizado el {fechaCorta(r.actualizado_en.slice(0, 10))}
          </Text>
          <Ionicons name="ellipsis-horizontal" size={18} color={c.gris} />
        </View>
      </Hoja>
    </Pulsa>
  );
}

/** Línea de seguimiento: abierto, en revisión y resuelto. */
function Seguimiento({ estado }: { estado: EstadoReporte }) {
  const actual = PASOS.indexOf(estado);
  return (
    <View className="flex-row items-center py-xs" accessibilityElementsHidden>
      {PASOS.map((p, i) => (
        <View key={p} className={`flex-row items-center ${i < PASOS.length - 1 ? 'flex-1' : ''}`}>
          <View className={`h-[22px] w-[22px] items-center justify-center rounded-pildora ${i <= actual ? 'bg-secundario dark:bg-noche-marca' : 'bg-linea dark:bg-noche-linea'}`}>
            {i <= actual ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
          </View>
          <Text className={`ml-[6px] text-[12px] ${i <= actual ? 'font-extra text-secundario dark:text-noche-marca' : 'text-gris dark:text-noche-gris'}`}>{ESTADOS_REPORTE[p].texto}</Text>
          {i < PASOS.length - 1 ? <View className={`mx-s h-[2px] flex-1 rounded-pildora ${i < actual ? 'bg-secundario dark:bg-noche-marca' : 'bg-linea dark:bg-noche-linea'}`} /> : null}
        </View>
      ))}
    </View>
  );
}
