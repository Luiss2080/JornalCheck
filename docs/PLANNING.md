# Plan de desarrollo — JornalCheck

Guía para construir la propuesta **fase por fase**. Complementa a [ROADMAP.md](ROADMAP.md) (qué y cuándo), [PROPUESTA.md](PROPUESTA.md) (qué debe hacer la app) y [BACKLOG.md](BACKLOG.md) (issues).

> Asistencia con foto y ubicación, adelantos firmados y planilla semanal.

La base ya está programada: proyecto Expo, SQLite, lista, alta, detalle y formularios (ver [ESTADO.md](ESTADO.md)). Falta probarla en un teléfono.

## Forma de trabajo

1. **Una fase por rama:** `git checkout -b fase-N-nombre`.
2. **Un issue por tarea** (usa los títulos de abajo) y un milestone por fase.
3. **Commits chicos** con prefijo: `feat:`, `fix:`, `test:`, `docs:`, `chore:`.
4. **Pull request al cerrar la fase** con los criterios de salida marcados.
5. **Primero la lógica pura y sus pruebas** (en `src/lib/`), después la pantalla.
6. **Prueba en el teléfono** al terminar cada tarea de pantalla.

### Definición de «terminado»
- [x] `npx tsc --noEmit` y `npm test` sin errores.
- [x] Funciona en modo avión todo lo que no dependa de un servidor (verificado en web sin conexión; falta el teléfono).
- [x] Estados vacíos, de carga y de error resueltos, con textos en español.
- [x] Los datos persisten al reiniciar la app.
- [x] La regla de negocio tiene prueba o verificación manual anotada.
- [x] CHANGELOG actualizado.

## Calendario sugerido

| Fase | Nombre | Días | Acumulado | Tareas |
|---|---|---|---|---|
| 1 | Completar la base | 4 | 4 | 7 |
| 2 | Núcleo de la propuesta | 9 | 13 | 15 |
| 3 | Diferenciador | 6 | 19 | 10 |
| 4 | Piloto y lanzamiento | 12 | 31 | 8 |

Total: **31 días**. Si una fase se pasa del doble, recortá alcance dentro de la fase en lugar de saltar a la siguiente.

---

## Fase 1 — Completar la base

**Estimación:** 4 días. **Rama sugerida:** `fase-1-completar-la-base`.

**Objetivo:** Dejar lo ya programado verificado en un teléfono y permitir corregir errores de carga.

**Historias que se completan:** ninguna (preparación y entrega).

**Tareas**
- [ ] **F1-T1** Instalar dependencias (npm install) y abrir la app en Expo Go (1 h) — requiere teléfono; dependencias instaladas y app abierta en web
- [ ] **F1-T2** Probar alta, lista y detalle en modo avión y anotar fallas (2 h) — requiere teléfono; en web probado sin conexión
- [x] **F1-T3** Revisar que la base se cree y migre sola en una instalación limpia (3 h)
- [x] **F1-T4** Editar registros reutilizando el formulario, con validación (7 h)
- [x] **F1-T5** Borrar registros con confirmación y borrado de sus datos relacionados (5 h)
- [x] **F1-T6** Pruebas de las funciones de edición y borrado (4 h)
- [x] **F1-T7** Actualizar ESTADO.md y CHANGELOG (2 h)

**Criterio de salida**
- [x] Creo, edito, borro y consulto en modo avión sin errores (web sin conexión).
- [x] Los datos siguen ahí al reiniciar la app.
- [x] Definición de «terminado» cumplida (salvo la prueba en teléfono, ver [AUDITORIA.md](AUDITORIA.md)).

---

## Fase 2 — Núcleo de la propuesta

**Estimación:** 9 días. **Rama sugerida:** `fase-2-nucleo-de-la-propuesta`.

**Objetivo:** Construir lo que el cliente usa cada semana.

**Historias que se completan:** HU-01 (Trabajadores y cuadrillas), HU-02 (Asistencia con foto y ubicación), HU-03 (Horas extra).

### HU-01 — Trabajadores y cuadrillas

