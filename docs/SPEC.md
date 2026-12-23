# Especificación — JornalCheck

> Documento vivo. Si una decisión cambia, se actualiza aquí primero y después en el código.

## 1. Resumen

**Propuesta de valor:** Asistencia con foto y ubicación, adelantos firmados y planilla semanal.

**Cliente objetivo:** Contratistas y agroempresas. **Usuario principal:** contratista.

**Problema (por validar con entrevistas):** hoy se resuelve con cuaderno, planillas o mensajes sueltos, y cuesta:
- Marcar por grupo.
- Evitar asistencias falsas.
- Pagar lo trabajado.
- Dejar constancia del dinero.
- Pagar el sábado sin errores.

**Métricas de éxito**
- Cargar un registro nuevo en menos de 1 minuto.
- Encontrar un registro existente en menos de 10 segundos.
- Al menos un cliente del piloto acepta pagar después de dos semanas de uso.

## 2. Alcance

### Ya programado
- Lista principal: ver registros y abrir uno.
- Alta: cargar un registro nuevo con validación.
- Detalle: ver el registro, sus movimientos y el total.

### Incluido en la 1.0
- Editar y borrar registros.
- Trabajadores y cuadrillas.
- Asistencia con foto y ubicación.
- Horas extra.
- Adelantos con firma.
- Planilla semanal.
- Respaldo y restauración de la base.

### Fuera de la 1.0
- Facturación fiscal.
- Cobros o pagos en línea dentro de la app.
- Publicación en App Store.
- Varios negocios en una misma instalación.

## 3. Reglas de negocio

### Generales
- **RB-01** Ningún registro se guarda sin sus campos obligatorios.
- **RB-02** Los montos son números mayores o iguales a cero, en bolivianos.
- **RB-03** Las fechas se guardan en formato ISO y se muestran en formato local.
- **RB-04** Toda acción que borra o anula pide confirmación.
- **RB-05** Los totales y saldos se calculan desde los movimientos; no se escriben a mano.

### De la propuesta
- **RP-01** No se marca dos veces el mismo día.
- **RP-02** Sin permiso se marca indicando que no hay ubicación.
- **RP-03** Cambiar la tarifa no altera semanas cerradas.
- **RP-04** Sin firma no se guarda el adelanto.
- **RP-05** Una semana cerrada no se edita.

## 4. Historias de usuario y criterios de aceptación

Formato: **Dado** un contexto, **Cuando** el usuario hace algo, **Entonces** pasa algo verificable.

### HU-01 — Trabajadores y cuadrillas

**Como** contratista **quiero** trabajadores y cuadrillas **para** marcar por grupo.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando marco la asistencia de una cuadrilla, entonces queda un registro por trabajador.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-01, entonces la app lo impide o lo avisa: «No se marca dos veces el mismo día».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-02 — Asistencia con foto y ubicación

**Como** contratista **quiero** asistencia con foto y ubicación **para** evitar asistencias falsas.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando marco con foto y permiso de ubicación, entonces se guardan foto, hora y coordenadas.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-02, entonces la app lo impide o lo avisa: «Sin permiso se marca indicando que no hay ubicación».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-03 — Horas extra

**Como** contratista **quiero** horas extra **para** pagar lo trabajado.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando cargo horas extra, entonces se calculan con la tarifa configurada.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-03, entonces la app lo impide o lo avisa: «Cambiar la tarifa no altera semanas cerradas».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-04 — Adelantos con firma

**Como** contratista **quiero** adelantos con firma **para** dejar constancia del dinero.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando el trabajador firma en pantalla, entonces el adelanto se descuenta del saldo.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-04, entonces la app lo impide o lo avisa: «Sin firma no se guarda el adelanto».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

### HU-05 — Planilla semanal

**Como** contratista **quiero** planilla semanal **para** pagar el sábado sin errores.

**Fase:** ver [PLANNING.md](PLANNING.md). **Funciona sin conexión.**

- [x] **Flujo principal:** Dado que la app tiene datos cargados, cuando cierro la semana, entonces total es jornales más extras menos adelantos.
- [x] **Caso borde:** Dado el mismo contexto, cuando se intenta lo contrario de la regla RP-05, entonces la app lo impide o lo avisa: «Una semana cerrada no se edita».
- [x] **Persistencia:** Dado que terminé la acción, cuando cierro y abro la app, entonces el resultado sigue ahí.
- [x] **Validación:** Dado un dato obligatorio vacío, cuando intento guardar, entonces veo qué falta y no se guarda nada.

## 5. Pantallas y navegación
- `app/index.tsx` — Inicio (resumen; antes «Lista principal»).
- `app/trabajador.tsx` — Alta y edición de un trabajador (antes `app/nuevo.tsx`).
- `app/ficha/[id].tsx` — Ficha del trabajador (antes `app/detalle/[id].tsx`).
- HU-01: Lista de la cuadrilla → `app/trabajadores.tsx` y `app/cuadrillas.tsx`.
- HU-02: Marcado con cámara → `app/asistencia.tsx`.
- HU-03: Ajuste de tarifa y carga → `app/ajustes.tsx` (factor) y horas en `app/asistencia.tsx`.
- HU-04: Firma y lista de adelantos → `app/adelanto.tsx` y `app/adelantos.tsx`.
- HU-05: Planilla y PDF → `app/planilla.tsx`.

