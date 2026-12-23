import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { BotonCabecera, Marco } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { Vacio } from '../src/components/Vacio';
import { listarFichas, type TrabajadorFicha } from '../src/db/consultas';
import { formatearMonto } from '../src/lib/format';
import { imagenes } from '../src/ui/imagenes';
import { colores, degradadoMarca } from '../src/theme';
import { Text } from '../src/components/Texto';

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

  const activos = fichas.filter((f) => f.activo).length;

  return (
    <Marco
      titulo="Trabajadores"
      subtitulo={cargado ? `${activos} ${activos === 1 ? 'activo' : 'activos'} · ${fichas.length} en total` : ' '}
      activa="trabajadores"
      acciones={<BotonCabecera icono="person-add" etiqueta="Agregar trabajador" onPress={() => router.push('/trabajador')} />}
    >
      {cargado && fichas.length === 0 ? (
        <Vacio
          imagen={imagenes.vacios.trabajadores}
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
              style={({ pressed }) => [!f.activo && estilos.baja, pressed && { opacity: 0.9 }]}
            >
              <Tarjeta estilo={estilos.fila}>
                <LinearGradient colors={f.activo ? degradadoMarca : ['#94a3b8', '#64748b']} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={estilos.avatar}>
                  <Text style={estilos.inicial}>{f.nombre.trim().charAt(0).toUpperCase()}</Text>
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nombre}>{f.nombre}</Text>
                  <Text style={estilos.sub}>
                    {formatearMonto(f.jornal_diario)} por día{f.telefono ? ` · ${f.telefono}` : ''}
                  </Text>
                </View>
                {f.activo ? null : <Text style={estilos.etiquetaBaja}>De baja</Text>}
                <Ionicons name="chevron-forward" size={20} color={colores.textoSuave} />
              </Tarjeta>
            </Pressable>
          ))}
          {cargado ? <BotonDegradado titulo="Agregar trabajador" icono="person-add" onPress={() => router.push('/trabajador')} /> : null}
        </>
      )}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 72 },
  baja: { opacity: 0.65 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  inicial: { color: colores.blanco, fontSize: 20, fontFamily: 'Nunito_800ExtraBold' },
  nombre: { fontSize: 16, fontFamily: 'Nunito_700Bold', color: colores.texto },
  sub: { fontSize: 13, color: colores.textoSuave },
  etiquetaBaja: { fontSize: 12, fontFamily: 'Nunito_700Bold', color: colores.textoSuave, backgroundColor: colores.superficieSuave, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
});
