import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import {
  Aparece,
  BarraProgreso,
  Cargando,
  Chips,
  COLORES_PORCION,
  Contador,
  Dona,
  EncabezadoApp,
  Esqueleto,
  GraficoBarras,
  Hoja,
  IconoMarca,
  Grilla, Pantalla,
} from '../src/components/ui';
import { asistenciaPorDia, costoPorObra, horasExtraPorSemana, masJornales, type DiaAsistencia } from '../src/db/extras';
import { fechaCorta, fechaDeISO, rangoSemana, sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { porcentaje } from '../src/lib/listas';
import { formatearDias } from '../src/lib/pago';
import { colores } from '../src/theme';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Periodo = 'semana' | '14' | '30';
const INICIALES = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

type Datos = {
  dias: DiaAsistencia[];
  obras: { obra: string; monto: number; dias: number; horasExtra: number }[];
  extra: { desde: string; horas: number }[];
  top: { id: number; nombre: string; dias: number }[];
};

function rango(periodo: Periodo): { desde: string; hasta: string; dias: number } {
  if (periodo === 'semana') return { ...rangoSemana(), dias: 7 };
  const n = Number(periodo);
  const hasta = hoyISO();
  return { desde: sumarDias(hasta, -(n - 1)), hasta, dias: n };
}

export default function Estadisticas() {
  const db = useSQLiteContext();
  const { puede } = useSesion();
  const verCostos = puede('ver_planilla');
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [datos, setDatos] = useState<Datos | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const r = rango(periodo);

  const cargar = useCallback(async () => {
    const { desde, hasta, dias } = rango(periodo);
    const [d, obras, extra, top] = await Promise.all([asistenciaPorDia(db, desde, dias), costoPorObra(db, desde, hasta), horasExtraPorSemana(db, 6), masJornales(db, desde, hasta)]);
    setDatos({ dias: d, obras, extra, top });
  }, [db, periodo]);

  useFocusEffect(
    useCallback(() => {
      setDatos(null);
      void cargar();
    }, [cargar]),
  );

  const presentes = datos?.dias.reduce((s, d) => s + d.presentes, 0) ?? 0;
  const medios = datos?.dias.reduce((s, d) => s + d.medio, 0) ?? 0;
  const faltas = datos?.dias.reduce((s, d) => s + d.faltas, 0) ?? 0;
  const marcas = presentes + medios + faltas;
  const costo = datos?.obras.reduce((s, o) => s + o.monto, 0) ?? 0;
  const horasExtra = datos?.obras.reduce((s, o) => s + o.horasExtra, 0) ?? 0;
  const hoy = hoyISO();

  const encabezado = (
    <EncabezadoApp titulo="Estadísticas" subtitulo={`Del ${fechaCorta(r.desde).slice(0, 5)} al ${fechaCorta(r.hasta).slice(0, 5)}`} onAtras={() => router.back()} />
  );

  return (
    <Pantalla
      encabezado={encabezado}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={async () => {
            setRefrescando(true);
            await cargar();
            setRefrescando(false);
          }}
          tintColor={colores.secundario}
        />
      }
    >
      <Aparece>
        <Chips<Periodo>
          opciones={[
            { valor: 'semana', texto: 'Esta semana', icono: 'calendar' },
            { valor: '14', texto: '14 días' },
            { valor: '30', texto: '30 días' },
          ]}
          valor={periodo}
          onCambiar={setPeriodo}
          etiqueta="Período"
        />
      </Aparece>

      {!datos ? (
        <>
          <Cargando>
            <View style={{ flexDirection: 'row', gap: espacios.m }}>
              <Esqueleto ancho="48%" alto={60} radio={16} />
              <Esqueleto ancho="48%" alto={60} radio={16} />
            </View>
            <Esqueleto alto={140} radio={16} />
          </Cargando>
          <Cargando filas={3} />
        </>
      ) : (
        <Grilla>
          <Seccion indice={1} icono="analytics" titulo="Resumen" subtitulo="Un vistazo al período">
            <Hoja relleno={espacios.l} curva>
              <View style={estilos.fila2}>
                <Dato icono="checkmark-done" valor={presentes + medios / 2} formato={formatearDias} etiqueta="jornales" />
                <Dato icono="pie-chart" valor={porcentaje(presentes + medios / 2, marcas)} formato={(n) => `${n} %`} etiqueta="asistencia" oscuro />
              </View>
              <View style={estilos.linea} />
              <View style={estilos.fila2}>
                <Dato icono="time" valor={horasExtra} formato={(n) => `${n} h`} etiqueta="horas extra" oscuro />
                {verCostos ? <Dato icono="cash" valor={Math.round(costo)} formato={(n) => formatearMonto(n).replace(/,00$/, '')} etiqueta="mano de obra" /> : <Dato icono="close-circle" valor={faltas} etiqueta="faltas" />}
              </View>
            </Hoja>
          </Seccion>

          <Seccion indice={2} icono="bar-chart" titulo="Asistencia por día" subtitulo="Presentes y medios días">
            <Hoja relleno={espacios.l}>
              <GraficoBarras
                datos={datos.dias.map((d) => ({
                  etiqueta: r.dias <= 7 ? INICIALES[fechaDeISO(d.fecha).getDay()] : d.fecha.slice(8),
                  valor: d.presentes + d.medio / 2,
                  resaltada: d.fecha === hoy,
                }))}
                formato={(n) => (r.dias > 14 ? '' : String(n).replace('.', ','))}
              />
            </Hoja>
          </Seccion>

          {verCostos ? (
            <Seccion indice={3} icono="business" titulo="Costo por obra" subtitulo="Jornales y horas extra">
              <Hoja relleno={espacios.l}>
                {datos.obras.length === 0 ? (
                  <Text style={estilos.vacio}>Sin marcas en el período.</Text>
                ) : (
                  <Dona
                    centro={formatearMonto(Math.round(costo)).replace(/,00$/, '')}
                    subcentro="total"
                    datos={datos.obras.map((o, i) => ({ etiqueta: o.obra, valor: o.monto, color: COLORES_PORCION[i % COLORES_PORCION.length], texto: `${formatearMonto(o.monto)} · ${porcentaje(o.monto, costo)} %` }))}
                  />
                )}
              </Hoja>
            </Seccion>
          ) : null}

          <Seccion indice={4} icono="time" titulo="Horas extra" subtitulo="Últimas 6 semanas">
            <Hoja relleno={espacios.l}>
              <GraficoBarras
                alto={100}
                datos={datos.extra.map((s, i) => ({ etiqueta: fechaCorta(s.desde).slice(0, 5), valor: s.horas, resaltada: i === datos.extra.length - 1, texto: `${s.horas} h` }))}
              />
            </Hoja>
          </Seccion>

          <Seccion indice={5} icono="trophy" titulo="Más jornales" subtitulo="Quién trabajó más días">
            <Hoja relleno={espacios.l} style={{ gap: espacios.l }}>
              {datos.top.length === 0 ? (
                <Text style={estilos.vacio}>Sin marcas en el período.</Text>
              ) : (
                datos.top.map((t) => <BarraProgreso key={t.id} etiqueta={t.nombre} texto={`${formatearDias(t.dias)} jornales`} fraccion={t.dias / Math.max(1, datos.top[0].dias)} />)
              )}
            </Hoja>
          </Seccion>
        </Grilla>
      )}
    </Pantalla>
  );
}

