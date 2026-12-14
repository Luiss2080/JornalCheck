import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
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
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.fondo } }} />
  );
}

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  // Si las fuentes fallan, se sigue con la del sistema en vez de bloquear la app.
  if (!fuentesListas && !errorFuentes) return null;

  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrarBaseDeDatos}>
      <SesionProvider>
        <StatusBar style="light" />
        <Navegacion />
      </SesionProvider>
    </SQLiteProvider>
  );
}