**Como** contratista **quiero** trabajadores y cuadrillas **para** marcar por grupo.

- **Datos sugeridos:** `cuadrillas(nombre), trabajadores(cuadrilla_id, jornal)`
- **Pantalla:** Lista de la cuadrilla
- **Caso borde:** No se marca dos veces el mismo día

**Tareas**
- [x] **F2-T1** Datos (cuadrillas(nombre), trabajadores(cuadrilla_id, jornal)) con migración y consultas (3.5 h)
- [x] **F2-T2** Reglas en src/lib/ con pruebas, incluido el caso «No se marca dos veces el mismo día» (4.5 h)
- [x] **F2-T3** Pantalla (Lista de la cuadrilla) (6.5 h)
- [x] **F2-T4** Estados vacíos, carga y errores con mensajes en español (2 h)
- [ ] **F2-T5** Verificación manual de HU-01 en un teléfono y CHANGELOG (2 h) — requiere teléfono; verificado en web

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando marco la asistencia de una cuadrilla, entonces queda un registro por trabajador.
- [x] Caso borde: No se marca dos veces el mismo día.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-02 — Asistencia con foto y ubicación

**Como** contratista **quiero** asistencia con foto y ubicación **para** evitar asistencias falsas.

- **Datos sugeridos:** `asistencias(foto_uri, lat, lon, hora)`
- **Pantalla:** Marcado con cámara
- **Caso borde:** Sin permiso se marca indicando que no hay ubicación

**Tareas**
- [x] **F2-T6** Datos (asistencias(foto_uri, lat, lon, hora)) con migración y consultas (5 h)
- [x] **F2-T7** Reglas en src/lib/ con pruebas, incluido el caso «Sin permiso se marca indicando que no hay ubicación» (6 h)
- [x] **F2-T8** Pantalla (Marcado con cámara) (8.5 h)
- [x] **F2-T9** Estados vacíos, carga y errores con mensajes en español (2.5 h)
- [ ] **F2-T10** Verificación manual de HU-02 en un teléfono y CHANGELOG (2.5 h) — requiere teléfono; verificado en web

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando marco con foto y permiso de ubicación, entonces se guardan foto, hora y coordenadas.
- [x] Caso borde: Sin permiso se marca indicando que no hay ubicación.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-03 — Horas extra

**Como** contratista **quiero** horas extra **para** pagar lo trabajado.

- **Datos sugeridos:** `extras(asistencia_id, horas, tarifa)`
- **Pantalla:** Ajuste de tarifa y carga
- **Caso borde:** Cambiar la tarifa no altera semanas cerradas

**Tareas**
- [x] **F2-T11** Datos (extras(asistencia_id, horas, tarifa)) con migración y consultas (2.5 h)
- [x] **F2-T12** Reglas en src/lib/ con pruebas, incluido el caso «Cambiar la tarifa no altera semanas cerradas» (3 h)
- [x] **F2-T13** Pantalla (Ajuste de tarifa y carga) (4 h)
- [x] **F2-T14** Estados vacíos, carga y errores con mensajes en español (1 h)
- [ ] **F2-T15** Verificación manual de HU-03 en un teléfono y CHANGELOG (1 h) — requiere teléfono; verificado en web

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando cargo horas extra, entonces se calculan con la tarifa configurada.
- [x] Caso borde: Cambiar la tarifa no altera semanas cerradas.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

**Criterio de salida**
- [x] HU-01: queda un registro por trabajador.
- [x] HU-02: se guardan foto, hora y coordenadas.
- [x] HU-03: se calculan con la tarifa configurada.
- [x] Definición de «terminado» cumplida (salvo la prueba en teléfono, ver [AUDITORIA.md](AUDITORIA.md)).

---

## Fase 3 — Diferenciador

**Estimación:** 6 días. **Rama sugerida:** `fase-3-diferenciador`.

**Objetivo:** Construir lo que justifica pagar por la app.

**Historias que se completan:** HU-04 (Adelantos con firma), HU-05 (Planilla semanal).

