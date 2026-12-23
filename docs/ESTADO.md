# Estado del código (diciembre 2026)

App React Native (Expo SDK 58, Expo Router, expo-sqlite). Funciona sin internet. La vista web es
react-native-web, solo para probar (`npx expo start --web --port 8086`).

## Ya funciona
- **Cuentas y roles** (`src/auth.tsx`, `src/db/cuentas.ts`): contratista (todo) y capataz (marca asistencia,
  registra adelantos, ve el personal). Contraseña con sal y hash. Registro, cambio de contraseña, cierre de sesión,
  capataces creados por el contratista. Credenciales de prueba en [CREDENCIALES.md](CREDENCIALES.md).
- **Login** con fila «Acceso rápido de prueba» (rellena usuario y contraseña; solo en desarrollo).
- **Asistencia** (`app/asistencia.tsx`): por cuadrilla, con foto (expo-camera) y ubicación (expo-location),
  hora; sin ubicación queda marcada (RP-02); no se marca dos veces el mismo día (RP-01); el contratista corrige
  y carga días atrasados; semana cerrada bloqueada (RP-05).
- **Personal**: buscador, cuadrillas, catálogo de oficios con imagen, ficha con saldo, marcas (foto y mapa)
  y adelantos firmados; baja o borrado (bloqueado si tiene movimientos).
- **Adelantos** con firma dibujada con el dedo o el ratón (RP-04) y descuentos con motivo; ver firma y anular.
- **Planilla semanal**: jornales + horas extra × factor − adelantos − arrastre; cerrar semana (guarda el factor,
  RP-03), PDF (expo-print) y CSV.
- **Obras, cuadrillas, ajustes** (empresa, factor de horas extra) y **respaldo** JSON con restauración.
- Interfaz con la fórmula CrucePass (`src/components/ui`) y diálogos propios (sin `Alert.alert`).

## Verificación
- `npx tsc --noEmit`, `npx expo lint` y `npm test` (pruebas de reglas de pago, asistencia, firma, roles,
  validaciones, exportación, respaldo y consultas sobre SQLite en memoria).

## Pendiente
- Probar en un teléfono Android real la cámara, el GPS y compartir el PDF.

## Cómo empezar
```bash
npm install
npx expo start            # teléfono con Expo Go / build de desarrollo
npx expo start --web --port 8086   # vista rápida en el navegador
```
