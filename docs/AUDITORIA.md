# Auditoría de JornalCheck (tercera vuelta)

Revisión hecha el 23/12/2026 leyendo el código de `app/` y `src/` y mirando capturas en el navegador a 412×915
(celular) y 820×1180 (tablet), con las tres cuentas de prueba (`contratista`, `capataz`, `nuevo`), comparada con
las capturas de CrucePass. JornalCheck no tiene backend: todo vive en SQLite en el teléfono, así que la seguridad
se revisa en la propia app (roles, contraseñas, intentos).

Gravedad: **alta** rompe un flujo o pierde datos; **media** se nota en el uso normal o deja una regla sin cumplir;
**baja** es un detalle.

| # | Área | Hallazgo | Gravedad | Arreglo (todos hechos en esta vuelta) |
|---|---|---|---|---|
| 0 | Navegación | Al cambiar una preferencia (tamaño del texto, avisos, tema) o guardar el perfil, la app volvía sola al Inicio: `SQLiteProvider` recibía un `onInit` nuevo en cada render, cerraba y reabría la base y la pila de pantallas se montaba otra vez. Encontrado al probar el tema oscuro. | alta | `onInit` estable con `useCallback` por empresa (`app/_layout.tsx`); verificado en web: Preferencias sigue abierta tras cambiar tema y texto. |
| 1 | Interfaz (todas las pantallas) | La cabecera de foto queda fija y el contenido sube por encima al desplazar: en Inicio los títulos de sección sin tarjeta («Asistencia de hoy», «Últimas marcas») pasan sobre el borde inferior de la foto y quedan ilegibles. En CrucePass la cabecera se desplaza con el contenido. | media | La cabecera pasa a ser parte del scroll (`Pantalla`): se va con el contenido, como en CrucePass; el pie fijo y la barra inferior siguen fijos. |
| 2 | Avisos | «Leído» y «borrado» se guardan en la fila del aviso, compartida por todos los usuarios de la empresa: si el capataz lee un aviso, al contratista también le aparece leído. | media | Migración v7: tabla `avisos_usuario (aviso_id, usuario_id, leido, borrado)`. Cada usuario tiene su propio estado; los avisos que el sistema da por resueltos (cuadrilla ya marcada) siguen leídos para todos. |
| 3 | Permisos por rol | El capataz ve en la campana los avisos «Semana por cerrar» que generó el contratista; al tocarlos va a `/planilla`, una ruta solo del contratista. | media | La lista y el contador de avisos filtran los tipos por rol (el capataz no recibe `semana`). |
| 4 | Respaldo | El respaldo no incluye las fotos de asistencia (solo su enlace): en el teléfono nuevo las marcas quedan con un enlace roto. | media | Respaldo v2: las fotos van dentro del JSON en base64 (hasta 1,5 MB cada una y 40 MB en total; lo que no entra se avisa). Al restaurar se escriben como archivos y se actualiza el enlace. Los respaldos v1 se siguen leyendo. |
| 5 | Preferencias | No hay tema oscuro; la pantalla de Preferencias lo declara «no disponible». | media | Tema Claro / Oscuro / Sistema con NativeWind (`darkMode: 'class'`, variantes `dark:` y paleta `noche` en `tailwind.config.js`), guardado por usuario y recordado en el teléfono. |
| 6 | Responsive (tablet) | Los formularios (Nuevo/Editar trabajador, Mi perfil, Ajustes, Adelanto, Registro) ocupan una sola columna de 960 px en tablet: campos larguísimos y mucho vacío. | media | En tablet se reparten en dos columnas con `Grilla` (datos a la izquierda, oficio/cuadrilla o avatar a la derecha). |
| 7 | Validaciones | Se pueden registrar dos trabajadores con el mismo carnet de identidad. | media | Al guardar se busca el carnet (sin espacios, sin mayúsculas) en otro trabajador y se muestra el error en el campo. |
| 8 | Seguridad | El acceso no limita los intentos: en un teléfono compartido se puede probar contraseñas sin fin. | media | Tras 5 contraseñas incorrectas seguidas el usuario queda bloqueado 60 s (se guarda en la base de cuentas, sobrevive a recargar). Un acceso correcto limpia el contador. |
| 9 | Validaciones | Se pueden crear dos obras o dos cuadrillas con el mismo nombre; luego no se distinguen en los chips. | baja | Se rechaza el nombre repetido (sin distinguir mayúsculas) con el error en el campo. |
| 10 | Accesibilidad | Los círculos de color del avatar se anuncian como «Color #B45309». | baja | Cada color tiene nombre («Ámbar oscuro», «Azul»…). |
| 11 | Consistencia | Sombras escritas a mano en Inicio (`atajos`, `favorito`) iguales al token `sombra`; color de descuento `#B91C1C` en línea en Adelantos. | baja | Se usa el token `sombra` y la clase `text-peligro`. |
| 12 | Rendimiento | No hay `FlatList`: las listas se pintan con `map` dentro del `ScrollView`. | baja | Sin cambio: todas las listas largas ya están acotadas en SQL (`LIMIT` en historial, avisos, adelantos y marcas) y una cuadrilla no pasa de decenas de personas; un `FlatList` dentro del scroll de `Pantalla` daría scroll anidado. |
| 13 | Pruebas | Faltan pruebas para el bloqueo por intentos, el estado de avisos por usuario, las fotos del respaldo, el tema y los nombres repetidos. | media | Pruebas nuevas en `src/db/__tests__` y `src/lib/__tests__` sobre SQLite en memoria. |
| 14 | Docs | README, ESTADO y PANTALLAS no mencionan el tema oscuro, el bloqueo de intentos ni las fotos en el respaldo. | baja | Se actualizan al final. |

