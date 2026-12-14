import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Marco } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { borrarFicha, cambiarActivo, guardarFicha, obtenerFicha, type TrabajadorFicha } from '../src/db/consultas';
import { colores } from '../src/theme';
import { Text } from '../src/components/Texto';

/** Alta y edición de un trabajador. Sin `id` crea; con `id` edita, da de baja o borra. */
/** Vuelve a la pantalla anterior; si se abrió directo, va a la lista. */
function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/trabajadores');
}

export default function Trabajador() {
  const db = useSQLiteContext();
  const { id: idTexto } = useLocalSearchParams<{ id?: string }>();
  const id = idTexto ? Number(idTexto) : null;

  const [ficha, setFicha] = useState<TrabajadorFicha | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [jornal, setJornal] = useState('');
  const [errores, setErrores] = useState<{ nombre?: string; jornal?: string }>({});
  const [guardando, setGuardando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (id == null) return;
      obtenerFicha(db, id).then((f) => {
        if (!f) return;
        setFicha(f);
        setNombre(f.nombre);
        setTelefono(f.telefono ?? '');
        setJornal(String(f.jornal_diario));
      });
    }, [db, id]),
  );

  async function guardar() {
    const numero = Number(jornal.trim().replace(',', '.'));
    const nuevos: typeof errores = {};
    if (!nombre.trim()) nuevos.nombre = 'Completá este campo';
    if (!jornal.trim()) nuevos.jornal = 'Completá este campo';
    else if (!Number.isFinite(numero)) nuevos.jornal = 'Ingresá un número válido';
    else if (numero <= 0) nuevos.jornal = 'El jornal debe ser mayor a 0';
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;

    setGuardando(true);
    try {
      await guardarFicha(db, id, { nombre: nombre.trim(), telefono: telefono.trim() || null, jornal: numero });
      volver();
    } catch (e) {
      console.error(e);
      Alert.alert('No se pudo guardar. Intentá de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  async function alternarBaja() {
    if (!ficha) return;
    await cambiarActivo(db, ficha.id, !ficha.activo);
    volver();
  }

  function confirmarBorrado() {
    if (!ficha) return;
    Alert.alert(`¿Borrar «${ficha.nombre}»?`, 'No se puede deshacer. Se borra también su asistencia y sus adelantos. Si solo dejó de trabajar, mejor dalo de baja.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          borrarFicha(db, ficha.id).then(
            () => volver(),
            () => Alert.alert('No se pudo borrar. Intentá de nuevo'),
          );
        },
      },
    ]);
  }

  const editando = id != null;

  return (
    <Marco titulo={editando ? 'Editar trabajador' : 'Nuevo trabajador'} subtitulo={editando ? ficha?.nombre : 'Nombre, teléfono y jornal diario'}>
      <Tarjeta estilo={estilos.form}>
      <Campo etiqueta="Nombre completo" icono="person" value={nombre} onChangeText={setNombre} error={errores.nombre} autoCapitalize="words" />
      <Campo etiqueta="Teléfono (opcional)" icono="call" keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} />
      <Campo etiqueta="Jornal diario (Bs)" icono="cash" keyboardType="decimal-pad" value={jornal} onChangeText={setJornal} error={errores.jornal} />
      {editando ? <Text style={estilos.ayuda}>Si cambiás el jornal, aplica desde hoy: los días ya marcados conservan el jornal con el que se pagaron.</Text> : null}

      <BotonDegradado titulo="Guardar" icono="checkmark" onPress={guardar} cargando={guardando} />
      </Tarjeta>

      {ficha ? (
        <View style={estilos.acciones}>
          <Pressable accessibilityRole="button" onPress={alternarBaja} style={estilos.accion}>
            <Text style={estilos.accionTexto}>{ficha.activo ? 'Dar de baja' : 'Reactivar'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={confirmarBorrado} style={estilos.accion}>
            <Text style={[estilos.accionTexto, { color: colores.peligro }]}>Borrar</Text>
          </Pressable>
        </View>
      ) : null}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  form: { padding: 16, gap: 14 },
  ayuda: { color: colores.textoSuave, fontSize: 13 },
  acciones: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  accion: { minHeight: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  accionTexto: { color: colores.secundario, fontFamily: 'Nunito_800ExtraBold' },
});
