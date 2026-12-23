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
- **Segunda vuelta CrucePass** (migración v6 de empresa y v2 de cuentas, `src/db/extras.ts`):
  - **Avisos** (`app/notificaciones.tsx`): semana por cerrar, semana anterior sin cerrar, adelantos y descuentos
    de los últimos 7 días, cuadrillas sin marcar hoy y cambios de estado de los reportes. Leídos/no leídos,
    marcar todos, deslizar para leer o borrar con «Deshacer», globito en la campana del Inicio. Son avisos
    dentro de la app (no hay notificaciones del sistema: expo-notifications no está instalado).
  - **Estadísticas** (`app/estadisticas.tsx`): semana / 14 / 30 días, contadores animados, barras por día,
    dona de costo por obra (solo contratista), horas extra de 6 semanas y ranking de jornales.
  - **Historial** (`app/historial.tsx`): asistencias, adelantos y descuentos juntos, chips, buscador, orden,
    agrupado por fecha y compartir en CSV.
  - **Favoritos** (`app/favoritos.tsx`, estrella en la ficha, fila en el Inicio).
  - **Centro de ayuda** (`app/ayuda.tsx`): preguntas en acordeón, reportes de problemas con estado
    (abierto, en revisión, resuelto; el contratista responde), redes y términos (`app/legal.tsx`).
  - **Mi perfil** (`app/perfil.tsx`: foto con la cámara o color, nombre, contraseña) y **Preferencias**
    (`app/preferencias.tsx`: qué avisos recibir y tamaño del texto para toda la app).
  - **Bienvenida** de 3 pasos la primera vez (`app/bienvenida.tsx`), repetible desde Ayuda.
  - Animaciones: entrada escalonada, escala al tocar, contadores, esqueletos con brillo, hoja inferior con
    resorte, toast con «Deshacer», fundido entre pestañas, gráficos que crecen; todas respetan «reducir movimiento».

- **Tercera vuelta** (migraciones v7 y v8 de empresa; ver [AUDITORIA.md](AUDITORIA.md)):
  - **Tema oscuro** Claro / Oscuro / Sistema (NativeWind `darkMode: 'class'`, variantes `dark:` y paleta `noche`;
    `src/ui/tema.ts` para estilos en línea), guardado por usuario y recordado en el teléfono.
  - La cabecera se desplaza con el contenido (como CrucePass) y cambiar una preferencia ya no devuelve al Inicio.
  - Avisos con «leído» y «borrado» por usuario; el capataz no ve los de cierre de semana.
  - **Recordatorios del teléfono** con expo-notifications (asistencia 9:00, cierre viernes 17:00), con permiso.
  - **Respaldo v2** con las fotos de asistencia en base64 (tope 1,5 MB por foto y 40 MB en total).
  - Límite de 5 intentos de acceso (60 s de espera), carnet y obra sin repetir, consentimiento al dar de alta,
    borrar datos personales de un trabajador de baja y borrar la cuenta de un capataz.
  - Formularios en dos columnas en tablet (trabajador, perfil, ajustes, adelanto, registro); Personal de a 50.

## Verificación
- `npx tsc --noEmit`, `npx expo lint` y `npm test` (pruebas de reglas de pago, asistencia, firma, roles,
  validaciones, exportación, respaldo con fotos, intentos de acceso, recordatorios, tema y consultas y
  migraciones sobre SQLite en memoria).
- Capturas en el navegador a 412×915 y 820×1180 en tema claro y oscuro, y una marca de asistencia hecha con la
  red cortada.

## Pendiente
- Probar en un teléfono Android real la cámara, el GPS, la firma, compartir el PDF y los recordatorios
  (expo-notifications y expo-system-ui piden un build nuevo: el APK lo genera el usuario).
- Piloto con clientes y publicación (decisión del usuario).

## Cómo empezar
```bash
npm install
npx expo start            # teléfono con Expo Go / build de desarrollo
npx expo start --web --port 8086   # vista rápida en el navegador
```