## Lo que está bien (sin cambios)

- **Flujos por rol**: contratista (obras → cuadrillas → personal → asistencia → adelanto firmado → planilla → cierre
  y PDF), capataz (marcar con foto y ubicación, adelantos, personal en solo lectura) y cuenta vacía recorren de punta
  a punta sin botones muertos. Todas las pantallas con datos tienen estado de carga (esqueletos), vacío con
  ilustración y error con «Reintentar».
- **Bienvenida**: los tres pasos (asistencia, adelantos, planilla) se ven bien en celular y tablet; el último cambia
  «Siguiente» por «Empezar» (o «Listo» si se abre desde Ayuda) y oculta «Saltar».
- **Rutas protegidas**: `Stack.Protected` impide abrir planilla, obras, cuadrillas, altas, usuarios y respaldo sin
  el permiso `gestionar_personal`.
- **Contraseñas**: sal aleatoria + SHA-256; nunca se guardan en claro. Consultas siempre con parámetros `?`; los
  nombres de tabla y columna del respaldo se validan contra una lista y contra `PRAGMA table_info`.
- **Montos**: el jornal queda guardado en cada marca (un cambio de jornal no es retroactivo) y la planilla cerrada
  congela su detalle.
- **Accesibilidad**: todo lo tocable usa `Pulsa`/`Pressable` con `accessibilityRole` y etiqueta; botones de 44 px
  o más (los redondos son de 46 px); el texto escala con Preferencias.
- **Textos**: en tú, sin emojis; íconos vectoriales (Ionicons y FontAwesome 6 para las redes reales del login).

## Mejoras extra de esta vuelta

- **Recordatorios del teléfono** (pendiente de ESTADO.md): con `expo-notifications`, asistencia a las 9:00 y cierre
  de semana el viernes a las 17:00 (solo contratista), con interruptor en Preferencias que pide el permiso. En web
  no se ofrecen (no hay notificaciones programadas en el navegador).
- **Datos personales borrables** (SPEC 8 y PROPUESTA 9): consentimiento obligatorio al dar de alta, «Borrar sus
  datos personales» para un trabajador de baja con movimientos y borrar la cuenta de un capataz.
- **Listas de 1.000 registros**: Personal se pinta de a 50 con «Ver más»; prueba con 1.000 trabajadores.
- `app.json` con `userInterfaceStyle: automatic` y `expo-system-ui`, para que «Sistema» siga al teléfono.

## Cumplimiento de documentos

Cada ítem de ROADMAP, PLANNING, PLAN, SPEC, PROPUESTA, BACKLOG, PANTALLAS, PRUEBAS, ESTADO y PLAN-CRUCEPASS.
Estados: **hecho** (ya estaba), **hecho ahora** (en esta vuelta), **requiere teléfono** (necesita un Android real o
un APK, que genera el usuario), **requiere al usuario** (decisión, clientes reales o publicación).
«Web» quiere decir verificado en el navegador (react-native-web) con capturas a 412×915 y 820×1180.

