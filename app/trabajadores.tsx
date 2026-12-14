import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';

import { Boton } from '../src/components/Formulario';
import { Pantalla } from '../src/components/Pantalla';
import { Tarjeta } from '../src/components/Tarjeta';
import { config } from '../src/config';
import { listar } from '../src/db/repositorio';
import type { Fila } from '../src/lib/modelo';
import { colores } from '../src/theme';

export default function Trabajadores() {
  const db = useSQLiteContext();
  const [filas, setFilas] = useState<Fila[]>([]);

  useFocusEffect(
    useCallback(() => {
      listar(db).then(setFilas);
    }, [db]),
  );

  return (
    <Pantalla>
      <Stack.Screen options={{ title: "Trabajadores" }} />
      <Boton titulo={`Registrar ${config.uno}`} onPress={() => router.push('/nuevo')} />
      {filas.length === 0 && <Text style={{ color: colores.textoSuave }}>Todavía no hay registros.</Text>}
      {filas.map((fila) => (
        <Tarjeta key={fila.id} titulo={fila.titulo} detalle={fila.detalle} onPress={() => router.push(`/detalle/${fila.id}`)} />
      ))}
    </Pantalla>
  );
}
