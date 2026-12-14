import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { BarraInferior } from '../src/components/BarraInferior';
import { BotonCabecera } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { calcularPlanilla, planillaCerrada } from '../src/db/consultas';
import { fechaCorta, rangoSemana, saludo, sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { formatearDias } from '../src/lib/pago';
import { NOMBRE, colores, degradadoMarca, radios } from '../src/theme';
import { Text } from '../src/components/Texto';

const HERO = require('../assets/images/home-hero.png');
const ICONO = require('../assets/images/icon.png');

type Ultima = { id: number; nombre: string; fecha: string; estado: string };
type Resumen = {
  obras: number;
  trabajadores: number;
  presentes: number;
  adelantos: number;
  dias: number;
  jornalProm: number;
  aPagar: number;
  porDia: number[];
  ultimas: Ultima[];
};

const VACIO: Resumen = { obras: 0, trabajadores: 0, presentes: 0, adelantos: 0, dias: 0, jornalProm: 0, aPagar: 0, porDia: [0, 0, 0, 0, 0, 0, 0], ultimas: [] };
const INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const ESTADOS: Record<string, { texto: string; color: string }> = {
  presente: { texto: 'Presente', color: colores.exito },
  medio_dia: { texto: 'Medio día', color: colores.primario },
  falta: { texto: 'Falta', color: colores.peligro },
};

const corto = (iso: string) => fechaCorta(iso).slice(0, 5);

export default function Inicio() {
  const { usuario, salir } = useSesion();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [datos, setDatos] = useState<Resumen>(VACIO);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(false);
    try {
      const { desde, hasta } = rangoSemana();
      const numero = async (sql: string, ...params: string[]) => (await db.getFirstAsync<{ n: number }>(sql, ...params))?.n ?? 0;
      const [obras, trabajadores, presentes, adelantos, dias, jornalProm, cerrada, filasDia, ultimas] = await Promise.all([
        numero('SELECT COUNT(*) AS n FROM obras'),
        numero('SELECT COUNT(*) AS n FROM trabajadores WHERE activo = 1'),
        numero("SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ? AND estado IN ('presente','medio_dia')", hoyISO()),
        numero('SELECT COALESCE(SUM(monto), 0) AS n FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
        numero("SELECT COALESCE(SUM(CASE estado WHEN 'presente' THEN 1 WHEN 'medio_dia' THEN 0.5 ELSE 0 END), 0) AS n FROM asistencias WHERE fecha BETWEEN ? AND ?", desde, hasta),
        numero('SELECT COALESCE(AVG(jornal_diario), 0) AS n FROM trabajadores WHERE activo = 1'),
        planillaCerrada(db, desde),
        db.getAllAsync<{ fecha: string; n: number }>(
          "SELECT fecha, COUNT(*) AS n FROM asistencias WHERE fecha BETWEEN ? AND ? AND estado IN ('presente','medio_dia') GROUP BY fecha",
          desde,
          hasta,
        ),
        db.getAllAsync<Ultima>(
          `SELECT a.id, t.nombre, a.fecha, a.estado FROM asistencias a
           JOIN trabajadores t ON t.id = a.trabajador_id
           ORDER BY a.fecha DESC, a.id DESC LIMIT 4`,
        ),
      ]);
      const aPagar = cerrada ? cerrada.planilla.total : (await calcularPlanilla(db, desde, hasta)).reduce((s, f) => s + f.neto, 0);
      const porDia = INICIALES.map((_, i) => filasDia.find((f) => f.fecha === sumarDias(desde, i))?.n ?? 0);
      setDatos({ obras, trabajadores, presentes, adelantos, dias, jornalProm, aPagar: Math.round(aPagar * 100) / 100, porDia, ultimas });
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setCargando(false);
    }
  }, [db]);

  // Recarga al volver desde otra pantalla (por ejemplo, tras marcar asistencia).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  if (!usuario) return null;

  const semana = rangoSemana();
  const inicial = usuario.trim().charAt(0).toUpperCase() || '?';
  const maximo = Math.max(1, ...datos.porDia);
  const hoyIndice = (new Date().getDay() + 6) % 7;

  function confirmarSalida() {
    Alert.alert('Cerrar sesión', '¿Querés salir de JornalCheck? Tus datos quedan guardados en el teléfono.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => void salir() },
    ]);
  }

  return (
    <View style={estilos.raiz}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + Math.max(insets.bottom, 10) }} showsVerticalScrollIndicator={false}>
        {/* Cabecera con la ilustración */}
        <View style={estilos.cabecera}>
          <Image source={HERO} style={estilos.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={[estilos.saludoFila, { top: insets.top + 10 }]}>
            <View style={estilos.avatar} accessibilityLabel={`Usuario ${usuario}`}>
              <Text style={estilos.avatarTexto}>{inicial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.saludo}>
                {saludo()} · @{usuario.toLowerCase().replace(/\s+/g, '')}
              </Text>
              <View style={estilos.nombreFila}>
                <Text style={estilos.usuario} numberOfLines={1}>
                  {usuario}
                </Text>
                <Ionicons name="checkmark-circle" size={18} color={colores.exito} />
              </View>
            </View>
            <BotonCabecera icono="refresh" etiqueta="Actualizar" onPress={() => void cargar()} />
            <BotonCabecera icono="log-out-outline" etiqueta="Cerrar sesión" onPress={confirmarSalida} />
          </View>
        </View>

        <View style={estilos.cuerpo}>
          {/* A pagar esta semana */}
          <Tarjeta estilo={estilos.resumen}>
            <View style={estilos.resumenTop}>
              <Image source={ICONO} style={estilos.logo} accessibilityIgnoresInvertColors />
              <View style={{ flex: 1 }}>
                <Text style={estilos.marca}>{NOMBRE}</Text>
                <Text style={estilos.marcaSub}>A pagar esta semana</Text>
              </View>
            </View>

            {cargando ? (
              <ActivityIndicator color={colores.primario} style={{ marginVertical: 22 }} />
            ) : error ? (
              <View style={estilos.errorCaja}>
                <Text style={estilos.errorTexto}>No se pudo cargar. Intentá de nuevo</Text>
                <Pressable accessibilityRole="button" onPress={() => void cargar()} style={estilos.reintentar}>
                  <Text style={estilos.reintentarTexto}>Reintentar</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={estilos.grandeFila}>
                  <Text style={estilos.grande} accessibilityLabel={`A pagar esta semana ${formatearMonto(datos.aPagar)}`} adjustsFontSizeToFit numberOfLines={1}>
                    {formatearMonto(datos.aPagar)}
                  </Text>
                  <Ionicons name="cash" size={34} color={colores.claro} />
                </View>
                <View style={estilos.chips}>
                  <Chip icono="people" etiqueta="Presentes hoy" valor={`${datos.presentes} de ${datos.trabajadores}`} />
                  <Chip icono="calendar" etiqueta="Semana" valor={`${corto(semana.desde)} al ${corto(semana.hasta)}`} />
                </View>
              </>
            )}
          </Tarjeta>

          {/* Accesos rápidos */}
          <View style={estilos.accesos}>
            <Acceso icono="business" titulo="Obras" sub={`${datos.obras} ${datos.obras === 1 ? 'activa' : 'activas'}`} onPress={() => router.push('/obras')} />
            <Acceso icono="people" titulo="Personal" sub={`${datos.trabajadores} trabajadores`} onPress={() => router.push('/trabajadores')} />
            <Acceso icono="cash" titulo="Adelantos" sub="y descuentos" onPress={() => router.push('/adelantos')} />
          </View>

          {/* Tu actividad */}
          <View style={estilos.seccion}>
            <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.seccionIcono}>
              <Ionicons name="pulse" size={22} color={colores.blanco} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={estilos.seccionTitulo}>Tu actividad</Text>
              <Text style={estilos.seccionSub}>Cómo va tu cuadrilla</Text>
            </View>
            <View style={estilos.pildora}>
              <Text style={estilos.pildoraTexto}>Jornal prom. {formatearMonto(datos.jornalProm)}</Text>
            </View>
          </View>

          <Tarjeta estilo={estilos.estadisticas}>
            <View style={estilos.fila2}>
              <Estadistica icono="calendar" valor={formatearDias(datos.dias)} etiqueta="días trabajados" />
              <Estadistica icono="today" valor={String(datos.presentes)} etiqueta="presentes hoy" oscuro />
            </View>
            <View style={estilos.separador} />
            <View style={estilos.fila2}>
              <Estadistica icono="people" valor={String(datos.trabajadores)} etiqueta="trabajadores" />
              <Estadistica icono="cash" valor={formatearMonto(datos.adelantos)} etiqueta="adelantado" oscuro />
            </View>
          </Tarjeta>

          {/* Actividad de la semana */}
          <View style={estilos.seccion}>
            <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.seccionIcono}>
              <Ionicons name="bar-chart" size={22} color={colores.blanco} />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={estilos.seccionTitulo}>Actividad de la semana</Text>
              <Text style={estilos.seccionSub}>Presentes por día</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push('/planilla')} hitSlop={10} style={estilos.verTodas}>
              <Text style={estilos.verTodasTexto}>Planilla ›</Text>
            </Pressable>
          </View>

          <Tarjeta estilo={estilos.grafico}>
            <View style={estilos.barras}>
              {datos.porDia.map((n, i) => (
                <View key={i} style={estilos.barraCol} accessibilityLabel={`${INICIALES[i]}: ${n} presentes`}>
                  <Text style={estilos.barraValor}>{n > 0 ? n : ''}</Text>
                  <View style={estilos.barraPista}>
                    <LinearGradient
                      colors={i === hoyIndice ? degradadoMarca : [colores.claro, colores.crema]}
                      style={[estilos.barra, { height: Math.max(6, (n / maximo) * 64) }]}
                    />
                  </View>
                  <Text style={[estilos.barraDia, i === hoyIndice && estilos.barraDiaHoy]}>{INICIALES[i]}</Text>
                </View>
              ))}
            </View>
          </Tarjeta>

          {/* Planilla de la semana */}
          <Pressable accessibilityRole="button" accessibilityLabel="Planilla de esta semana" onPress={() => router.push('/planilla')}>
            <Tarjeta estilo={estilos.fila}>
              <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.filaIcono}>
                <Ionicons name="document-text" size={26} color={colores.blanco} />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={estilos.filaTitulo}>Planilla de esta semana</Text>
                <Text style={estilos.filaSub}>
                  {fechaCorta(semana.desde)} al {fechaCorta(semana.hasta)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
            </Tarjeta>
          </Pressable>

          {/* Últimas asistencias */}
          <View style={estilos.seccion}>
            <Ionicons name="time-outline" size={24} color={colores.texto} />
            <Text style={[estilos.seccionTitulo, { flex: 1 }]}>Últimas asistencias</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/asistencia')} hitSlop={10} style={estilos.verTodas}>
              <Text style={estilos.verTodasTexto}>Ver todos ›</Text>
            </Pressable>
          </View>

          <Tarjeta curva={false}>
            {datos.ultimas.length === 0 ? (
              <View style={estilos.vacio}>
                <Ionicons name="clipboard-outline" size={36} color={colores.claro} />
                <Text style={estilos.vacioTexto}>Todavía no hay nada acá. Tocá «Asistencia» para empezar</Text>
              </View>
            ) : (
              datos.ultimas.map((fila, i) => {
                const estado = ESTADOS[fila.estado] ?? { texto: fila.estado, color: colores.textoSuave };
                return (
                  <View key={fila.id} style={[estilos.item, i > 0 && estilos.itemBorde]}>
                    <View style={[estilos.punto, { backgroundColor: estado.color }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={estilos.itemNombre}>{fila.nombre}</Text>
                      <Text style={estilos.itemFecha}>{fechaCorta(fila.fecha)}</Text>
                    </View>
                    <Text style={[estilos.itemEstado, { color: estado.color }]}>{estado.texto}</Text>
                  </View>
                );
              })
            )}
          </Tarjeta>
        </View>
      </ScrollView>

      <View style={[estilos.barraPos, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <BarraInferior activa="inicio" />
      </View>
    </View>
  );
}

function Chip({ icono, etiqueta, valor }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; valor: string }) {
  return (
    <View style={estilos.chip}>
      <Ionicons name={icono} size={20} color={colores.secundario} />
      <View style={{ flexShrink: 1 }}>
        <Text style={estilos.chipEtiqueta} numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text style={estilos.chipValor} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
      </View>
    </View>
  );
}

function Estadistica({ icono, valor, etiqueta, oscuro }: { icono: keyof typeof Ionicons.glyphMap; valor: string; etiqueta: string; oscuro?: boolean }) {
  return (
    <View style={estilos.estadistica}>
      <View style={[estilos.estadisticaIcono, { backgroundColor: oscuro ? colores.oscuro : colores.secundario }]}>
        <Ionicons name={icono} size={20} color={colores.blanco} />
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={estilos.estadisticaValor} numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
        <Text style={estilos.estadisticaEtiqueta} numberOfLines={1}>
          {etiqueta}
        </Text>
      </View>
    </View>
  );
}

function Acceso({ icono, titulo, sub, onPress }: { icono: keyof typeof Ionicons.glyphMap; titulo: string; sub: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titulo} ${sub}`}
      onPress={onPress}
      style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
    >
      <Tarjeta estilo={estilos.acceso}>
        <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.accesoIcono}>
          <Ionicons name={icono} size={26} color={colores.blanco} />
        </LinearGradient>
        <Text style={estilos.accesoTitulo}>{titulo}</Text>
        <Text style={estilos.accesoSub} numberOfLines={1}>
          {sub}
        </Text>
      </Tarjeta>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  cabecera: { width: '100%', aspectRatio: 1080 / 620 },
  hero: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  saludoFila: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderWidth: 2,
    borderColor: colores.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: colores.blanco, fontSize: 21, fontFamily: 'Nunito_800ExtraBold' },
  saludo: { color: colores.oscuro, fontSize: 13, fontFamily: 'Nunito_600SemiBold' },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  usuario: { color: colores.oscuro, fontSize: 24, fontFamily: 'Nunito_800ExtraBold', flexShrink: 1 },
  cuerpo: { marginTop: -26, paddingHorizontal: 16, gap: 12 },
  resumen: { padding: 16, gap: 10 },
  resumenTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 44, borderRadius: 12 },
  marca: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  marcaSub: { fontSize: 12, color: colores.textoSuave },
  grandeFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  grande: { flexShrink: 1, fontSize: 40, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colores.superficieSuave,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  chipEtiqueta: { fontSize: 10, color: colores.textoSuave },
  chipValor: { fontSize: 13, fontFamily: 'Nunito_700Bold', color: colores.texto },
  errorCaja: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  errorTexto: { color: colores.peligro },
  reintentar: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  reintentarTexto: { color: colores.secundario, fontFamily: 'Nunito_700Bold' },
  accesos: { flexDirection: 'row', gap: 10 },
  acceso: { paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
  accesoIcono: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  accesoTitulo: { fontSize: 15, fontFamily: 'Nunito_700Bold', color: colores.texto },
  accesoSub: { fontSize: 11, color: colores.textoSuave },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  seccionIcono: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  seccionTitulo: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  seccionSub: { fontSize: 12, color: colores.textoSuave },
  pildora: { backgroundColor: colores.crema, borderColor: colores.primario, borderWidth: 1, borderRadius: radios.pill, paddingHorizontal: 10, paddingVertical: 5 },
  pildoraTexto: { fontSize: 11, fontFamily: 'Nunito_700Bold', color: colores.secundario },
  estadisticas: { paddingHorizontal: 16, paddingVertical: 8 },
  fila2: { flexDirection: 'row', gap: 12, paddingVertical: 10 },
  separador: { height: 1, backgroundColor: colores.borde },
  estadistica: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  estadisticaIcono: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  estadisticaValor: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  estadisticaEtiqueta: { fontSize: 12, color: colores.textoSuave },
  grafico: { padding: 16 },
  barras: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 },
  barraCol: { flex: 1, alignItems: 'center', gap: 4 },
  barraValor: { fontSize: 11, fontFamily: 'Nunito_700Bold', color: colores.secundario, height: 14 },
  barraPista: { height: 64, justifyContent: 'flex-end', alignSelf: 'stretch', alignItems: 'center' },
  barra: { width: '70%', borderRadius: 8 },
  barraDia: { fontSize: 12, color: colores.textoSuave, fontFamily: 'Nunito_600SemiBold' },
  barraDiaHoy: { color: colores.secundario, fontFamily: 'Nunito_800ExtraBold' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 68 },
  filaIcono: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  filaTitulo: { fontSize: 15, fontFamily: 'Nunito_700Bold', color: colores.texto },
  filaSub: { fontSize: 12, color: colores.textoSuave },
  verTodas: { minHeight: 44, justifyContent: 'center' },
  verTodasTexto: { color: colores.secundario, fontFamily: 'Nunito_800ExtraBold', fontSize: 13 },
  vacio: { alignItems: 'center', gap: 6, padding: 20 },
  vacioTexto: { color: colores.textoSuave, textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 56 },
  itemBorde: { borderTopWidth: 1, borderTopColor: colores.borde },
  punto: { width: 10, height: 10, borderRadius: radios.pill },
  itemNombre: { fontSize: 15, fontFamily: 'Nunito_600SemiBold', color: colores.texto },
  itemFecha: { fontSize: 12, color: colores.textoSuave },
  itemEstado: { fontSize: 13, fontFamily: 'Nunito_700Bold' },
  barraPos: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 0 },
});