### Reglas de negocio (SPEC 3, PROPUESTA 3)

| Ítem | Estado | Dónde / prueba |
|---|---|---|
| RB-01 Sin campos obligatorios no se guarda | hecho | `src/lib/validacion.ts`; `validacion.test.ts` «trabajador (RB-01)»; errores por campo en `Campo` |
| RB-02 Montos ≥ 0 en bolivianos | hecho | `leerMonto`/`validarMonto`; `validacion.test.ts` «montos (RB-02)» |
| RB-03 Fechas ISO guardadas, formato local mostrado | hecho | `src/lib/fechas.ts`, `format.ts`; `fechas.test.ts` |
| RB-04 Borrar o anular pide confirmación | hecho | `useDialogos().confirmar` en trabajador, obras, cuadrillas, adelantos, avisos (con «Deshacer»), capataces, respaldo |
| RB-05 Totales calculados desde los movimientos | hecho | `calcularPlanilla`, `calcularSemana`; `pago.test.ts`, `consultas.test.ts` «planilla» |
| RP-01 No se marca dos veces el mismo día | hecho | índice único `idx_asistencia_unica`, `asistencia.test.ts` «RP-01», `consultas.test.ts` «RP-01» |
| RP-02 Sin permiso se marca sin ubicación | hecho | `app/asistencia.tsx` (diálogo «Sin ubicación»); `asistencia.test.ts` «RP-02»; web: probado sin permiso |
| RP-03 Cambiar la tarifa no altera semanas cerradas | hecho | factor guardado en `planillas.factor`; `consultas.test.ts` «RP-03» |
| RP-04 Sin firma no se guarda el adelanto | hecho | `crearAdelanto` + `firmaValida`; `consultas.test.ts` «RP-04», `firma.test.ts` |
| RP-05 Una semana cerrada no se edita | hecho | `MENSAJE_CERRADA`; `consultas.test.ts` «RN-07», asistencia y adelantos bloqueados |

### Historias y criterios de aceptación (SPEC 4, PROPUESTA 4, PLANNING, PRUEBAS)

| Ítem | Estado | Dónde / prueba |
|---|---|---|
| HU-01 Flujo: marcar una cuadrilla deja un registro por trabajador | hecho | `guardarAsistencias`; `consultas.test.ts`, `extras.test.ts`; web: «Guardado correctamente. 6 marcas» |
| HU-01 Caso borde RP-01 | hecho | ver RP-01; las marcas hechas se ven bloqueadas con candado |
| HU-01 Persistencia | hecho | SQLite (`expo-sqlite`, OPFS en web); web: recargar conserva los datos |
| HU-01 Validación | hecho | `validarMarcado` (pide al menos un trabajador) |
| HU-02 Flujo: foto, hora y coordenadas | hecho | `asistencias(foto_uri, lat, lon, precision_m, hora)`; `consultas.test.ts` «HU-02 / RP-02» |
| HU-02 Caso borde RP-02 | hecho | ver RP-02 |
| HU-02 Persistencia y validación | hecho | foto pedida salvo «Marcar sin foto»; `asistencia.test.ts` |
| HU-02 Verificación con cámara y GPS reales | requiere teléfono | en web se probó con cámara y ubicación del navegador |
| HU-03 Flujo: horas extra con la tarifa configurada | hecho | `pagoDia`, factor en Ajustes; `pago.test.ts` «RN-03» |
| HU-03 Caso borde RP-03 / persistencia / validación | hecho | ver RP-03; `validarFactor` (entre 1 y 3) |
| HU-04 Flujo: la firma descuenta el adelanto del saldo | hecho | `consultas.test.ts` «adelantos con firma», ficha con saldo |
| HU-04 Caso borde RP-04 / persistencia / validación | hecho | ver RP-04; monto obligatorio y motivo del descuento |
| HU-05 Flujo: total = jornales + extras − adelantos | hecho | `pago.test.ts` «RN-05», `consultas.test.ts` «planilla» |
| HU-05 Caso borde RP-05 / persistencia / validación | hecho | ver RP-05; PDF y CSV en `exportar.test.ts` |
| Respaldo y restauración (SPEC 2, F4-T2) | hecho ahora | v2 con fotos; `respaldo.test.ts` (5 pruebas, incluidas fotos y v1) |
| Editar y borrar registros (F1-T4, F1-T5, F1-T6) | hecho | trabajador, obras, cuadrillas, adelantos; `consultas.test.ts` |

