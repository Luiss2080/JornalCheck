import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Chips } from '../src/components/Chips';
import { Vacio } from '../src/components/Vacio';
import {
  crearAdelanto,
  listarAdelantos,
  listarTrabajadores,
  MENSAJE_CERRADA,
  type Adelanto,
  type Trabajador,
} from '../src/db/consultas';
import { fechaCorta } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { colores, radios, sombra } from '../src/theme';

type Tipo = 'adelanto' | 'descuento';

export default function Adelantos() {
  const db = useSQLiteContext();
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [lista, setLista] = useState<Adelanto[]>([]);
  const [cargado, setCargado] = useState(false);
  const [trabajadorId, setTrabajadorId] = useState<number | null>(null);
  const [tipo, setTipo] = useState<Tipo>('adelanto');
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [errores, setErrores] = useState<{ trabajador?: string; monto?: string }>({});
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    const [t, l] = await Promise.all([listarTrabajadores(db), listarAdelantos(db)]);
    setTrabajadores(t);
    setLista(l);
    setCargado(true);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function guardar() {
    const numero = Number(monto.trim().replace(',', '.'));
    const nuevos: typeof errores = {};
    if (trabajadorId == null) nuevos.trabajador = 'Elegí un trabajador';
    if (!monto.trim()) nuevos.monto = 'Completá este campo';
    else if (!Number.isFinite(numero)) nuevos.monto = 'Ingresá un número válido';
    else if (numero <= 0) nuevos.monto = 'El monto debe ser mayor a 0';
    setErrores(nuevos);
    if (Object.keys(nuevos).length || trabajadorId == null) return;

    setGuardando(true);
    try {
      // RN-08: el descuento va a la misma tabla con la nota «descuento».
      const texto = tipo === 'descuento' ? ['descuento', nota.trim()].filter(Boolean).join(': ') : nota.trim();
      await crearAdelanto(db, trabajadorId, numero, hoyISO(), texto || null);
      setMonto('');
      setNota('');
      setErrores({});
      await cargar();
    } catch (e) {
      Alert.alert(e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'No se pudo guardar. Intentá de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  if (cargado && trabajadores.length === 0) {
    return (
      <ScrollView contentContainerStyle={estilos.contenido}>
        <Stack.Screen options={{ title: 'Adelantos' }} />
        <Vacio
          imagen={require('../assets/images/vacio-trabajadores.png')}
          titulo="Todavía no hay trabajadores"
          texto="Registrá a alguien para anotarle adelantos y descuentos."
          accion={{ titulo: 'Agregar trabajador', onPress: () => router.push('/trabajador') }}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Adelantos y descuentos' }} />

      <View style={[estilos.tarjeta, sombra]}>
        <Text style={estilos.titulo}>Nuevo registro</Text>
        <Chips<Tipo>
          opciones={[
            { valor: 'adelanto', etiqueta: 'Adelanto' },
            { valor: 'descuento', etiqueta: 'Descuento' },
          ]}
          valor={tipo}
          onCambio={setTipo}
        />
        <Text style={estilos.etiqueta}>Trabajador</Text>
        <Chips opciones={trabajadores.map((t) => ({ valor: t.id, etiqueta: t.nombre }))} valor={trabajadorId} onCambio={setTrabajadorId} />
        {errores.trabajador ? <Text style={estilos.error}>{errores.trabajador}</Text> : null}
        <Campo etiqueta="Monto (Bs)" icono="cash" keyboardType="decimal-pad" value={monto} onChangeText={setMonto} error={errores.monto} />
        <Campo etiqueta="Nota (opcional)" icono="create" value={nota} onChangeText={setNota} autoCapitalize="sentences" />
        <BotonDegradado titulo={tipo === 'adelanto' ? 'Guardar adelanto' : 'Guardar descuento'} icono="save" onPress={guardar} cargando={guardando} />
      </View>

      <Text style={estilos.seccion}>Historial</Text>
      {cargado && lista.length === 0 ? (
        <Vacio
          imagen={require('../assets/images/vacio-adelantos.png')}
          titulo="Sin adelantos todavía"
          texto="Lo que anotes se resta solo de la planilla semanal."
        />
      ) : (
        lista.map((a) => (
          <View key={a.id} style={[estilos.fila, sombra]}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nombre}>{a.nombre}</Text>
              <Text style={estilos.sub}>
                {fechaCorta(a.fecha)}
                {a.nota ? ` · ${a.nota}` : ''}
              </Text>
            </View>
            <Text style={estilos.monto}>− {formatearMonto(a.monto)}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 40 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 16, gap: 12 },
  titulo: { fontSize: 18, fontWeight: '800', color: colores.texto },
  etiqueta: { color: colores.textoSuave, fontWeight: '600', marginTop: 4 },
  error: { color: colores.peligro, fontSize: 13 },
  seccion: { fontSize: 18, fontWeight: '800', color: colores.texto, marginTop: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colores.superficie, borderRadius: radios.campo, padding: 14, minHeight: 64 },
  nombre: { fontSize: 15, fontWeight: '700', color: colores.texto },
  sub: { fontSize: 12, color: colores.textoSuave },
  monto: { fontSize: 15, fontWeight: '800', color: colores.peligro },
});
