import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { Formulario } from '../src/components/Formulario';
import { Pantalla } from '../src/components/Pantalla';
import { config } from '../src/config';
import { crear } from '../src/db/repositorio';

export default function Nuevo() {
  const db = useSQLiteContext();

  return (
    <Pantalla>
      <Stack.Screen options={{ title: `Registrar ${config.uno}` }} />
      <Formulario
        campos={config.campos}
        boton="Guardar"
        onGuardar={async (valores) => {
          const id = await crear(db, valores);
          router.replace(`/detalle/${id}`);
        }}
      />
    </Pantalla>
  );
}
