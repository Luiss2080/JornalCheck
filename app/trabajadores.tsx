import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { Boton } from '../src/components/Formulario';
import { Pantalla } from '../src/components/Pantalla';
import { Vacio } from '../src/components/Vacio';
import { Tarjeta } from '../src/components/Tarjeta';
import { config } from '../src/config';
import { listar } from '../src/db/repositorio';
import type { Fila } from '../src/lib/modelo';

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
      {filas.length === 0 && (
        <Vacio
          imagen={require('../assets/images/vacio-trabajadores.png')}
          titulo="Todavía no hay trabajadores"
          texto="Registrá a tu cuadrilla con su jornal diario."
        />
      )}
      {filas.map((fila) => (
        <Tarjeta key={fila.id} titulo={fila.titulo} detalle={fila.detalle} onPress={() => router.push(`/detalle/${fila.id}`)} />
      ))}
    </Pantalla>
  );
}
