import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

import { leerFirma, trazoAPath, trazosATexto, type Trazo } from '../lib/firma';
import { colores } from '../theme';
import { Text } from './Texto';

type Props = {
  /** Recibe la firma como texto (o null si se borró). */
  onCambio: (firma: string | null) => void;
  error?: string | null;
  etiqueta?: string;
};

const ALTO = 170;

/** Recuadro para firmar con el dedo o el ratón (react-native-svg + PanResponder). */
export function PanelFirma({ onCambio, error, etiqueta = 'Firma del trabajador' }: Props) {
  const [trazos, setTrazos] = useState<Trazo[]>([]);
  const [ancho, setAncho] = useState(0);
  const actual = useRef<Trazo>([]);
  const lista = useRef<Trazo[]>([]);
  const medida = useRef({ ancho: 0 });

  // Última versión de onCambio, para que el PanResponder (creado una sola vez) no use una vieja.
  const avisarCambio = useRef(onCambio);
  useEffect(() => {
    avisarCambio.current = onCambio;
  }, [onCambio]);

  const publicar = (nuevos: Trazo[]) => {
    lista.current = nuevos;
    setTrazos(nuevos);
    avisarCambio.current(nuevos.length ? trazosATexto(nuevos, medida.current.ancho || 300, ALTO) : null);
  };

  // Patrón estándar de React Native: el PanResponder se crea una vez y sus callbacks (no el render)
  // leen las refs. La regla del compilador no distingue ese caso.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        actual.current = [{ x, y }];
        setTrazos([...lista.current, actual.current]);
      },
      onPanResponderMove: (e) => {
        const { locationX: x, locationY: y } = e.nativeEvent;
        const ultimo = actual.current[actual.current.length - 1];
        if (ultimo && Math.abs(ultimo.x - x) + Math.abs(ultimo.y - y) < 1.5) return;
        actual.current = [...actual.current, { x: Math.max(0, x), y: Math.min(ALTO, Math.max(0, y)) }];
        setTrazos([...lista.current, actual.current]);
      },
      onPanResponderRelease: () => {
        publicar([...lista.current, actual.current]);
        actual.current = [];
      },
    }),
  );

  return (
    <View className="gap-[6px]">
      <View className="flex-row justify-between items-center ml-[4px]">
        <Text className="text-[13px] font-negrita text-tinta dark:text-noche-tinta">{etiqueta}</Text>
        {trazos.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Borrar firma" onPress={() => publicar([])} hitSlop={8} className="flex-row items-center gap-[4px] min-h-[32px]">
            <Ionicons name="refresh" size={16} color={colores.secundario} />
            <Text className="text-secundario dark:text-noche-marca font-extra text-[13.5px]">Borrar</Text>
          </Pressable>
        ) : null}
      </View>
      <View
        accessible
        accessibilityLabel="Recuadro de firma"
        accessibilityHint="Pídele al trabajador que firme con el dedo"
        className="rounded-boton border-[1.5px] border-dashed bg-[#FFFBEB] overflow-hidden" style={[estilos.panel, { borderColor: error ? colores.peligro : colores.claro }]}
        onLayout={(e) => {
          medida.current.ancho = e.nativeEvent.layout.width;
          setAncho(e.nativeEvent.layout.width);
        }}
        {...responder.panHandlers}
      >
        {ancho > 0 ? (
          <Svg width={ancho} height={ALTO} pointerEvents="none">
            {trazos.map((t, i) => (
              <Path key={i} d={trazoAPath(t)} stroke={colores.oscuro} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ))}
          </Svg>
        ) : null}
        {trazos.length === 0 ? (
          <View className="absolute top-0 left-0 right-0 bottom-0 items-center justify-center gap-[4px]" pointerEvents="none">
            {/* El recuadro es «papel» claro también en tema oscuro: la firma se ve igual en la planilla. */}
            <Ionicons name="create-outline" size={22} color={PAPEL_TINTA} />
            <Text className="text-gris font-negrita">Firma aquí con el dedo</Text>
          </View>
        ) : null}
        <View className="absolute left-[20px] right-[20px] bottom-[34px] h-[1px] bg-claro" pointerEvents="none" />
      </View>
      {error ? <Text className="text-peligro dark:text-noche-peligro text-[12.5px] font-negrita ml-[12px]">{error}</Text> : null}
    </View>
  );
}

/** Muestra una firma guardada (lista de adelantos, ficha del trabajador). */
export function VerFirma({ firma, alto = 90 }: { firma: string | null; alto?: number }) {
  const datos = leerFirma(firma);
  const [ancho, setAncho] = useState(0);
  if (!datos) return <Text className="text-gris dark:text-noche-gris italic">Sin firma</Text>;
  return (
    <View className="bg-[#FFFBEB] rounded-campo" style={{ height: alto }} onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessible accessibilityLabel="Firma del trabajador">
      {ancho > 0 ? (
        <Svg width={ancho} height={alto} viewBox={`0 0 ${datos.ancho} ${datos.alto}`} preserveAspectRatio="xMidYMid meet">
          {datos.trazos.map((t, i) => (
            <Path key={i} d={trazoAPath(t)} stroke={colores.oscuro} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}

const PAPEL_TINTA = '#64748B';

const estilos = StyleSheet.create({
  panel: { height: ALTO },
});
