import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { BarraInferior } from '../src/components/BarraInferior';
import { BotonDegradado } from '../src/components/BotonDegradado';
import { BotonCabecera } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { fechaCorta, rangoSemana, saludo } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { colores, degradadoMarca, radios, NOMBRE } from '../src/theme';

const HERO = require('../assets/images/home-hero.png');
const ICONO = require('../assets/images/icon.png');

type Ultima = { id: number; nombre: string; fecha: string; estado: string };
type Resumen = { obras: number; trabajadores: number; presentes: number; adelantos: number; ultimas: Ultima[] };

const VACIO: Resumen = { obras: 0, trabajadores: 0, presentes: 0, adelantos: 0, ultimas: [] };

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
      const contar = async (sql: string, ...params: string[]) =>
        (await db.getFirstAsync<{ n: number }>(sql, ...params))?.n ?? 0;
      const [obras, trabajadores, presentes, adelantos, ultimas] = await Promise.all([
        contar('SELECT COUNT(*) AS n FROM obras'),
        contar('SELECT COUNT(*) AS n FROM trabajadores WHERE activo = 1'),
        contar("SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ? AND estado IN ('presente','medio_dia')", hoyISO()),
        contar('SELECT COALESCE(SUM(monto), 0) AS n FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
        db.getAllAsync<Ultima>(
          `SELECT a.id, t.nombre, a.fecha, a.estado FROM asistencias a
           JOIN trabajadores t ON t.id = a.trabajador_id
           ORDER BY a.fecha DESC, a.id DESC LIMIT 4`,
        ),
      ]);
      setDatos({ obras, trabajadores, presentes, adelantos, ultimas });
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

  function confirmarSalida() {
    Alert.alert('Cerrar sesión', '¿Querés salir de JornalCheck? Tus datos quedan guardados en el teléfono.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => void salir() },
    ]);
  }

  return (
    <View style={estilos.raiz}>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 + Math.max(insets.bottom, 10) }} showsVerticalScrollIndicator={false}>
        {/* Cabecera con la ilustración */}
        <View style={estilos.cabecera}>
          <Image source={HERO} style={estilos.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={[estilos.saludoFila, { top: insets.top + 10 }]}>
            <View style={estilos.avatar} accessibilityLabel={`Usuario ${usuario}`}>
              <Text style={estilos.avatarTexto}>{inicial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.saludo}>{saludo()} · @{usuario.toLowerCase().replace(/\s+/g, '')}</Text>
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
          {/* Resumen del día */}
          <Tarjeta estilo={estilos.resumen}>
            <View style={estilos.resumenTop}>
              <Image source={ICONO} style={estilos.logo} accessibilityIgnoresInvertColors />
              <View style={{ flex: 1 }}>
                <Text style={estilos.marca}>{NOMBRE}</Text>
                <Text style={estilos.marcaSub}>Resumen de hoy · {fechaCorta(hoyISO())}</Text>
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
                  <Text style={estilos.grande} accessibilityLabel={`${datos.presentes} presentes hoy`}>
                    {datos.presentes}
                    <Text style={estilos.grandeUnidad}>  presentes hoy</Text>
                  </Text>
                  <Ionicons name="people-circle" size={40} color={colores.claro} />
                </View>
                <View style={estilos.chips}>
                  <Chip icono="wallet" etiqueta="Adelantos de la semana" valor={formatearMonto(datos.adelantos)} />
                  <Chip icono="calendar" etiqueta="Semana" valor={`${corto(semana.desde)} al ${corto(semana.hasta)}`} />
                </View>
              </>
            )}
          </Tarjeta>

          {/* Accesos rápidos */}
          <View style={estilos.accesos}>
            <Acceso icono="people" titulo="Personal" sub={`${datos.trabajadores} trabajadores`} onPress={() => router.push('/trabajadores')} />
            <Acceso icono="checkbox" titulo="Asistencia" sub="de hoy" onPress={() => router.push('/asistencia')} />
            <Acceso icono="cash" titulo="Adelantos" sub="y descuentos" onPress={() => router.push('/adelantos')} />
          </View>

          {/* Planilla de la semana */}
          <Pressable accessibilityRole="button" accessibilityLabel="Planilla de esta semana" onPress={() => router.push('/planilla')}>
            <Tarjeta estilo={estilos.fila}>
              <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.filaIcono}>
                <Ionicons name="document-text" size={26} color={colores.blanco} />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={estilos.filaTitulo}>Planilla de esta semana</Text>
                <Text style={estilos.filaSub}>
                  {datos.obras} {datos.obras === 1 ? 'obra' : 'obras'} · {fechaCorta(semana.desde)} al {fechaCorta(semana.hasta)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
            </Tarjeta>
          </Pressable>

          <BotonDegradado titulo="Marcar asistencia de hoy" icono="checkmark-done" onPress={() => router.push('/asistencia')} />

          {/* Últimas asistencias */}
          <View style={estilos.seccionTitulo}>
            <Ionicons name="time-outline" size={22} color={colores.texto} />
            <Text style={estilos.seccionTexto}>Últimas asistencias</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/asistencia')} hitSlop={10} style={estilos.verTodas}>
              <Text style={estilos.verTodasTexto}>Ver todos ›</Text>
            </Pressable>
          </View>

          <Tarjeta curva={false}>
            {datos.ultimas.length === 0 ? (
              <View style={estilos.vacio}>
                <Ionicons name="clipboard-outline" size={36} color={colores.claro} />
                <Text style={estilos.vacioTexto}>Todavía no hay nada acá. Marcá la asistencia para empezar</Text>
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
  avatarTexto: { color: colores.blanco, fontSize: 21, fontWeight: '800' },
  saludo: { color: colores.oscuro, fontSize: 13, fontWeight: '600' },
  nombreFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  usuario: { color: colores.oscuro, fontSize: 24, fontWeight: '800', flexShrink: 1 },
  cuerpo: { marginTop: -26, paddingHorizontal: 16, gap: 12 },
  resumen: { padding: 16, gap: 10 },
  resumenTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 44, borderRadius: 12 },
  marca: { fontSize: 18, fontWeight: '800', color: colores.texto },
  marcaSub: { fontSize: 12, color: colores.textoSuave },
  grandeFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grande: { fontSize: 42, fontWeight: '800', color: colores.texto },
  grandeUnidad: { fontSize: 15, fontWeight: '600', color: colores.textoSuave },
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
  chipValor: { fontSize: 13, fontWeight: '700', color: colores.texto },
  errorCaja: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  errorTexto: { color: colores.peligro },
  reintentar: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  reintentarTexto: { color: colores.secundario, fontWeight: '700' },
  accesos: { flexDirection: 'row', gap: 10 },
  acceso: { paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
  accesoIcono: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  accesoTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto },
  accesoSub: { fontSize: 11, color: colores.textoSuave },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 68 },
  filaIcono: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  filaTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto },
  filaSub: { fontSize: 12, color: colores.textoSuave },
  seccionTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  seccionTexto: { flex: 1, fontSize: 18, fontWeight: '800', color: colores.texto },
  verTodas: { minHeight: 44, justifyContent: 'center' },
  verTodasTexto: { color: colores.secundario, fontWeight: '800', fontSize: 13 },
  vacio: { alignItems: 'center', gap: 6, padding: 20 },
  vacioTexto: { color: colores.textoSuave, textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 56 },
  itemBorde: { borderTopWidth: 1, borderTopColor: colores.borde },
  punto: { width: 10, height: 10, borderRadius: radios.pill },
  itemNombre: { fontSize: 15, fontWeight: '600', color: colores.texto },
  itemFecha: { fontSize: 12, color: colores.textoSuave },
  itemEstado: { fontSize: 13, fontWeight: '700' },
  barraPos: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 6 },
});
