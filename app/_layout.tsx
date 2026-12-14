import { Stack, useRouter, useSegments } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SesionProvider, useSesion } from '../src/auth';
import { DB_NAME, migrarBaseDeDatos } from '../src/db';
import { colores } from '../src/theme';

/** Sin sesión solo se puede ver el login. */
function Navegacion() {
  const { cargando, usuario } = useSesion();
  const router = useRouter();
  const segmentos = useSegments() as string[];
  const enLogin = segmentos[0] === 'login';

  useEffect(() => {
    if (!cargando && !usuario && !enLogin) router.replace('/login');
  }, [cargando, usuario, enLogin, router]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.secundario },
        headerTintColor: colores.blanco,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colores.fondo },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrarBaseDeDatos}>
      <SesionProvider>
        <StatusBar style="light" />
        <Navegacion />
      </SesionProvider>
    </SQLiteProvider>
  );
}
