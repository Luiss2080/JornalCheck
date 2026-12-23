import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { BotonCabecera, Marco } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { Vacio } from '../src/components/Vacio';
import { borrarObra, crearObra, listarObras, type Obra } from '../src/db/consultas';
import { hoyISO } from '../src/lib/format';
import { imagenes } from '../src/ui/imagenes';
import { colores, degradadoMarca } from '../src/theme';
import { Text } from '../src/components/Texto';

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
    <Marco
      titulo="Obras"
      subtitulo={cargado ? `${obras.length} ${obras.length === 1 ? 'obra' : 'obras'} registradas` : ' '}
      activa="obras"
      acciones={<BotonCabecera icono={mostrarForm ? 'close' : 'add'} etiqueta={mostrarForm ? 'Cancelar' : 'Agregar obra'} onPress={() => setMostrarForm((v) => !v)} />}
    >
      {mostrarForm ? (
        <Tarjeta estilo={estilos.form}>
          <Text style={estilos.titulo}>Nueva obra</Text>
          <Campo etiqueta="Nombre de la obra" icono="business" value={nombre} onChangeText={setNombre} error={error} autoCapitalize="sentences" />
          <Campo etiqueta="Dirección (opcional)" icono="location" value={direccion} onChangeText={setDireccion} autoCapitalize="sentences" />
          <BotonDegradado titulo="Guardar obra" icono="checkmark" onPress={guardar} />
        </Tarjeta>
      ) : null}

      {cargado && obras.length === 0 && !mostrarForm ? (
        <Vacio
          imagen={imagenes.vacios.obras}
          titulo="Todavía no hay obras"
          texto="Agregá tu primera obra para marcar la asistencia de la cuadrilla."
          accion={{ titulo: 'Agregar obra', onPress: () => setMostrarForm(true) }}
        />
      ) : null}

      {obras.map((obra) => (
        <Tarjeta key={obra.id} estilo={estilos.fila}>
          <LinearGradient colors={degradadoMarca} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.icono}>
            <Ionicons name="business" size={24} color={colores.blanco} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>{obra.nombre}</Text>
            {obra.direccion ? <Text style={estilos.sub}>{obra.direccion}</Text> : null}
            <Text style={estilos.presentes}>{obra.presentes} presentes hoy</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Borrar ${obra.nombre}`} onPress={() => confirmarBorrado(obra)} style={estilos.borrar} hitSlop={8}>
            <Ionicons name="trash-outline" size={22} color={colores.peligro} />
          </Pressable>
        </Tarjeta>
      ))}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  form: { padding: 16, gap: 12 },
  titulo: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 76 },
  icono: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 16, fontFamily: 'Nunito_700Bold', color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  presentes: { fontSize: 12, color: colores.exito, fontFamily: 'Nunito_700Bold', marginTop: 2 },
  borrar: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