### Casos borde (SPEC 7)

| Ítem | Estado | Dónde / prueba |
|---|---|---|
| Base vacía en el primer uso | hecho | cuenta `nuevo` (empresa vacía), estados vacíos con ilustración en cada pantalla |
| Nombres repetidos | hecho ahora | carnet y obra sin repetir (`documentoRepetido`, `obraRepetida`), cuadrilla ya lo hacía; `consultas.test.ts` «datos repetidos» |
| Textos muy largos y caracteres especiales | hecho | `maxLength` en campos, `numberOfLines`; `exportar.test.ts` escapa HTML y CSV |
| Permiso de cámara, ubicación o avisos denegado | hecho ahora | «Marcar sin foto», «sin ubicación», y los recordatorios avisan si no hay permiso |
| La app se cierra en medio de un guardado | hecho | transacciones (`withTransactionAsync`); `respaldo.test.ts` «si algo falla al restaurar», `demo.test.ts` «siembra cortada» |
| Cambio de fecha o zona horaria | hecho | fechas locales con `hoyISO`/`rangoSemana`; `fechas.test.ts` cruza mes y año |

### Requisitos no funcionales (SPEC 8, PROPUESTA 7 y 9)

| Ítem | Estado | Dónde / prueba |
|---|---|---|
| Uso sin conexión | hecho | sin servidor; web: con la red cortada (`setOffline`) se marcó la asistencia y se guardó |
| Modo avión en un teléfono real | requiere teléfono | — |
| Textos en español, montos en bolivianos | hecho | `formatearMonto` («Bs 1.250,50») |
| Listas fluidas con 1.000 registros | hecho ahora | `paginar` (de a 50) en Personal; `listas.test.ts`, `consultas.test.ts` «1.000 trabajadores» |
| Botones de 44 puntos y buen contraste | hecho ahora | botones de 44–54 px (+`hitSlop` donde eran menores); `tema.test.ts` comprueba contraste AA en claro y oscuro |
| Datos personales mínimos y borrables | hecho ahora | `anonimizarTrabajador`, `borrarUsuario`; `consultas.test.ts`, `cuentas.test.ts` |
| Consentimiento antes de usar datos de terceros | hecho ahora | interruptor obligatorio al dar de alta (`consentimiento_en`, migración v8) |
| Acciones destructivas con confirmación | hecho | ver RB-04 |

### Pantallas (SPEC 5, PROPUESTA 5, PANTALLAS)

| Pantalla del documento | Estado | Ruta real |
|---|---|---|
| Lista principal / Alta / Detalle | hecho | `app/index.tsx` (Inicio), `app/trabajador.tsx` (alta y edición), `app/ficha/[id].tsx` |
| HU-01 Lista de la cuadrilla | hecho | `app/trabajadores.tsx`, `app/cuadrillas.tsx` |
| HU-02 Marcado con cámara | hecho | `app/asistencia.tsx` + `src/components/Camara.tsx` |
| HU-03 Ajuste de tarifa y carga | hecho | `app/ajustes.tsx` (factor) y horas en `app/asistencia.tsx` |
| HU-04 Firma y lista de adelantos | hecho | `app/adelanto.tsx`, `app/adelantos.tsx`, `src/components/Firma.tsx` |
| HU-05 Planilla y PDF | hecho | `app/planilla.tsx` (PDF con expo-print y CSV) |
| Elementos comunes (volver, botón abajo, cargando/vacío/error, confirmación) | hecho | `Pantalla` (pie fijo), `EncabezadoApp`, `Cargando`, `Aviso` |

### Tareas del BACKLOG y del PLANNING

