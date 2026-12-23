import { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

import { leerFirma, trazoAPath, trazosATexto, type Trazo } from '../lib/firma';
import { colores } from '../theme';
import { espacios, fuentes, neutros, radios } from '../ui/tokens';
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
    <View style={estilos.bloque}>
      <View style={estilos.cabeza}>
        <Text style={estilos.etiqueta}>{etiqueta}</Text>
        {trazos.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Borrar firma" onPress={() => publicar([])} hitSlop={8} style={estilos.borrar}>
            <Ionicons name="refresh" size={16} color={colores.secundario} />
            <Text style={estilos.borrarTexto}>Borrar</Text>
          </Pressable>
        ) : null}
      </View>
      <View
        accessible
        accessibilityLabel="Recuadro de firma"
        accessibilityHint="Pedile al trabajador que firme con el dedo"
        style={[estilos.panel, { borderColor: error ? colores.peligro : colores.claro }]}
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
          <View style={estilos.guia} pointerEvents="none">
            <Ionicons name="create-outline" size={22} color={neutros.gris} />
            <Text style={estilos.guiaTexto}>Firmá aquí con el dedo</Text>
          </View>
        ) : null}
        <View style={estilos.linea} pointerEvents="none" />
      </View>
      {error ? <Text style={estilos.error}>{error}</Text> : null}
    </View>
  );
}

/** Muestra una firma guardada (lista de adelantos, ficha del trabajador). */
export function VerFirma({ firma, alto = 90 }: { firma: string | null; alto?: number }) {
  const datos = leerFirma(firma);
  const [ancho, setAncho] = useState(0);
  if (!datos) return <Text style={estilos.sinFirma}>Sin firma</Text>;
  return (
    <View style={[estilos.ver, { height: alto }]} onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessible accessibilityLabel="Firma del trabajador">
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

const estilos = StyleSheet.create({
  bloque: { gap: 6 },
  cabeza: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginLeft: 4 },
  etiqueta: { fontSize: 13, fontFamily: fuentes.negrita, color: neutros.tinta },
  borrar: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  borrarTexto: { color: colores.secundario, fontFamily: fuentes.extra, fontSize: 13.5 },
  panel: { height: ALTO, borderRadius: radios.boton, borderWidth: 1.5, borderStyle: 'dashed', backgroundColor: '#FFFBEB', overflow: 'hidden' },
  guia: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4 },
  guiaTexto: { color: neutros.gris, fontFamily: fuentes.negrita },
  linea: { position: 'absolute', left: espacios.xl, right: espacios.xl, bottom: 34, height: 1, backgroundColor: colores.claro },
  error: { color: colores.peligro, fontSize: 12.5, fontFamily: fuentes.negrita, marginLeft: 12 },
  ver: { backgroundColor: '#FFFBEB', borderRadius: radios.campo },
  sinFirma: { color: neutros.gris, fontStyle: 'italic' },
});
