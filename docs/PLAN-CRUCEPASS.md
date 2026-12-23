# Plan «calidad CrucePass» — JornalCheck

Lista corta de lo que faltaba al empezar (revisión de README, SPEC, BACKLOG, PANTALLAS, ESTADO e IMAGENES-CODEX).

## Acceso y cuentas
- [x] Varias cuentas locales con rol (Contratista / Capataz) en SQLite con hash + sal, en lugar de un único usuario.
- [x] Cuentas de demostración sembradas y fila «Acceso rápido de prueba» (`CuentasDemo`, solo `__DEV__`).
- [x] Una cuenta sin datos para ver los estados vacíos.
- [x] Cambio de contraseña, cierre de sesión y registro de un contratista nuevo.
- [x] El contratista crea y da de baja capataces (Ajustes → Usuarios).
- [x] Quitar los botones de Google/Facebook (no existen) y los `Alert.alert` (diálogos propios).
- [x] docs/CREDENCIALES.md.

## Funcionalidades del SPEC que faltaban
- [x] HU-01 Cuadrillas: alta, edición y borrado; trabajadores con cuadrilla y oficio; marcar por cuadrilla.
- [x] HU-01 / RP-01 No marcar dos veces el mismo día: las marcas ya hechas se muestran bloqueadas y solo se corrigen con confirmación.
- [x] HU-02 Asistencia con foto (cámara real en el teléfono, cámara del navegador en web) y ubicación GPS; sin permiso se marca «sin ubicación» (RP-02); sin cámara, alternativa manual marcada «sin foto».
- [x] HU-03 Horas extra con la tarifa configurada; la tarifa queda guardada en la semana cerrada (RP-03).
- [x] HU-04 Adelantos con firma dibujada con el dedo o el ratón; sin firma no se guarda (RP-04); ver la firma y anular un adelanto de semana abierta.
- [x] HU-05 Planilla semanal: cerrar semana, PDF (imprimir/compartir) y CSV; semana cerrada no se edita (RP-05).
- [x] Ficha del trabajador con sus marcas (foto y ubicación), adelantos y saldo.
- [x] Editar y borrar obras.
- [x] Respaldo y restauración de la base (archivo JSON).
- [x] Datos de demostración realistas (obras, cuadrillas, trabajadores, asistencias, adelantos firmados y semanas cerradas).

## Interfaz (fórmula CrucePass)
- [x] Componentes `src/components/ui`: Pantalla, EncabezadoApp, Hoja, Campo, BotonDegradado, AccesoRapido, IconoMarca, HojaApp, Dialogos, Aviso, Chips, Buscador, Aparece, Pulsa, ImagenFondo, ImagenAncha, CuentasDemo, TituloSeccion.
- [x] Cabecera con imagen y degradado, hoja blanca encima, radios 24/18/999, sombras suaves.
- [x] Barra inferior según el rol.

## Imágenes (Codex)
- [x] Ícono, ícono adaptable, splash, favicon y marca del PDF (`assets/images/marca/`).
- [x] Cabeceras de login, pie de login y cabecera de inicio (`assets/images/cabeceras/`).
- [x] Catálogo de oficios (`assets/images/oficios/`), nuevos estados vacíos (`assets/images/vacios/`) e ilustraciones (`assets/images/ilustraciones/`).
- [x] Catálogo central `src/ui/imagenes.ts`.

## Web
- [x] La app abre y funciona en el navegador (expo-sqlite wasm + COOP/COEP), puerto 8086.
- [x] Capturas 412×915 de todas las pantallas de cada rol.

## Tercera vuelta
- [x] Tema oscuro (Claro / Oscuro / Sistema) y tamaño de texto en Preferencias.
- [x] Cabecera que se desplaza con el contenido, como CrucePass.
- [x] Avisos por usuario, recordatorios del teléfono, límite de intentos y datos personales borrables.
- [x] Formularios en dos columnas en tablet.

## Pendiente (honesto)
- Probar cámara, GPS, firma y compartir PDF en un teléfono Android real (en web se probó con cámara y ubicación simuladas del navegador).
- ~~El respaldo no incluye las fotos de asistencia~~: hecho en la tercera vuelta (respaldo v2 con fotos en base64).
