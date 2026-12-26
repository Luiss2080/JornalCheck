import '../global.css';
import '../src/ui/nativewind';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { SesionProvider, useSesion } from '../src/auth';
import { EscalaTexto } from '../src/components/Texto';
import { DialogosProvider } from '../src/components/ui';
import { archivoEmpresa, DB_CUENTAS } from '../src/db';
import { prepararCuentas, prepararEmpresa } from '../src/db/preparar';
import { colores } from '../src/theme';
import { useTema } from '../src/ui/tema';

function Cargando() {
  const { c } = useTema();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fondo }}>
      <ActivityIndicator size="large" color={colores.secundario} />
    </View>
  );
}

/**
 * Navegación con rutas protegidas: sin sesión solo se ve el acceso; las pantallas de
 * administración (planilla, obras, cuadrillas, altas, usuarios y respaldo) son del contratista.
 */
function Raiz() {
  const { cargando, usuario, puede, bienvenida, preferencias } = useSesion();
  const { c } = useTema();
  const empresa = usuario?.empresa;
  // onInit estable: si cambia en cada render, SQLiteProvider cierra y reabre la base y la navegación vuelve al
  // Inicio (pasaba al cambiar el tema, el tamaño del texto, los avisos o el perfil).
  const prepararEsta = useCallback((db: SQLiteDatabase) => prepararEmpresa(db, empresa ?? ''), [empresa]);
  if (cargando) return <Cargando />;

  // Las pestañas de la barra inferior cambian con un fundido; el resto entra deslizando.
  const pestana = { animation: 'fade' as const };
  const pila = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.fondo }, animation: 'slide_from_right' }}>
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="index" options={pestana} />
        <Stack.Screen name="asistencia" options={pestana} />
        <Stack.Screen name="adelantos" options={pestana} />
        <Stack.Screen name="adelanto" />
        <Stack.Screen name="trabajadores" options={pestana} />
        <Stack.Screen name="ficha/[id]" />
        <Stack.Screen name="ajustes" options={pestana} />
        <Stack.Screen name="notificaciones" />
        <Stack.Screen name="historial" />
        <Stack.Screen name="estadisticas" />
        <Stack.Screen name="favoritos" />
        <Stack.Screen name="ayuda" />
        <Stack.Screen name="reclamos" />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="preferencias" />
        <Stack.Screen name="legal" />
        <Stack.Protected guard={puede('gestionar_personal')}>
          <Stack.Screen name="planilla" options={pestana} />
          <Stack.Screen name="obras" />
          <Stack.Screen name="cuadrillas" />
          <Stack.Screen name="trabajador" />
          <Stack.Screen name="usuarios" />
          <Stack.Screen name="respaldo" />
        </Stack.Protected>
      </Stack.Protected>
      {/* La bienvenida se ve la primera vez antes del acceso, y luego desde Ayuda. */}
      <Stack.Protected guard={!bienvenida || !!usuario}>
        <Stack.Screen name="bienvenida" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!usuario && bienvenida}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
    </Stack>
  );

  if (!usuario) return pila;
  const archivo = archivoEmpresa(usuario.empresa);
  // Cada empresa tiene su base: al cambiar de cuenta se abre la que corresponde.
  return (
    <EscalaTexto.Provider value={preferencias.texto}>
      <SQLiteProvider key={archivo} databaseName={archivo} onInit={prepararEsta}>
        {pila}
      </SQLiteProvider>
    </EscalaTexto.Provider>
  );
}

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  // Si las fuentes fallan, se sigue con la del sistema en vez de bloquear la app.
  if (!fuentesListas && !errorFuentes) return null;

  return (
    <SQLiteProvider databaseName={DB_CUENTAS} onInit={prepararCuentas}>
      <DialogosProvider>
        <SesionProvider>
          <StatusBar style="light" />
          <Raiz />
        </SesionProvider>
      </DialogosProvider>
    </SQLiteProvider>
  );
}
