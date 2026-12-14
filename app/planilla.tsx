import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { router, Stack, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { NavegadorFecha } from '../src/components/NavegadorFecha';
import { Vacio } from '../src/components/Vacio';
import {
  calcularPlanilla,
  cerrarPlanilla,
  MENSAJE_CERRADA,
  planillaCerrada,
  type FilaPlanilla,
} from '../src/db/consultas';
import { csvPlanilla, htmlPlanilla, totalNeto } from '../src/lib/exportar';
import { fechaCorta, rangoSemana, sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { formatearDias } from '../src/lib/pago';
import { colores, radios, sombra } from '../src/theme';

export default function Planilla() {
  const db = useSQLiteContext();
  const [referencia, setReferencia] = useState(hoyISO());
  const [filas, setFilas] = useState<FilaPlanilla[]>([]);
  const [cerrada, setCerrada] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [trabajando, setTrabajando] = useState(false);

  const { desde, hasta } = rangoSemana(new Date(`${referencia}T12:00:00`));

  const cargar = useCallback(async () => {
    const guardada = await planillaCerrada(db, desde);
    if (guardada) {
      setFilas(guardada.filas);
      setCerrada(true);
    } else {
      setFilas(await calcularPlanilla(db, desde, hasta));
      setCerrada(false);
    }
    setCargado(true);
  }, [db, desde, hasta]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const total = totalNeto(filas);

  function confirmarCierre() {
    Alert.alert(
      'Cerrar planilla',
      `Total a pagar: ${formatearMonto(total)}. Una planilla cerrada no se puede editar; los errores se corrigen con un ajuste en la semana siguiente.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar',
          style: 'destructive',
          onPress: async () => {
            try {
              await cerrarPlanilla(db, desde, hasta, filas);
              await cargar();
            } catch (e) {
              Alert.alert(e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'No se pudo guardar. Intentá de nuevo');
            }
          },
        },
      ],
    );
  }

  async function compartir(uri: string, mimeType: string, titulo: string) {
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('No se puede compartir en este teléfono');
      return;
    }
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: titulo });
  }

  async function compartirPDF() {
    setTrabajando(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: htmlPlanilla(desde, hasta, filas, cerrada) });
      await compartir(uri, 'application/pdf', 'Planilla semanal');
    } catch (e) {
      console.error(e);
      Alert.alert('No se pudo generar el PDF. Intentá de nuevo');
    } finally {
      setTrabajando(false);
    }
  }

  async function exportarCSV() {
    setTrabajando(true);
    try {
      const archivo = new File(Paths.cache, `planilla-${desde}.csv`);
      if (archivo.exists) archivo.delete();
      archivo.create();
      archivo.write(`﻿${csvPlanilla(filas)}`);
      await compartir(archivo.uri, 'text/csv', 'Planilla semanal (CSV)');
    } catch (e) {
      console.error(e);
      Alert.alert('No se pudo generar el CSV. Intentá de nuevo');
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Planilla semanal' }} />
      <ScrollView contentContainerStyle={estilos.contenido}>
        <NavegadorFecha
          titulo={`${fechaCorta(desde)} al ${fechaCorta(hasta)}`}
          subtitulo={cerrada ? 'Planilla cerrada' : 'Borrador (sin cerrar)'}
          onAnterior={() => setReferencia((r) => sumarDias(r, -7))}
          onSiguiente={() => setReferencia((r) => sumarDias(r, 7))}
        />

        {cargado && filas.length === 0 ? (
          <Vacio
            imagen={require('../assets/images/vacio-planilla.png')}
            titulo="Sin movimientos esta semana"
            texto="Marcá la asistencia de tu cuadrilla y la planilla se arma sola."
            accion={{ titulo: 'Marcar asistencia', onPress: () => router.push('/asistencia') }}
          />
        ) : (
          <>
            <View style={[estilos.total, sombra]}>
              <Text style={estilos.totalEtiqueta}>Total a pagar</Text>
              <Text style={estilos.totalMonto}>{formatearMonto(total)}</Text>
              {cerrada ? (
                <View style={estilos.sello}>
                  <Ionicons name="lock-closed" size={14} color={colores.blanco} />
                  <Text style={estilos.selloTexto}>Cerrada</Text>
                </View>
              ) : null}
            </View>

            {filas.map((f) => (
              <View key={f.trabajador_id} style={[estilos.fila, sombra]}>
                <View style={estilos.cabeza}>
                  <Text style={estilos.nombre}>{f.nombre}</Text>
                  <Text style={estilos.neto}>{formatearMonto(f.neto)}</Text>
                </View>
                <View style={estilos.detalle}>
                  <Dato etiqueta="Días" valor={formatearDias(f.dias)} />
                  <Dato etiqueta="H. extra" valor={String(f.horasExtra).replace('.', ',')} />
                  <Dato etiqueta="Ganado" valor={formatearMonto(f.ganado)} />
                  <Dato etiqueta="Adelantos" valor={formatearMonto(f.adelantos)} negativo />
                </View>
                {f.arrastre > 0 ? <Text style={estilos.nota}>Arrastra {formatearMonto(f.arrastre)} de la semana anterior</Text> : null}
                {f.saldo > 0 ? <Text style={estilos.nota}>Queda a favor de la obra {formatearMonto(f.saldo)} para la semana siguiente</Text> : null}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {filas.length > 0 ? (
        <View style={estilos.pie}>
          <View style={estilos.exportar}>
            <Boton icono="document" titulo="Compartir PDF" onPress={compartirPDF} deshabilitado={trabajando} />
            <Boton icono="grid" titulo="Exportar CSV" onPress={exportarCSV} deshabilitado={trabajando} />
          </View>
          {!cerrada ? <BotonDegradado titulo="Cerrar planilla" icono="lock-closed" onPress={confirmarCierre} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function Dato({ etiqueta, valor, negativo }: { etiqueta: string; valor: string; negativo?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={estilos.datoEtiqueta}>{etiqueta}</Text>
      <Text style={[estilos.datoValor, negativo && { color: colores.peligro }]} numberOfLines={1} adjustsFontSizeToFit>
        {negativo ? '− ' : ''}
        {valor}
      </Text>
    </View>
  );
}

function Boton({ icono, titulo, onPress, deshabilitado }: { icono: keyof typeof Ionicons.glyphMap; titulo: string; onPress: () => void; deshabilitado?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      disabled={deshabilitado}
      onPress={onPress}
      style={[estilos.boton, deshabilitado && { opacity: 0.5 }]}
    >
      <Ionicons name={icono} size={20} color={colores.secundario} />
      <Text style={estilos.botonTexto}>{titulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 190 },
  total: { backgroundColor: colores.secundario, borderRadius: radios.tarjeta, padding: 18, gap: 2 },
  totalEtiqueta: { color: colores.claro, fontWeight: '600' },
  totalMonto: { color: colores.blanco, fontSize: 34, fontWeight: '800' },
  sello: { flexDirection: 'row', gap: 4, alignItems: 'center', alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 6 },
  selloTexto: { color: colores.blanco, fontWeight: '700', fontSize: 12 },
  fila: { backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 14, gap: 10 },
  cabeza: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  nombre: { flex: 1, fontSize: 16, fontWeight: '700', color: colores.texto },
  neto: { fontSize: 18, fontWeight: '800', color: colores.exito },
  detalle: { flexDirection: 'row', gap: 8 },
  datoEtiqueta: { fontSize: 11, color: colores.textoSuave },
  datoValor: { fontSize: 13, fontWeight: '700', color: colores.texto },
  nota: { fontSize: 12, color: colores.secundario, backgroundColor: colores.crema, borderRadius: 8, padding: 8 },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, gap: 10, backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde },
  exportar: { flexDirection: 'row', gap: 10 },
  boton: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 52, borderRadius: radios.boton, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { color: colores.secundario, fontWeight: '800' },
});
