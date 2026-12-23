# Auditoría de JornalCheck (tercera vuelta)

Revisión hecha el 23/12/2026 leyendo el código de `app/` y `src/` y mirando capturas en el navegador a 412×915
(celular) y 820×1180 (tablet), con las tres cuentas de prueba (`contratista`, `capataz`, `nuevo`), comparada con
las capturas de CrucePass. JornalCheck no tiene backend: todo vive en SQLite en el teléfono, así que la seguridad
se revisa en la propia app (roles, contraseñas, intentos).

Gravedad: **alta** rompe un flujo o pierde datos; **media** se nota en el uso normal o deja una regla sin cumplir;
**baja** es un detalle.

| # | Área | Hallazgo | Gravedad | Arreglo |
|---|---|---|---|---|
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