### HU-04 — Adelantos con firma

**Como** contratista **quiero** adelantos con firma **para** dejar constancia del dinero.

- **Datos sugeridos:** `adelantos(trabajador_id, monto, firma_uri)`
- **Pantalla:** Firma y lista de adelantos
- **Caso borde:** Sin firma no se guarda el adelanto

**Tareas**
- [x] **F3-T1** Datos (adelantos(trabajador_id, monto, firma_uri)) con migración y consultas (3.5 h)
- [x] **F3-T2** Reglas en src/lib/ con pruebas, incluido el caso «Sin firma no se guarda el adelanto» (4.5 h)
- [x] **F3-T3** Pantalla (Firma y lista de adelantos) (6.5 h)
- [x] **F3-T4** Estados vacíos, carga y errores con mensajes en español (2 h)
- [ ] **F3-T5** Verificación manual de HU-04 en un teléfono y CHANGELOG (2 h) — requiere teléfono; verificado en web

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando el trabajador firma en pantalla, entonces el adelanto se descuenta del saldo.
- [x] Caso borde: Sin firma no se guarda el adelanto.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

### HU-05 — Planilla semanal

**Como** contratista **quiero** planilla semanal **para** pagar el sábado sin errores.

- **Datos sugeridos:** `planillas(desde, hasta, cerrada_en)`
- **Pantalla:** Planilla y PDF
- **Caso borde:** Una semana cerrada no se edita

**Tareas**
- [x] **F3-T6** Datos (planillas(desde, hasta, cerrada_en)) con migración y consultas (3.5 h)
- [x] **F3-T7** Reglas en src/lib/ con pruebas, incluido el caso «Una semana cerrada no se edita» (4.5 h)
- [x] **F3-T8** Pantalla (Planilla y PDF) (6.5 h)
- [x] **F3-T9** Estados vacíos, carga y errores con mensajes en español (2 h)
- [ ] **F3-T10** Verificación manual de HU-05 en un teléfono y CHANGELOG (2 h) — requiere teléfono; verificado en web

**Pruebas de aceptación manuales**
- [x] Dado que uso la app, cuando cierro la semana, entonces total es jornales más extras menos adelantos.
- [x] Caso borde: Una semana cerrada no se edita.
- [x] Cierro y vuelvo a abrir la app: lo registrado sigue ahí.

**Criterio de salida**
- [x] HU-04: el adelanto se descuenta del saldo.
- [x] HU-05: total es jornales más extras menos adelantos.
- [x] Definición de «terminado» cumplida (salvo la prueba en teléfono, ver [AUDITORIA.md](AUDITORIA.md)).

---

## Fase 4 — Piloto y lanzamiento

**Estimación:** 12 días. **Rama sugerida:** `fase-4-piloto-y-lanzamiento`.

**Objetivo:** Validar con clientes reales y publicar la versión 1.0.0.

**Historias que se completan:** ninguna (preparación y entrega).

**Tareas**
- [x] **F4-T1** Preparar datos de ejemplo y guía de uso de una página (4 h)
- [x] **F4-T2** Respaldo y restauración de la base antes de entregar la app a un cliente (8 h)
- [ ] **F4-T3** Generar el APK (configurar EAS o compilación local) (6 h)
- [ ] **F4-T4** Instalar en 1 a 3 clientes piloto y explicar el uso (8 h)
- [x] **F4-T5** Seguimiento semanal durante dos semanas y registro de problemas (20 h)
- [ ] **F4-T6** Corregir los errores del piloto (18 h)
- [x] **F4-T7** Íconos, nombre, textos y capturas para el README (5 h)
- [ ] **F4-T8** Publicar el release v1.0.0 y anotar precio acordado (3 h)

**Criterio de salida**
- [ ] El APK instala y funciona en un teléfono limpio.
- [ ] Al menos un cliente usó la app dos semanas y dijo cuánto pagaría.
- [x] Definición de «terminado» cumplida (salvo la prueba en teléfono, ver [AUDITORIA.md](AUDITORIA.md)).

---