function Seccion({ indice, icono, titulo, subtitulo, children }: { indice: number; icono: keyof typeof Ionicons.glyphMap; titulo: string; subtitulo: string; children: React.ReactNode }) {
  return (
    <Aparece indice={indice} style={{ gap: espacios.m }}>
      <View style={estilos.seccion}>
        <IconoMarca icono={icono} tamano={46} />
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={estilos.seccionTitulo}>
            {titulo}
          </Text>
          <Text style={estilos.seccionSub}>{subtitulo}</Text>
        </View>
      </View>
      {children}
    </Aparece>
  );
}

function Dato({ icono, valor, etiqueta, oscuro, formato }: { icono: keyof typeof Ionicons.glyphMap; valor: number; etiqueta: string; oscuro?: boolean; formato?: (n: number) => string }) {
  return (
    <View style={estilos.dato}>
      <IconoMarca icono={icono} tamano={44} variante={oscuro ? 'oscuro' : 'marca'} />
      <View style={{ flexShrink: 1 }}>
        <Contador valor={valor} formato={formato} decimales={formato === formatearMonto ? 2 : 1} style={estilos.datoValor} numberOfLines={1} adjustsFontSizeToFit />
        <Text style={estilos.datoEtiqueta}>{etiqueta}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  seccionTitulo: { fontSize: 20, fontFamily: fuentes.extra, color: neutros.tinta },
  seccionSub: { fontSize: 13.5, color: neutros.gris },
  fila2: { flexDirection: 'row', gap: espacios.m },
  linea: { height: 1, backgroundColor: neutros.linea, marginVertical: espacios.m },
  dato: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  datoValor: { fontSize: 20, fontFamily: fuentes.extra, color: neutros.tinta },
  datoEtiqueta: { fontSize: 13, color: neutros.gris },
  vacio: { fontSize: 14, color: neutros.gris, textAlign: 'center' },
});
