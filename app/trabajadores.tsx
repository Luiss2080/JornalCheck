import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Vacio } from '../src/components/Vacio';
import { listarFichas, type TrabajadorFicha } from '../src/db/consultas';
import { formatearMonto } from '../src/lib/format';
import { colores, radios, sombra } from '../src/theme';

export default function Trabajadores() {
  const db = useSQLiteContext();
  const [fichas, setFichas] = useState<TrabajadorFicha[]>([]);
  const [cargado, setCargado] = useState(false);

  useFocusEffect(
    useCallback(() => {
      listarFichas(db).then((f) => {
        setFichas(f);
        setCargado(true);
      });
    }, [db]),
  );

  return (
    <ScrollView contentContainerStyle={estilos.contenido}>
      <Stack.Screen options={{ title: 'Trabajadores' }} />

      {cargado && fichas.length === 0 ? (
        <Vacio
          imagen={require('../assets/images/vacio-trabajadores.png')}
          titulo="Todavía no hay trabajadores"
          texto="Registrá a tu cuadrilla con su jornal diario."
          accion={{ titulo: 'Agregar trabajador', onPress: () => router.push('/trabajador') }}
        />
      ) : (
        <>
          {fichas.map((f) => (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              accessibilityLabel={`${f.nombre}, editar`}
              onPress={() => router.push({ pathname: '/trabajador', params: { id: String(f.id) } })}
              style={({ pressed }) => [estilos.fila, sombra, !f.activo && estilos.baja, pressed && { opacity: 0.9 }]}
            >
              <View style={[estilos.avatar, !f.activo && { backgroundColor: colores.textoSuave }]}>
                <Text style={estilos.inicial}>{f.nombre.trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.nombre}>{f.nombre}</Text>
                <Text style={estilos.sub}>
                  {formatearMonto(f.jornal_diario)} por día{f.telefono ? ` · ${f.telefono}` : ''}
                </Text>
              </View>
              {f.activo ? null : <Text style={estilos.etiquetaBaja}>De baja</Text>}
              <Ionicons name="chevron-forward" size={20} color={colores.textoSuave} />
            </Pressable>
          ))}
          {cargado ? <BotonDegradado titulo="Agregar trabajador" icono="person-add" onPress={() => router.push('/trabajador')} /> : null}
        </>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 12, paddingBottom: 40 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 14, minHeight: 72 },
  baja: { opacity: 0.65 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colores.secundario, alignItems: 'center', justifyContent: 'center' },
  inicial: { color: colores.blanco, fontSize: 20, fontWeight: '800' },
  nombre: { fontSize: 16, fontWeight: '700', color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  etiquetaBaja: { fontSize: 12, fontWeight: '700', color: colores.textoSuave, backgroundColor: colores.superficieSuave, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
});