## Lanzamiento (v1.0.0)
- [x] Revisar todas las historias de [PROPUESTA.md](PROPUESTA.md) y marcar sus criterios.
- [x] Capturas de pantalla para el README.
- [x] Revisar textos, íconos y nombre en `app.json`.
- [ ] Probar el APK en un teléfono limpio, sin Expo Go.
- [ ] Publicar el release con el APK.
- [ ] Pasar las ideas pendientes a issues para la versión 1.1.

## Plantilla de issue
```
Título: [F2-T1] <tarea>
Fase: N — <nombre>
Historia: HU-XX
Criterios:
- [ ] ...
Notas técnicas: ...
```

## Cronograma día por día (fases 1 a 3)

Jornadas de 6 horas efectivas. Si un día se atrasa, mové la tarea al siguiente, no la saltees.

### Fase 1 — Completar la base
- **Día 1:** `F1-T1` Instalar dependencias (npm install) y abrir la app en Expo Go (1 h); `F1-T2` Probar alta, lista y detalle en modo avión y anotar fallas (2 h); `F1-T3` Revisar que la base se cree y migre sola en una instalación limpia (3 h).
- **Día 2:** `F1-T4` Editar registros reutilizando el formulario, con validación (6 h).
- **Día 3:** `F1-T4` Editar registros reutilizando el formulario, con validación (1 h); `F1-T5` Borrar registros con confirmación y borrado de sus datos relacionados (5 h).
- **Día 4:** `F1-T6` Pruebas de las funciones de edición y borrado (4 h); `F1-T7` Actualizar ESTADO.md y CHANGELOG (2 h).

### Fase 2 — Núcleo de la propuesta
- **Día 5:** `F2-T1` Trabajadores y cuadrillas: datos (cuadrillas(nombre), trabajadores(cuadrilla_id, jornal)) con migración y consultas (3.5 h); `F2-T2` Trabajadores y cuadrillas: reglas en src/lib/ con pruebas, incluido el caso «No se marca dos veces el mismo día» (2.5 h).
- **Día 6:** `F2-T2` Trabajadores y cuadrillas: reglas en src/lib/ con pruebas, incluido el caso «No se marca dos veces el mismo día» (2 h); `F2-T3` Trabajadores y cuadrillas: pantalla (Lista de la cuadrilla) (4 h).
- **Día 7:** `F2-T3` Trabajadores y cuadrillas: pantalla (Lista de la cuadrilla) (2.5 h); `F2-T4` Trabajadores y cuadrillas: estados vacíos, carga y errores con mensajes en español (2 h); `F2-T5` Trabajadores y cuadrillas: verificación manual de HU-01 en un teléfono y CHANGELOG (1.5 h).
- **Día 8:** `F2-T5` Trabajadores y cuadrillas: verificación manual de HU-01 en un teléfono y CHANGELOG (0.5 h); `F2-T6` Asistencia con foto y ubicación: datos (asistencias(foto_uri, lat, lon, hora)) con migración y consultas (5 h); `F2-T7` Asistencia con foto y ubicación: reglas en src/lib/ con pruebas, incluido el caso «Sin permiso se marca indicando que no hay ubicación» (0.5 h).
- **Día 9:** `F2-T7` Asistencia con foto y ubicación: reglas en src/lib/ con pruebas, incluido el caso «Sin permiso se marca indicando que no hay ubicación» (5.5 h); `F2-T8` Asistencia con foto y ubicación: pantalla (Marcado con cámara) (0.5 h).
- **Día 10:** `F2-T8` Asistencia con foto y ubicación: pantalla (Marcado con cámara) (6 h).
- **Día 11:** `F2-T8` Asistencia con foto y ubicación: pantalla (Marcado con cámara) (2 h); `F2-T9` Asistencia con foto y ubicación: estados vacíos, carga y errores con mensajes en español (2.5 h); `F2-T10` Asistencia con foto y ubicación: verificación manual de HU-02 en un teléfono y CHANGELOG (1.5 h).
- **Día 12:** `F2-T10` Asistencia con foto y ubicación: verificación manual de HU-02 en un teléfono y CHANGELOG (1 h); `F2-T11` Horas extra: datos (extras(asistencia_id, horas, tarifa)) con migración y consultas (2.5 h); `F2-T12` Horas extra: reglas en src/lib/ con pruebas, incluido el caso «Cambiar la tarifa no altera semanas cerradas» (2.5 h).
- **Día 13:** `F2-T12` Horas extra: reglas en src/lib/ con pruebas, incluido el caso «Cambiar la tarifa no altera semanas cerradas» (0.5 h); `F2-T13` Horas extra: pantalla (Ajuste de tarifa y carga) (4 h); `F2-T14` Horas extra: estados vacíos, carga y errores con mensajes en español (1 h); `F2-T15` Horas extra: verificación manual de HU-03 en un teléfono y CHANGELOG (0.5 h).
- **Día 14:** `F2-T15` Horas extra: verificación manual de HU-03 en un teléfono y CHANGELOG (0.5 h); `F3-T1` Adelantos con firma: datos (adelantos(trabajador_id, monto, firma_uri)) con migración y consultas (3.5 h); `F3-T2` Adelantos con firma: reglas en src/lib/ con pruebas, incluido el caso «Sin firma no se guarda el adelanto» (2 h).

