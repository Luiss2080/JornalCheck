import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { BarraInferior, avisoProximamente } from '../src/components/BarraInferior';
import { BotonDegradado } from '../src/components/BotonDegradado';
import { fechaCorta, rangoSemana, saludo } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { colores, degradadoMarca, radios, sombra } from '../src/theme';

const HERO = require('../assets/images/home-hero.png');

type Ultima = { id: number; nombre: string; fecha: string; estado: string };
type Resumen = { obras: number; trabajadores: number; presentes: number; adelantos: number; ultimas: Ultima[] };

const VACIO: Resumen = { obras: 0, trabajadores: 0, presentes: 0, adelantos: 0, ultimas: [] };

const ESTADOS: Record<string, { texto: string; color: string }> = {
  presente: { texto: 'Presente', color: colores.exito },
  medio_dia: { texto: 'Medio día', color: colores.primario },
  falta: { texto: 'Falta', color: colores.peligro },
};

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
        contar('SELECT COUNT(*) AS n FROM trabajadores'),
        contar("SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ? AND estado IN ('presente','medio_dia')", hoyISO()),
        contar('SELECT COALESCE(SUM(monto), 0) AS n FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
        db.getAllAsync<Ultima>(
          `SELECT a.id, t.nombre, a.fecha, a.estado FROM asistencias a
           JOIN trabajadores t ON t.id = a.trabajador_id
           ORDER BY a.fecha DESC, a.id DESC LIMIT 5`,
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

  // Recarga al volver desde otra pantalla (por ejemplo, tras registrar un trabajador).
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
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* Cabecera con la ilustración */}
        <View style={estilos.cabecera}>
          <Image source={HERO} style={estilos.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={[estilos.saludoFila, { top: insets.top + 12 }]}>
            <View style={estilos.avatar} accessibilityLabel={`Usuario ${usuario}`}>
              <Text style={estilos.avatarTexto}>{inicial}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.saludo}>{saludo()}</Text>
              <Text style={estilos.usuario} numberOfLines={1}>
                {usuario}
              </Text>
            </View>
            <BotonIcono icono="refresh" etiqueta="Actualizar" onPress={() => void cargar()} />
            <BotonIcono icono="log-out-outline" etiqueta="Cerrar sesión" onPress={confirmarSalida} />
          </View>
        </View>

        {/* Resumen del día */}
        <View style={[estilos.resumen, sombra]}>
          <View style={estilos.resumenTop}>
            <Image source={require('../assets/images/icon.png')} style={estilos.resumenIcono} accessibilityIgnoresInvertColors />
            <View style={{ flex: 1 }}>
              <Text style={estilos.resumenTitulo}>Resumen de hoy</Text>
              <Text style={estilos.resumenSub}>{fechaCorta(hoyISO())}</Text>
            </View>
          </View>

          {cargando ? (
            <ActivityIndicator color={colores.primario} style={{ marginVertical: 24 }} />
          ) : error ? (
            <View style={estilos.errorCaja}>
              <Text style={estilos.errorTexto}>No se pudo cargar. Intentá de nuevo</Text>
              <Pressable accessibilityRole="button" onPress={() => void cargar()} style={estilos.reintentar}>
                <Text style={estilos.reintentarTexto}>Reintentar</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={estilos.grande} accessibilityLabel={`${datos.presentes} presentes hoy`}>
                {datos.presentes}
                <Text style={estilos.grandeUnidad}> presentes hoy</Text>
              </Text>
              <View style={estilos.chips}>
                <Chip icono="business" etiqueta="Obras" valor={String(datos.obras)} />
                <Chip icono="people" etiqueta="Personal" valor={String(datos.trabajadores)} />
                <Chip icono="cash" etiqueta="Adelantos" valor={formatearMonto(datos.adelantos)} ancho />
              </View>
            </>
          )}
        </View>

        {/* Accesos rápidos */}
        <View style={estilos.accesos}>
          <Acceso icono="people" titulo="Personal" sub="y jornales" onPress={() => router.push('/trabajadores')} />
          <Acceso icono="checkbox" titulo="Asistencia" sub="de hoy" onPress={() => avisoProximamente('Asistencia diaria', 3)} />
          <Acceso icono="cash" titulo="Adelantos" sub="y descuentos" onPress={() => avisoProximamente('Adelantos', 4)} />
        </View>

        {/* Planilla de la semana */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Planilla de esta semana"
          onPress={() => avisoProximamente('Planilla semanal', 4)}
          style={[estilos.fila, sombra]}
        >
          <View style={estilos.filaIcono}>
            <Ionicons name="document-text" size={26} color={colores.blanco} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.filaTitulo}>Planilla de esta semana</Text>
            <Text style={estilos.filaSub}>
              {fechaCorta(semana.desde)} al {fechaCorta(semana.hasta)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colores.textoSuave} />
        </Pressable>

        <View style={estilos.cta}>
          <BotonDegradado titulo="Registrar trabajador" icono="person-add" onPress={() => router.push('/nuevo')} />
        </View>

        {/* Últimas asistencias */}
        <View style={estilos.seccionTitulo}>
          <Ionicons name="time-outline" size={22} color={colores.texto} />
          <Text style={estilos.seccionTexto}>Últimas asistencias</Text>
        </View>

        <View style={[estilos.lista, sombra]}>
          {datos.ultimas.length === 0 ? (
            <View style={estilos.vacio}>
              <Ionicons name="clipboard-outline" size={40} color={colores.claro} />
              <Text style={estilos.vacioTexto}>Todavía no hay nada acá. Registrá un trabajador para empezar</Text>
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
        </View>
      </ScrollView>

      <View style={[estilos.barraPos, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <BarraInferior activa="inicio" />
      </View>
    </View>
  );
}

function BotonIcono({ icono, etiqueta, onPress }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} style={estilos.botonIcono}>
      <Ionicons name={icono} size={22} color={colores.blanco} />
    </Pressable>
  );
}

function Chip({ icono, etiqueta, valor, ancho }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; valor: string; ancho?: boolean }) {
  return (
    <View style={[estilos.chip, ancho && { flex: 1.7 }]}>
      <Ionicons name={icono} size={18} color={colores.secundario} />
      <View style={{ flexShrink: 1 }}>
        <Text style={estilos.chipEtiqueta}>{etiqueta}</Text>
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
      style={({ pressed }) => [estilos.acceso, sombra, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
    >
      <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.accesoIcono}>
        <Ionicons name={icono} size={26} color={colores.blanco} />
      </LinearGradient>
      <Text style={estilos.accesoTitulo}>{titulo}</Text>
      <Text style={estilos.accesoSub}>{sub}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  cabecera: { width: '100%', aspectRatio: 1080 / 620 },
  hero: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  saludoFila: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(15,23,42,0.55)',
    borderWidth: 2,
    borderColor: colores.blanco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: colores.blanco, fontSize: 22, fontWeight: '800' },
  saludo: { color: colores.oscuro, fontSize: 14, fontWeight: '600' },
  usuario: { color: colores.oscuro, fontSize: 24, fontWeight: '800' },
  botonIcono: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(15,23,42,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumen: {
    marginHorizontal: 16,
    marginTop: -44,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: 18,
    gap: 12,
  },
  resumenTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  resumenIcono: { width: 52, height: 52, borderRadius: 14 },
  resumenTitulo: { fontSize: 18, fontWeight: '800', color: colores.texto },
  resumenSub: { fontSize: 13, color: colores.textoSuave },
  grande: { fontSize: 44, fontWeight: '800', color: colores.texto },
  grandeUnidad: { fontSize: 16, fontWeight: '600', color: colores.textoSuave },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colores.superficieSuave,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  chipEtiqueta: { fontSize: 11, color: colores.textoSuave },
  chipValor: { fontSize: 14, fontWeight: '700', color: colores.texto },
  errorCaja: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  errorTexto: { color: colores.peligro },
  reintentar: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  reintentarTexto: { color: colores.secundario, fontWeight: '700' },
  accesos: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 16 },
  acceso: {
    flex: 1,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 4,
  },
  accesoIcono: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  accesoTitulo: { fontSize: 15, fontWeight: '700', color: colores.texto },
  accesoSub: { fontSize: 12, color: colores.textoSuave },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: 14,
    minHeight: 72,
  },
  filaIcono: { width: 48, height: 48, borderRadius: 14, backgroundColor: colores.secundario, alignItems: 'center', justifyContent: 'center' },
  filaTitulo: { fontSize: 16, fontWeight: '700', color: colores.texto },
  filaSub: { fontSize: 13, color: colores.textoSuave },
  cta: { marginHorizontal: 16, marginTop: 12 },
  seccionTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginTop: 22, marginBottom: 10 },
  seccionTexto: { flex: 1, fontSize: 18, fontWeight: '800', color: colores.texto },
  lista: { marginHorizontal: 16, backgroundColor: colores.superficie, borderRadius: radios.tarjeta, overflow: 'hidden' },
  vacio: { alignItems: 'center', gap: 8, padding: 24 },
  vacioTexto: { color: colores.textoSuave, textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 60 },
  itemBorde: { borderTopWidth: 1, borderTopColor: colores.borde },
  punto: { width: 10, height: 10, borderRadius: 5 },
  itemNombre: { fontSize: 15, fontWeight: '600', color: colores.texto },
  itemFecha: { fontSize: 12, color: colores.textoSuave },
  itemEstado: { fontSize: 13, fontWeight: '700' },
  barraPos: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 6 },
});