| Tarea | Estado | Nota |
|---|---|---|
| F1-T1 Abrir la app en Expo Go | requiere teléfono | en web abre en `npx expo start --web --port 8086` |
| F1-T2 Probar en modo avión en el teléfono | requiere teléfono | en web, probado sin conexión |
| F1-T3 a F1-T6 Base, edición, borrado y sus pruebas | hecho | `migraciones.test.ts` (incluida actualización desde v6), `consultas.test.ts` |
| F1-T7 ESTADO.md y CHANGELOG | hecho ahora | actualizados en esta vuelta |
| F2-T1 a F2-T4, F2-T6 a F2-T9, F2-T11 a F2-T14 | hecho | ver historias HU-01 a HU-03 |
| F2-T5, F2-T10, F2-T15 Verificación manual en un teléfono | requiere teléfono | verificadas en web |
| F3-T1 a F3-T4, F3-T6 a F3-T9 | hecho | ver HU-04 y HU-05 |
| F3-T5, F3-T10 Verificación manual en un teléfono | requiere teléfono | verificadas en web |
| F4-T1 Datos de ejemplo y guía | hecho | `src/db/demo.ts`, `docs/CREDENCIALES.md`, Centro de ayuda |
| F4-T2 Respaldo y restauración | hecho ahora | incluye fotos |
| F4-T3 Generar el APK | requiere al usuario | `eas.json` y `npm run build:apk` listos; el APK lo genera el usuario |
| F4-T4, F4-T5, F4-T6 Piloto con clientes y sus correcciones | requiere al usuario | clientes reales; el registro de problemas ya existe (Ayuda → reportes) |
| F4-T7 Íconos, nombre, textos y capturas | hecho | `assets/images/marca/`, capturas en `docs/capturas/` |
| F4-T8 Release v1.0.0 y precio | requiere al usuario | publicar y acordar precio |
| Fase 0: entrevistas y precio (PLAN, ROADMAP) | requiere al usuario | — |
| Revisar textos, íconos y nombre en `app.json` (Lanzamiento) | hecho ahora | nombre, ícono, permisos, `userInterfaceStyle: automatic`, plugin de avisos |
| Pasar ideas pendientes a issues 1.1 | requiere al usuario | `docs/crear-issues.sh` necesita su cuenta de GitHub |

### PRUEBAS.md

| Ítem | Estado | Dónde |
|---|---|---|
| CB-01 a CB-05 | hecho | `demo.test.ts`, `migraciones.test.ts`, `consultas.test.ts`; web |
| CP-01a a CP-05c | hecho | pruebas de cada historia (arriba) y capturas web |
| CP-01d a CP-05d (modo avión) | hecho en web / requiere teléfono | web sin conexión; falta Android real |
| Denegar cada permiso | hecho ahora | web: cámara y ubicación denegadas tienen alternativa; avisos sin permiso avisan |
| Llenar 1.000 registros | hecho ahora | `consultas.test.ts` y paginado |
| Actualizar desde la versión anterior | hecho ahora | `migraciones.test.ts` «actualizar desde la versión anterior (v6)» |
| Todos los casos en un Android real | requiere teléfono | — |

### ESTADO.md y PLAN-CRUCEPASS.md (pendientes que tenían)

| Ítem | Estado | Dónde |
|---|---|---|
| Tema oscuro | hecho ahora | `tailwind.config.js` (`noche`), `src/ui/tema.ts`, Preferencias |
| Notificaciones del sistema (expo-notifications) | hecho ahora | `src/lib/notificaciones.ts`, `recordatorios.ts` (+ prueba); probar en teléfono |
| El respaldo no incluye las fotos | hecho ahora | respaldo v2 |
| Probar cámara, GPS, firma y PDF en un Android real | requiere teléfono | — |

### Pendientes de la coordinación (esta vuelta)

| Ítem | Estado | Dónde |
|---|---|---|
| Formularios en 2 columnas en tablet | hecho ahora | trabajador, perfil, ajustes, adelanto, registro (`Grilla`) |
| Pasos 2 y 3 de la bienvenida | hecho (revisados) | se ven bien en celular y tablet; sin cambios |
| Fotos en el respaldo | hecho ahora | ver arriba |
| Títulos que pasan sobre la cabecera en Inicio | hecho ahora | la cabecera se desplaza con el contenido |
| Avisos «leído» por usuario | hecho ahora | migración v7, `extras.test.ts` «avisos por usuario» |
| Tema oscuro | hecho ahora | ver arriba |
