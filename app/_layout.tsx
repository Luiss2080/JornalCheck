import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { SesionProvider, useSesion } from '../src/auth';
import { DialogosProvider } from '../src/components/ui';
import { archivoEmpresa, DB_CUENTAS } from '../src/db';
import { prepararCuentas, prepararEmpresa } from '../src/db/preparar';
import { colores } from '../src/theme';
import { neutros } from '../src/ui/tokens';

function Cargando() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: neutros.fondoClaro }}>
      <ActivityIndicator size="large" color={colores.secundario} />
    </View>
  );
}

/**
 * Navegación con rutas protegidas: sin sesión solo se ve el acceso; las pantallas de
 * administración (planilla, obras, cuadrillas, altas, usuarios y respaldo) son del contratista.
 */
function Raiz() {
  const { cargando, usuario, puede } = useSesion();
  if (cargando) return <Cargando />;

  const pila = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: neutros.fondoClaro } }}>
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="index" />
        <Stack.Screen name="asistencia" />
        <Stack.Screen name="adelantos" />
        <Stack.Screen name="adelanto" />
        <Stack.Screen name="trabajadores" />
        <Stack.Screen name="ficha/[id]" />
        <Stack.Screen name="ajustes" />
        <Stack.Protected guard={puede('gestionar_personal')}>
          <Stack.Screen name="planilla" />
          <Stack.Screen name="obras" />
          <Stack.Screen name="cuadrillas" />
          <Stack.Screen name="trabajador" />
          <Stack.Screen name="usuarios" />
          <Stack.Screen name="respaldo" />
        </Stack.Protected>
      </Stack.Protected>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
    </Stack>
  );

  if (!usuario) return pila;
  const archivo = archivoEmpresa(usuario.empresa);
  // Cada empresa tiene su base: al cambiar de cuenta se abre la que corresponde.
  return (
    <SQLiteProvider key={archivo} databaseName={archivo} onInit={(db) => prepararEmpresa(db, usuario.empresa)}>
      {pila}
    </SQLiteProvider>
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