Detalle en [PANTALLAS.md](PANTALLAS.md).

## 6. Modelo de datos
Tablas actuales (migración v8): `obras`, `cuadrillas`, `trabajadores`, `asistencias`, `adelantos`, `planillas`, `planilla_detalle`, `favoritos`, `reportes`, `avisos`, `avisos_usuario`, `ajustes`; y en la base de cuentas `usuarios`, `sesion`, `preferencias`. Cambios previstos y SQL en [DATOS.md](DATOS.md).

## 7. Casos borde a contemplar
- Base vacía en el primer uso.
- Nombres repetidos, textos muy largos y caracteres especiales.
- Permiso de cámara, ubicación o avisos denegado.
- La app se cierra en medio de un guardado.
- Cambio de fecha o zona horaria del teléfono.
- No se marca dos veces el mismo día.
- Sin permiso se marca indicando que no hay ubicación.
- Cambiar la tarifa no altera semanas cerradas.
- Sin firma no se guarda el adelanto.
- Una semana cerrada no se edita.

## 8. Requisitos no funcionales
- [x] Uso sin conexión en todo lo que no dependa de un servidor.
- [x] Textos en español.
- [x] Listas fluidas con 1.000 registros (Personal se pinta de a 50; prueba con 1.000 trabajadores).
- [x] Botones táctiles de al menos 44 puntos y buen contraste (contraste AA probado en tema claro y oscuro).
- [x] Datos personales mínimos y borrables (consentimiento al dar de alta, «Borrar sus datos personales», borrar cuenta de capataz).

### Capacidades que usa
| Módulo | Para qué |
|---|---|
| expo-sqlite | Datos locales |
| expo-print | Generar PDF |
| expo-sharing | Compartir archivos |
| expo-camera | Fotos y lectura de códigos |
| expo-location | Ubicación con permiso |
| react-native-svg | Captura de firma |

## 9. Riesgos y mitigaciones
| Riesgo | Mitigación |
|---|---|
| El problema no es lo bastante importante | Entrevistar antes de construir |
| Cargar datos a mano cansa | Medir el tiempo de carga en el piloto |
| Se pierde o daña el teléfono | Respaldo y restauración |
| Permiso denegado | Alternativa manual en cada función |

## 10. Criterios para lanzar la 1.0.0
- [x] Todas las historias aceptadas (pruebas automáticas y verificación en web; ver [AUDITORIA.md](AUDITORIA.md)).
- [x] `npx tsc --noEmit` y `npm test` sin errores.
- [ ] APK probado en un teléfono limpio y en modo avión (requiere teléfono; el APK lo genera el usuario).
- [x] Respaldo y restauración probados (`respaldo.test.ts`, con fotos).
- [ ] Piloto de dos semanas sin errores que impidan trabajar (requiere clientes reales).

## 11. Glosario
- **obras**: tabla con nombre, direccion.
- **trabajadores**: tabla con nombre, telefono, jornal diario.
- **asistencias**: tabla con trabajador id, obra id, fecha, horas, estado.
- **adelantos**: tabla con trabajador id, monto, fecha, nota.
- **planillas**: tabla con desde, hasta, total.

## 12. Mensajes estándar
| Situación | Mensaje |
|---|---|
| Guardado | Guardado correctamente. |
| Error al guardar | No se pudo guardar. Intenta de nuevo. |
| Campo vacío | Completa este campo. |
| Lista vacía | Todavía no hay registros. |
| Confirmar borrado | ¿Seguro que quieres borrarlo? Esta acción no se puede deshacer. |
| RP-01 | No se marca dos veces el mismo día. |
| RP-02 | Sin permiso se marca indicando que no hay ubicación. |
| RP-03 | Cambiar la tarifa no altera semanas cerradas. |
| RP-04 | Sin firma no se guarda el adelanto. |
| RP-05 | Una semana cerrada no se edita. |

## 13. Trazabilidad
| Historia | Regla | Pantalla | Datos |
|---|---|---|---|
| HU-01 | RP-01 | Lista de la cuadrilla | cuadrillas(nombre), trabajadores(cuadrilla_id, jornal) |
| HU-02 | RP-02 | Marcado con cámara | asistencias(foto_uri, lat, lon, hora) |
| HU-03 | RP-03 | Ajuste de tarifa y carga | extras(asistencia_id, horas, tarifa) |
| HU-04 | RP-04 | Firma y lista de adelantos | adelantos(trabajador_id, monto, firma_uri) |
| HU-05 | RP-05 | Planilla y PDF | planillas(desde, hasta, cerrada_en) |

## 14. Documentos relacionados
[PROPUESTA.md](PROPUESTA.md) · [PLANNING.md](PLANNING.md) · [ROADMAP.md](ROADMAP.md) · [BACKLOG.md](BACKLOG.md) · [DATOS.md](DATOS.md) · [PANTALLAS.md](PANTALLAS.md) · [PRUEBAS.md](PRUEBAS.md) · [ARQUITECTURA.md](ARQUITECTURA.md)
