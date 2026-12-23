# Plan de pruebas — JornalCheck

## Estrategia
| Nivel | Qué cubre | Cómo |
|---|---|---|
| Unitarias | Reglas y cálculos de `src/lib/` | `npm test` |
| Tipos | Todo el proyecto | `npx tsc --noEmit` |
| Datos | Migraciones y consultas | Instalación limpia y actualización sobre datos existentes |
| Manuales | Flujos en teléfono | Casos de abajo |
| Piloto | Uso real | Dos semanas con clientes |

Las pruebas unitarias cubren reglas de pago, asistencia, firma, roles, validaciones, exportación, respaldo (con fotos), intentos de acceso, recordatorios, tema y paginado; las de datos corren las consultas reales sobre SQLite en memoria (`node:sqlite`), incluidas las migraciones y la actualización desde la v6. Cada regla nueva suma la suya.

## Casos de la base
| ID | Pasos | Resultado esperado |
|---|---|---|
| CB-01 | Instalar y abrir por primera vez | Se crea la base y se ve la lista vacía |
| CB-02 | Guardar con un campo obligatorio vacío | Avisa qué falta y no guarda |
| CB-03 | Crear un registro y reiniciar la app | El registro sigue |
| CB-04 | Repetir CB-03 en modo avión | Funciona igual |
| CB-05 | Abrir el detalle y agregar un movimiento | El total se actualiza |

## Casos de la propuesta

### HU-01 Trabajadores y cuadrillas

**Pruebas unitarias sugeridas**
- Caso correcto: queda un registro por trabajador.
- Caso borde: No se marca dos veces el mismo día.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-01a | Con datos cargados, marco la asistencia de una cuadrilla | Queda un registro por trabajador |
| CP-01b | Forzar el caso borde | No se marca dos veces el mismo día |
| CP-01c | Cerrar y abrir la app después de CP-01a | El resultado se conserva |
| CP-01d | Repetir en modo avión | Funciona igual |

### HU-02 Asistencia con foto y ubicación

**Pruebas unitarias sugeridas**
- Caso correcto: se guardan foto, hora y coordenadas.
- Caso borde: Sin permiso se marca indicando que no hay ubicación.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-02a | Con datos cargados, marco con foto y permiso de ubicación | Se guardan foto, hora y coordenadas |
| CP-02b | Forzar el caso borde | Sin permiso se marca indicando que no hay ubicación |
| CP-02c | Cerrar y abrir la app después de CP-02a | El resultado se conserva |
| CP-02d | Repetir en modo avión | Funciona igual |

### HU-03 Horas extra

**Pruebas unitarias sugeridas**
- Caso correcto: se calculan con la tarifa configurada.
- Caso borde: Cambiar la tarifa no altera semanas cerradas.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-03a | Con datos cargados, cargo horas extra | Se calculan con la tarifa configurada |
| CP-03b | Forzar el caso borde | Cambiar la tarifa no altera semanas cerradas |
| CP-03c | Cerrar y abrir la app después de CP-03a | El resultado se conserva |
| CP-03d | Repetir en modo avión | Funciona igual |

### HU-04 Adelantos con firma

**Pruebas unitarias sugeridas**
- Caso correcto: el adelanto se descuenta del saldo.
- Caso borde: Sin firma no se guarda el adelanto.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-04a | Con datos cargados, el trabajador firma en pantalla | El adelanto se descuenta del saldo |
| CP-04b | Forzar el caso borde | Sin firma no se guarda el adelanto |
| CP-04c | Cerrar y abrir la app después de CP-04a | El resultado se conserva |
| CP-04d | Repetir en modo avión | Funciona igual |

### HU-05 Planilla semanal

**Pruebas unitarias sugeridas**
- Caso correcto: total es jornales más extras menos adelantos.
- Caso borde: Una semana cerrada no se edita.
- Datos vacíos o inválidos devuelven un error claro.

| ID | Pasos | Resultado esperado |
|---|---|---|
| CP-05a | Con datos cargados, cierro la semana | Total es jornales más extras menos adelantos |
| CP-05b | Forzar el caso borde | Una semana cerrada no se edita |
| CP-05c | Cerrar y abrir la app después de CP-05a | El resultado se conserva |
| CP-05d | Repetir en modo avión | Funciona igual |

## Permisos y errores
- [x] Denegar cada permiso y comprobar que hay alternativa o explicación (cámara: «Marcar sin foto»; ubicación: «sin ubicación»; avisos: mensaje).
- [x] Llenar 1.000 registros y revisar que las listas sigan fluidas (`consultas.test.ts`, Personal de a 50).
- [x] Actualizar desde la versión anterior sin perder datos (`migraciones.test.ts`).

## Lista antes de publicar
- [ ] Todos los casos en verde en un teléfono Android real (requiere teléfono).
- [x] Respaldo y restauración probados.
- [x] Textos revisados.

## Registro de ejecución
| Fecha | Versión | Teléfono | Casos fallidos | Notas |
|---|---|---|---|---|
| 23/12/2026 | 0.1.0 (web) | Navegador 412×915 y 820×1180, también sin conexión | Ninguno | Tema claro y oscuro; 0 errores en consola; `npm test` en verde |
