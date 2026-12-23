import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { SelectorFecha } from '../src/components/SelectorFecha';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Cargando, EncabezadoApp, FilaDato, Hoja, Insignia, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { leerAjuste } from '../src/db/ajustes';
import { calcularPlanilla, cerrarPlanilla, factorExtra, planillaCerrada, MENSAJE_CERRADA, type FilaPlanilla, type PlanillaCerrada } from '../src/db/consultas';
import { compartirPdf, compartirTexto } from '../src/lib/archivos';
import { csvPlanilla, htmlPlanilla, totalNeto } from '../src/lib/exportar';
import { fechaCorta, rangoSemana, sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { formatearDias } from '../src/lib/pago';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

/** Planilla semanal (HU-05): total = jornales + extras − adelantos − arrastre; cerrar, PDF y CSV. */
export default function Planilla() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { confirmar, avisar } = useDialogos();
  const [referencia, setReferencia] = useState(hoyISO());
  const [filas, setFilas] = useState<FilaPlanilla[] | null>(null);
  const [cierre, setCierre] = useState<PlanillaCerrada | null>(null);
  const [factor, setFactor] = useState(1.5);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [trabajando, setTrabajando] = useState<'pdf' | 'csv' | 'cerrar' | null>(null);

  const { desde, hasta } = rangoSemana(new Date(`${referencia}T12:00:00`));
  const esActual = desde === rangoSemana().desde;

  const cargar = useCallback(async () => {
    setFilas(null);
    const [guardada, f] = await Promise.all([planillaCerrada(db, desde), factorExtra(db)]);
    setFactor(f);
    if (guardada) {
      setCierre(guardada.planilla);
      setFilas(guardada.filas);
    } else {
      setCierre(null);
      setFilas(await calcularPlanilla(db, desde, hasta));
    }
  }, [db, desde, hasta]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const total = totalNeto(filas ?? []);
  const totalJornales = (filas ?? []).reduce((s, f) => s + f.basico, 0);
  const totalExtras = (filas ?? []).reduce((s, f) => s + f.extras, 0);
  const totalDescuentos = (filas ?? []).reduce((s, f) => s + f.adelantos + f.arrastre, 0);

  async function cerrar() {
    if (!filas?.length) return;
    const sinTerminar = hasta > hoyISO();
    const ok = await confirmar({
      titulo: 'Cerrar la semana',
      mensaje: `Total a pagar: ${formatearMonto(total)} a ${filas.length} trabajadores.${sinTerminar ? ' La semana todavía no terminó: lo que se marque después irá a la semana siguiente.' : ''} Una semana cerrada no se edita; los errores se corrigen con un ajuste en la semana siguiente.`,
      icono: 'lock-closed-outline',
      textoAceptar: 'Cerrar semana',
    });
    if (!ok) return;
    setTrabajando('cerrar');
    try {
      await cerrarPlanilla(db, desde, hasta, filas, { por: usuario?.usuario });
      await cargar();
      void avisar({ titulo: 'Semana cerrada', mensaje: 'Guardado correctamente. Ya puedes compartir el PDF para el pago del sábado.', tipo: 'exito' });
    } catch (e) {
      void avisar({ titulo: 'No se pudo cerrar', mensaje: e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setTrabajando(null);
    }
  }

  async function exportar(tipo: 'pdf' | 'csv') {
    if (!filas?.length) return;
    setTrabajando(tipo);
    try {
      if (tipo === 'pdf') {
        const empresa = await leerAjuste(db, 'empresa_nombre');
        await compartirPdf(htmlPlanilla(desde, hasta, filas, !!cierre, { empresa, cerradaEn: cierre?.cerrada_en, cerradaPor: cierre?.cerrada_por, factor: cierre?.factor ?? factor }), 'Planilla semanal');
      } else {
        await compartirTexto(`planilla-${desde}.csv`, csvPlanilla(filas), 'text/csv');
      }
    } catch (e) {
      void avisar({ titulo: 'No se pudo exportar', mensaje: e instanceof Error ? e.message : 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setTrabajando(null);
    }
  }

  const encabezado = (
    <EncabezadoApp titulo="Planilla semanal" subtitulo={`Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`} />
  );

  return (
    <Pantalla
      encabezado={encabezado}
      barra="planilla"
    >
      <Aparece>
        <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
          <SelectorFecha
            titulo={esActual ? 'Esta semana' : `${fechaCorta(desde).slice(0, 5)} al ${fechaCorta(hasta).slice(0, 5)}`}
            detalle={cierre ? 'Cerrada' : 'Abierta'}
            onAnterior={() => setReferencia((r) => sumarDias(r, -7))}
            onSiguiente={() => setReferencia((r) => sumarDias(r, 7))}
            sinSiguiente={esActual}
          />
          <View style={estilos.totalFila}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.etiqueta}>Total a pagar</Text>
              <Text style={estilos.grande} adjustsFontSizeToFit numberOfLines={1}>
                {formatearMonto(total)}
              </Text>
            </View>
            {cierre ? <Insignia texto="Cerrada" tono="oscuro" icono="lock-closed" /> : <Insignia texto="Abierta" tono="marca" icono="lock-open" />}
          </View>
          <View style={estilos.desglose}>
            <Mini etiqueta="Jornales" valor={formatearMonto(totalJornales)} />
            <Mini etiqueta="Extras" valor={`+${formatearMonto(totalExtras)}`} />
            <Mini etiqueta="Adelantos" valor={`−${formatearMonto(totalDescuentos)}`} />
          </View>
          {cierre ? (
            <Text style={estilos.nota}>
              Cerrada el {fechaCorta((cierre.cerrada_en ?? desde).slice(0, 10))}
              {cierre.cerrada_por ? ` por ${cierre.cerrada_por}` : ''} · horas extra × {String(cierre.factor ?? factor).replace('.', ',')}. Una semana cerrada no se edita.
            </Text>
          ) : (
            <Text style={estilos.nota}>Horas extra × {String(factor).replace('.', ',')} (se cambia en Ajustes; no altera semanas cerradas).</Text>
          )}
          {filas && filas.length > 0 ? (
            <View style={estilos.botones}>
              <BotonDegradado texto="PDF" icono="document-text-outline" variante="contorno" onPress={() => void exportar('pdf')} cargando={trabajando === 'pdf'} style={{ flex: 1 }} />
              <BotonDegradado texto="CSV" icono="grid-outline" variante="contorno" onPress={() => void exportar('csv')} cargando={trabajando === 'csv'} style={{ flex: 1 }} />
            </View>
          ) : null}
        </Hoja>
      </Aparece>

      {!filas ? (
        <Cargando />
      ) : filas.length === 0 ? (
        <Aviso
          titulo="Sin movimientos en esta semana"
          mensaje="Marca la asistencia de la cuadrilla y la planilla se arma sola."
          imagen={imagenes.vacios.planilla}
          accion="Marcar asistencia"
          onAccion={() => router.navigate('/asistencia')}
        />
      ) : (
        <Aparece indice={1} style={{ gap: espacios.m }}>
          <TituloSeccion titulo="Detalle por trabajador" subtitulo="Toca una fila para ver el cálculo" />
          <Hoja relleno={espacios.m}>
            {filas.map((f, i) => {
              const expandida = abierta === f.trabajador_id;
              return (
                <View key={f.trabajador_id}>
                  {i > 0 ? <Separador /> : null}
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandida }} accessibilityLabel={`${f.nombre}, a pagar ${formatearMonto(f.neto)}`} onPress={() => setAbierta(expandida ? null : f.trabajador_id)} style={estilos.fila}>
                    <View style={estilos.inicial}>
                      <Text style={estilos.inicialTexto}>{f.nombre.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={estilos.nombre} numberOfLines={1}>
                        {f.nombre}
                      </Text>
                      <Text style={estilos.detalle}>
                        {formatearDias(f.dias)} días{f.horasExtra ? ` · ${f.horasExtra} h extra` : ''}
                        {f.adelantos ? ` · −${formatearMonto(f.adelantos)}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={estilos.neto}>{formatearMonto(f.neto)}</Text>
                      {f.saldo > 0 ? <Text style={estilos.saldo}>debe {formatearMonto(f.saldo)}</Text> : null}
                    </View>
                    <Ionicons name={expandida ? 'chevron-up' : 'chevron-down'} size={18} color={neutros.gris} />
                  </Pressable>
                  {expandida ? (
                    <View style={estilos.calculo}>
                      <FilaDato etiqueta={`Jornales (${formatearDias(f.dias)} días)`} valor={formatearMonto(f.basico)} />
                      <FilaDato etiqueta={`Horas extra (${f.horasExtra} h)`} valor={`+${formatearMonto(f.extras)}`} />
                      <FilaDato etiqueta="Adelantos y descuentos" valor={`−${formatearMonto(f.adelantos)}`} />
                      <FilaDato etiqueta="Saldo de la semana anterior" valor={`−${formatearMonto(f.arrastre)}`} />
                      <FilaDato etiqueta="A pagar" valor={formatearMonto(f.neto)} destacado separador={false} color={colores.secundario} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Hoja>
          {!cierre ? <BotonDegradado texto="Cerrar semana" icono="lock-closed" onPress={cerrar} cargando={trabajando === 'cerrar'} /> : null}
        </Aparece>
      )}
    </Pantalla>
  );
}

function Mini({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.mini}>
      <Text style={estilos.miniEtiqueta}>{etiqueta}</Text>
      <Text style={estilos.miniValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  totalFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  etiqueta: { color: neutros.gris, fontSize: 13.5, fontFamily: fuentes.negrita },
  grande: { fontSize: 38, fontFamily: fuentes.extra, color: neutros.tinta },
  desglose: { flexDirection: 'row', gap: espacios.s },
  mini: { flex: 1, backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, padding: 10 },
  miniEtiqueta: { fontSize: 11.5, color: neutros.gris },
  miniValor: { fontSize: 14, fontFamily: fuentes.extra, color: neutros.tinta },
  nota: { color: neutros.gris, fontSize: 12.5 },
  botones: { flexDirection: 'row', gap: espacios.s },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.m },
  inicial: { width: 42, height: 42, borderRadius: 14, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  inicialTexto: { fontFamily: fuentes.extra, color: colores.secundario, fontSize: 17 },
  nombre: { fontFamily: fuentes.extra, color: neutros.tinta, fontSize: 15 },
  detalle: { color: neutros.gris, fontSize: 12.5 },
  neto: { fontFamily: fuentes.extra, color: neutros.tinta, fontSize: 15.5 },
  saldo: { fontSize: 11.5, color: colores.peligro, fontFamily: fuentes.negrita },
  calculo: { backgroundColor: '#FFFBEB', borderRadius: radios.boton, paddingHorizontal: espacios.m, marginBottom: espacios.s },
});
