# Plan «calidad CrucePass» — JornalCheck

Lista corta de lo que faltaba al empezar (revisión de README, SPEC, BACKLOG, PANTALLAS, ESTADO e IMAGENES-CODEX).

## Acceso y cuentas
- [ ] Varias cuentas locales con rol (Contratista / Capataz) en SQLite con hash + sal, en lugar de un único usuario.
- [ ] Cuentas de demostración sembradas y fila «Acceso rápido de prueba» (`CuentasDemo`, solo `__DEV__`).
- [ ] Una cuenta sin datos para ver los estados vacíos.
- [ ] Cambio de contraseña, cierre de sesión y registro de un contratista nuevo.
- [ ] El contratista crea y da de baja capataces (Ajustes → Usuarios).
- [ ] Quitar los botones de Google/Facebook (no existen) y los `Alert.alert` (diálogos propios).
- [ ] docs/CREDENCIALES.md.

## Funcionalidades del SPEC que faltaban
- [ ] HU-01 Cuadrillas: alta, edición y borrado; trabajadores con cuadrilla y oficio; marcar por cuadrilla.
- [ ] HU-01 / RP-01 No marcar dos veces el mismo día: las marcas ya hechas se muestran bloqueadas y solo se corrigen con confirmación.
- [ ] HU-02 Asistencia con foto (cámara real en el teléfono, cámara del navegador en web) y ubicación GPS; sin permiso se marca «sin ubicación» (RP-02); sin cámara, alternativa manual marcada «sin foto».
- [ ] HU-03 Horas extra con la tarifa configurada; la tarifa queda guardada en la semana cerrada (RP-03).
- [ ] HU-04 Adelantos con firma dibujada con el dedo o el ratón; sin firma no se guarda (RP-04); ver la firma y anular un adelanto de semana abierta.
- [ ] HU-05 Planilla semanal: cerrar semana, PDF (imprimir/compartir) y CSV; semana cerrada no se edita (RP-05).
- [ ] Ficha del trabajador con sus marcas (foto y ubicación), adelantos y saldo.
- [ ] Editar y borrar obras.
- [ ] Respaldo y restauración de la base (archivo JSON).
- [ ] Datos de demostración realistas (obras, cuadrillas, trabajadores, asistencias, adelantos firmados y semanas cerradas).

## Interfaz (fórmula CrucePass)
- [ ] Componentes `src/components/ui`: Pantalla, EncabezadoApp, Hoja, Campo, BotonDegradado, AccesoRapido, IconoMarca, HojaApp, Dialogos, Aviso, Chips, Buscador, Aparece, Pulsa, ImagenFondo, ImagenAncha, CuentasDemo, TituloSeccion.
- [ ] Cabecera con imagen y degradado, hoja blanca encima, radios 24/18/999, sombras suaves.
- [ ] Barra inferior según el rol.

## Imágenes (Codex)
- [ ] Ícono, ícono adaptable, splash, favicon y marca del PDF (`assets/images/marca/`).
- [ ] Cabeceras de login, pie de login y cabecera de inicio (`assets/images/cabeceras/`).
- [ ] Catálogo de oficios (`assets/images/oficios/`), nuevos estados vacíos (`assets/images/vacios/`) e ilustraciones (`assets/images/ilustraciones/`).
- [ ] Catálogo central `src/ui/imagenes.ts`.

## Web
- [ ] La app abre y funciona en el navegador (expo-sqlite wasm + COOP/COEP), puerto 8086.
- [ ] Capturas 412×915 de todas las pantallas de cada rol.
