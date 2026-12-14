import { Ionicons } from '@expo/vector-icons';
import { Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Vacio } from '../src/components/Vacio';
import { borrarObra, crearObra, listarObras, type Obra } from '../src/db/consultas';
import { hoyISO } from '../src/lib/format';
import { colores, radios, sombra } from '../src/theme';

export default function Obras() {
  const db = useSQLiteContext();
  const [obras, setObras] = useState<Obra[]>([]);
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cargado, setCargado] = useState(false);

  const cargar = useCallback(async () => {
    setObras(await listarObras(db, hoyISO()));
    setCargado(true);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function guardar() {
    if (!nombre.trim()) return setError('Completá este campo');
    try {
      await crearObra(db, nombre.trim(), direccion.trim() || null);
      setNombre('');
      setDireccion('');
      setError(null);
      setMostrarForm(false);
      await cargar();
    } catch (e) {
      console.error(e);
      setError('No se pudo guardar. Intentá de nuevo');
    }
  }

  function confirmarBorrado(obra: Obra) {
    Alert.alert(`¿Borrar «${obra.nombre}»?`, 'No se puede deshacer. La asistencia ya marcada se conserva sin obra.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          borrarObra(db, obra.id).then(cargar, () => Alert.alert('No se pudo borrar. Intentá de nuevo'));
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Obras' }} />

      {mostrarForm || (cargado && obras.length > 0 && false) ? (
        <View style={[estilos.tarjeta, sombra]}>
          <Text style={estilos.titulo}>Nueva obra</Text>
          <Campo etiqueta="Nombre de la obra" icono="business" value={nombre} onChangeText={setNombre} error={error} autoCapitalize="sentences" />
          <Campo etiqueta="Dirección (opcional)" icono="location" value={direccion} onChangeText={setDireccion} autoCapitalize="sentences" />
          <BotonDegradado titulo="Guardar obra" icono="checkmark" onPress={guardar} />
          <Pressable accessibilityRole="button" onPress={() => setMostrarForm(false)} style={estilos.cancelar}>
            <Text style={estilos.cancelarTexto}>Cancelar</Text>
          </Pressable>
        </View>
      ) : null}

      {cargado && obras.length === 0 && !mostrarForm ? (
        <Vacio
          imagen={require('../assets/images/vacio-obras.png')}
          titulo="Todavía no hay obras"
          texto="Agregá tu primera obra para marcar la asistencia de la cuadrilla."
          accion={{ titulo: 'Agregar obra', onPress: () => setMostrarForm(true) }}
        />
      ) : null}

      {obras.map((obra) => (
        <View key={obra.id} style={[estilos.fila, sombra]}>
          <View style={estilos.icono}>
            <Ionicons name="business" size={24} color={colores.blanco} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>{obra.nombre}</Text>
            {obra.direccion ? <Text style={estilos.sub}>{obra.direccion}</Text> : null}
            <Text style={estilos.presentes}>{obra.presentes} presentes hoy</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Borrar ${obra.nombre}`}
            onPress={() => confirmarBorrado(obra)}
            style={estilos.borrar}
            hitSlop={8}
          >
            <Ionicons name="trash-outline" size={22} color={colores.peligro} />
          </Pressable>
        </View>
      ))}

      {!mostrarForm && obras.length > 0 ? (
        <BotonDegradado titulo="Agregar obra" icono="add" onPress={() => setMostrarForm(true)} />
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 40 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 16, gap: 12 },
  titulo: { fontSize: 18, fontWeight: '800', color: colores.texto },
  cancelar: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelarTexto: { color: colores.textoSuave, fontWeight: '600' },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: 14,
    minHeight: 76,
  },
  icono: { width: 48, height: 48, borderRadius: 14, backgroundColor: colores.secundario, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  presentes: { fontSize: 12, color: colores.exito, fontWeight: '600', marginTop: 2 },
  borrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
