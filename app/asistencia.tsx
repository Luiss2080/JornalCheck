import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Chips } from '../src/components/Chips';
import { NavegadorFecha } from '../src/components/NavegadorFecha';
import { Vacio } from '../src/components/Vacio';
import {
  guardarAsistencias,
  listarObras,
  listarTrabajadores,
  marcasDelDia,
  planillaQueContiene,
  MENSAJE_CERRADA,
  type Obra,
  type Trabajador,
} from '../src/db/consultas';
import { fechaLarga, sumarDias } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { HORAS_JORNADA } from '../src/lib/pago';
import { colores, radios, sombra } from '../src/theme';

type Marcas = Record<number, { estado: string; horas: number }>;

const ESTADOS = [
  { valor: 'presente', etiqueta: 'Presente', color: colores.exito },
  { valor: 'medio_dia', etiqueta: 'Medio día', color: colores.primario },
  { valor: 'falta', etiqueta: 'Falta', color: colores.peligro },
] as const;

const HORAS_MAX = 16;

export default function Asistencia() {
  const db = useSQLiteContext();
  const [obras, setObras] = useState<Obra[]>([]);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [obraId, setObraId] = useState<number | null>(null);
  const [fecha, setFecha] = useState(hoyISO());
  const [marcas, setMarcas] = useState<Marcas>({});
  const [cerrada, setCerrada] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargarDia = useCallback(
    async (dia: string, lista: Trabajador[]) => {
      const [guardadas, planilla] = await Promise.all([marcasDelDia(db, dia), planillaQueContiene(db, dia)]);
      // «Presente» sugerido para quien todavía no tiene marca ese día.
      const mapa: Marcas = {};
      for (const t of lista) mapa[t.id] = { estado: 'presente', horas: HORAS_JORNADA };
      for (const g of guardadas) mapa[g.trabajador_id] = { estado: g.estado, horas: g.horas };
      setMarcas(mapa);
      setCerrada(!!planilla);
    },
    [db],
  );

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [o, t] = await Promise.all([listarObras(db, hoyISO()), listarTrabajadores(db)]);
        setObras(o);
        setTrabajadores(t);
        setObraId((actual) => (actual && o.some((x) => x.id === actual) ? actual : (o[0]?.id ?? null)));
        await cargarDia(fecha, t);
        setCargado(true);
      })();
    }, [db, fecha, cargarDia]),
  );

  function cambiarDia(delta: number) {
    setFecha((f) => sumarDias(f, delta));
  }

  function poner(id: number, estado: string) {
    if (cerrada) return;
    setMarcas((m) => ({ ...m, [id]: { estado, horas: estado === 'presente' ? HORAS_JORNADA : estado === 'medio_dia' ? HORAS_JORNADA / 2 : 0 } }));
  }

  function ajustarHoras(id: number, delta: number) {
    if (cerrada) return;
    setMarcas((m) => {
      const actual = m[id];
      const horas = Math.min(HORAS_MAX, Math.max(HORAS_JORNADA, actual.horas + delta));
      return { ...m, [id]: { ...actual, horas } };
    });
  }

  function todosPresentes() {
    if (cerrada) return;
    setMarcas(Object.fromEntries(trabajadores.map((t) => [t.id, { estado: 'presente', horas: HORAS_JORNADA }])));
  }

  async function guardar() {
    if (obraId == null) return;
    setGuardando(true);
    try {
      await guardarAsistencias(
        db,
        obraId,
        fecha,
        trabajadores.map((t) => ({ trabajador_id: t.id, ...marcas[t.id] })),
      );
      Alert.alert('Guardado', `Asistencia del ${fechaLarga(fecha)} registrada.`);
    } catch (e) {
      Alert.alert(e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'No se pudo guardar. Intentá de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  const presentes = trabajadores.filter((t) => marcas[t.id]?.estado !== 'falta').length;

  if (cargado && obras.length === 0) {
    return (
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Stack.Screen options={{ title: 'Asistencia diaria' }} />
        <Vacio
          imagen={require('../assets/images/vacio-obras.png')}
          titulo="Primero creá una obra"
          texto="La asistencia se marca por obra."
          accion={{ titulo: 'Agregar obra', onPress: () => router.push('/obras') }}
        />
      </ScrollView>
    );
  }
  if (cargado && trabajadores.length === 0) {
    return (
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Stack.Screen options={{ title: 'Asistencia diaria' }} />
        <Vacio
          imagen={require('../assets/images/vacio-trabajadores.png')}
          titulo="Todavía no hay trabajadores"
          texto="Registrá a tu cuadrilla con su jornal diario."
          accion={{ titulo: 'Agregar trabajador', onPress: () => router.push('/trabajador') }}
        />
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Asistencia diaria' }} />
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Chips opciones={obras.map((o) => ({ valor: o.id, etiqueta: o.nombre }))} valor={obraId} onCambio={setObraId} />

        <NavegadorFecha
          titulo={fecha === hoyISO() ? `Hoy · ${fechaLarga(fecha)}` : fechaLarga(fecha)}
          subtitulo={`${presentes} de ${trabajadores.length} con asistencia`}
          onAnterior={() => cambiarDia(-1)}
          onSiguiente={() => cambiarDia(1)}
        />

        {cerrada ? (
          <View style={estilos.aviso} accessibilityLiveRegion="polite">
            <Ionicons name="lock-closed" size={18} color={colores.secundario} />
            <Text style={estilos.avisoTexto}>{MENSAJE_CERRADA}</Text>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={todosPresentes} style={estilos.todos}>
            <Ionicons name="checkmark-done" size={20} color={colores.secundario} />
            <Text style={estilos.todosTexto}>Marcar todos presentes</Text>
          </Pressable>
        )}

        {trabajadores.map((t) => {
          const marca = marcas[t.id];
          if (!marca) return null;
          const extra = Math.max(0, marca.horas - HORAS_JORNADA);
          return (
            <View key={t.id} style={[estilos.fila, sombra]}>
              <View style={estilos.cabeza}>
                <Text style={estilos.nombre}>{t.nombre}</Text>
                <Text style={estilos.jornal}>Bs {t.jornal_diario}/día</Text>
              </View>
              <View style={estilos.estados}>
                {ESTADOS.map((e) => {
                  const activo = marca.estado === e.valor;
                  return (
                    <Pressable
                      key={e.valor}
                      accessibilityRole="radio"
                      accessibilityLabel={`${t.nombre}: ${e.etiqueta}`}
                      accessibilityState={{ selected: activo, disabled: cerrada }}
                      onPress={() => poner(t.id, e.valor)}
                      style={[estilos.estado, activo && { backgroundColor: e.color, borderColor: e.color }]}
                    >
                      <Text style={[estilos.estadoTexto, activo && { color: colores.blanco }]}>{e.etiqueta}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {marca.estado === 'presente' ? (
                <View style={estilos.horas}>
                  <Text style={estilos.horasTexto}>
                    Horas: {marca.horas} {extra > 0 ? `(+${extra} extra)` : ''}
                  </Text>
                  <View style={estilos.paso}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Menos horas para ${t.nombre}`} onPress={() => ajustarHoras(t.id, -1)} style={estilos.pasoBoton}>
                      <Ionicons name="remove" size={22} color={colores.secundario} />
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Más horas para ${t.nombre}`} onPress={() => ajustarHoras(t.id, 1)} style={estilos.pasoBoton}>
                      <Ionicons name="add" size={22} color={colores.secundario} />
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={estilos.pie}>
        <BotonDegradado titulo="Guardar asistencia" icono="save" onPress={guardar} cargando={guardando} deshabilitado={cerrada || obraId == null} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 110 },
  aviso: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colores.crema, borderRadius: 12, padding: 12 },
  avisoTexto: { flex: 1, color: colores.secundario, fontWeight: '600' },
  todos: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  todosTexto: { color: colores.secundario, fontWeight: '800', fontSize: 15 },
  fila: { backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 14, gap: 10 },
  cabeza: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto, flex: 1 },
  jornal: { fontSize: 13, color: colores.textoSuave },
  estados: { flexDirection: 'row', gap: 8 },
  estado: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.superficieSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estadoTexto: { fontWeight: '700', color: colores.textoSuave, fontSize: 13 },
  horas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  horasTexto: { color: colores.textoSuave, fontSize: 13 },
  paso: { flexDirection: 'row', gap: 8 },
  pasoBoton: { width: 48, height: 40, borderRadius: 12, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: colores.fondo, borderTopWidth: 1, borderTopColor: colores.borde },
});