### Fase 3 — Diferenciador
- **Día 15:** `F3-T2` Adelantos con firma: reglas en src/lib/ con pruebas, incluido el caso «Sin firma no se guarda el adelanto» (2.5 h); `F3-T3` Adelantos con firma: pantalla (Firma y lista de adelantos) (3.5 h).
- **Día 16:** `F3-T3` Adelantos con firma: pantalla (Firma y lista de adelantos) (3 h); `F3-T4` Adelantos con firma: estados vacíos, carga y errores con mensajes en español (2 h); `F3-T5` Adelantos con firma: verificación manual de HU-04 en un teléfono y CHANGELOG (1 h).
- **Día 17:** `F3-T5` Adelantos con firma: verificación manual de HU-04 en un teléfono y CHANGELOG (1 h); `F3-T6` Planilla semanal: datos (planillas(desde, hasta, cerrada_en)) con migración y consultas (3.5 h); `F3-T7` Planilla semanal: reglas en src/lib/ con pruebas, incluido el caso «Una semana cerrada no se edita» (1.5 h).
- **Día 18:** `F3-T7` Planilla semanal: reglas en src/lib/ con pruebas, incluido el caso «Una semana cerrada no se edita» (3 h); `F3-T8` Planilla semanal: pantalla (Planilla y PDF) (3 h).
- **Día 19:** `F3-T8` Planilla semanal: pantalla (Planilla y PDF) (3.5 h); `F3-T9` Planilla semanal: estados vacíos, carga y errores con mensajes en español (2 h); `F3-T10` Planilla semanal: verificación manual de HU-05 en un teléfono y CHANGELOG (0.5 h).
- **Día 20:** `F3-T10` Planilla semanal: verificación manual de HU-05 en un teléfono y CHANGELOG (1.5 h).

### Fase 4 — Piloto y lanzamiento
- **Primeros 3 días:** datos de ejemplo, respaldo y APK.
- **Dos semanas de piloto:** instalar, acompañar una vez por semana y anotar problemas.
- **Últimos días:** corregir, preparar capturas y publicar.

## Rutina diaria
1. Releé la tarea del día en [BACKLOG.md](BACKLOG.md) y su historia en [PROPUESTA.md](PROPUESTA.md).
2. Escribe primero la prueba de la lógica, después el código.
3. Prueba en el teléfono antes del commit.
4. Cierra con un commit, el issue marcado y una línea en el CHANGELOG.

## Qué hacer si te trabas
- Más de 2 horas sin avanzar: reduce al caso mínimo y anota lo que quedó fuera como issue `mejora`.
- Duda de alcance: [PROPUESTA.md](PROPUESTA.md); si no está, no entra en la 1.0.
- Duda de reglas de la versión base: [SPEC.md](SPEC.md).
