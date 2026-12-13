import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

import { Formulario } from '../../src/components/Formulario';
import { Pantalla } from '../../src/components/Pantalla';
import { Tarjeta } from '../../src/components/Tarjeta';
import { config } from '../../src/config';
import { agregar, detalle } from '../../src/db/repositorio';
import { formatearMonto } from '../../src/lib/format';
import { colores } from '../../src/theme';

export default function Detalle() {
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [datos, setDatos] = useState<Awaited<ReturnType<typeof detalle>>>();

  const cargar = useCallback(() => detalle(db, id).then(setDatos), [db, id]);
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (!datos?.fila) return null;
  const { etiqueta, dinero } = config.resumen;

  return (
    <Pantalla>
      <Tarjeta titulo={datos.fila.titulo} detalle={datos.fila.detalle} />
      <Tarjeta titulo={etiqueta} detalle={dinero ? formatearMonto(datos.resumen) : String(datos.resumen)} />
      {config.secciones.map((seccion, i) => (
        <View key={seccion.titulo} style={{ gap: 12 }}>
          <Text style={{ color: colores.texto, fontWeight: '700', fontSize: 18 }}>{seccion.titulo}</Text>
          {datos.secciones[i].map((fila) => (
            <Tarjeta key={fila.id} titulo={fila.titulo} detalle={fila.detalle} />
          ))}
          <Formulario
            campos={seccion.campos}
            boton="Agregar"
            onGuardar={async (valores) => {
              await agregar(db, i, id, valores);
              await cargar();
            }}
          />
        </View>
      ))}
    </Pantalla>
  );
}
