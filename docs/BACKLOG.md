# Backlog de issues — JornalCheck

> Lista para pasar a GitHub Issues. Se crea de una vez con [crear-issues.sh](crear-issues.sh).
> La columna **Estado** está al día a diciembre de 2026; el detalle con dónde está cada cosa en el código, en [AUDITORIA.md](AUDITORIA.md).

## 1. Milestones

| Milestone | Días | Tareas | Horas |
|---|---|---|---|
| Fase 1 — Completar la base | 4 | 7 | 24 |
| Fase 2 — Núcleo de la propuesta | 9 | 15 | 54.5 |
| Fase 3 — Diferenciador | 6 | 10 | 37 |
| Fase 4 — Piloto y lanzamiento | 12 | 8 | 72 |

Total: **40 tareas**, ~187.5 horas.

## 2. Etiquetas

| Etiqueta | Uso |
|---|---|
| ui | Pantallas y componentes |
| datos | Tablas, consultas y migraciones |
| lógica | Reglas y cálculos |
| pruebas | Pruebas automáticas y manuales |
| integración | Servidor, cámara, PDF, compartir |
| tarea | Otras tareas |
| bug | Errores |
| mejora | Ideas para 1.1 |

## 3. Issues

### Fase 1 — Completar la base

| ID | Título | Historia | Etiqueta | Prioridad | Horas | Estado |
|---|---|---|---|---|---|---|
| `F1-T1` | Instalar dependencias (npm install) y abrir la app en Expo Go | — | tarea | Alta | 1 | Requiere teléfono (verificado en web) |
| `F1-T2` | Probar alta, lista y detalle en modo avión y anotar fallas | — | pruebas | Alta | 2 | Requiere teléfono (verificado en web) |
| `F1-T3` | Revisar que la base se cree y migre sola en una instalación limpia | — | datos | Alta | 3 | Hecho |
| `F1-T4` | Editar registros reutilizando el formulario, con validación | — | ui | Alta | 7 | Hecho |
| `F1-T5` | Borrar registros con confirmación y borrado de sus datos relacionados | — | datos | Alta | 5 | Hecho |
| `F1-T6` | Pruebas de las funciones de edición y borrado | — | pruebas | Media | 4 | Hecho |
| `F1-T7` | Actualizar ESTADO.md y CHANGELOG | — | tarea | Baja | 2 | Hecho |

### Fase 2 — Núcleo de la propuesta

| ID | Título | Historia | Etiqueta | Prioridad | Horas | Estado |
|---|---|---|---|---|---|---|
| `F2-T1` | Trabajadores y cuadrillas: datos (cuadrillas(nombre), trabajadores(cuadrilla_id, jornal)) con migración y consultas | HU-01 | datos | Alta | 3.5 | Hecho |
| `F2-T2` | Trabajadores y cuadrillas: reglas en src/lib/ con pruebas, incluido el caso «No se marca dos veces el mismo día» | HU-01 | lógica | Alta | 4.5 | Hecho |
| `F2-T3` | Trabajadores y cuadrillas: pantalla (Lista de la cuadrilla) | HU-01 | ui | Alta | 6.5 | Hecho |
| `F2-T4` | Trabajadores y cuadrillas: estados vacíos, carga y errores con mensajes en español | HU-01 | ui | Media | 2 | Hecho |
| `F2-T5` | Trabajadores y cuadrillas: verificación manual de HU-01 en un teléfono y CHANGELOG | HU-01 | pruebas | Media | 2 | Requiere teléfono (verificado en web) |
| `F2-T6` | Asistencia con foto y ubicación: datos (asistencias(foto_uri, lat, lon, hora)) con migración y consultas | HU-02 | datos | Alta | 5 | Hecho |
| `F2-T7` | Asistencia con foto y ubicación: reglas en src/lib/ con pruebas, incluido el caso «Sin permiso se marca indicando que no hay ubicación» | HU-02 | lógica | Alta | 6 | Hecho |
| `F2-T8` | Asistencia con foto y ubicación: pantalla (Marcado con cámara) | HU-02 | ui | Alta | 8.5 | Hecho |
| `F2-T9` | Asistencia con foto y ubicación: estados vacíos, carga y errores con mensajes en español | HU-02 | ui | Media | 2.5 | Hecho |
| `F2-T10` | Asistencia con foto y ubicación: verificación manual de HU-02 en un teléfono y CHANGELOG | HU-02 | pruebas | Media | 2.5 | Requiere teléfono (verificado en web) |
| `F2-T11` | Horas extra: datos (extras(asistencia_id, horas, tarifa)) con migración y consultas | HU-03 | datos | Alta | 2.5 | Hecho |
| `F2-T12` | Horas extra: reglas en src/lib/ con pruebas, incluido el caso «Cambiar la tarifa no altera semanas cerradas» | HU-03 | lógica | Alta | 3 | Hecho |
| `F2-T13` | Horas extra: pantalla (Ajuste de tarifa y carga) | HU-03 | ui | Alta | 4 | Hecho |
| `F2-T14` | Horas extra: estados vacíos, carga y errores con mensajes en español | HU-03 | ui | Media | 1 | Hecho |
| `F2-T15` | Horas extra: verificación manual de HU-03 en un teléfono y CHANGELOG | HU-03 | pruebas | Media | 1 | Requiere teléfono (verificado en web) |

### Fase 3 — Diferenciador

| ID | Título | Historia | Etiqueta | Prioridad | Horas | Estado |
|---|---|---|---|---|---|---|
| `F3-T1` | Adelantos con firma: datos (adelantos(trabajador_id, monto, firma_uri)) con migración y consultas | HU-04 | datos | Alta | 3.5 | Hecho |
| `F3-T2` | Adelantos con firma: reglas en src/lib/ con pruebas, incluido el caso «Sin firma no se guarda el adelanto» | HU-04 | lógica | Alta | 4.5 | Hecho |
| `F3-T3` | Adelantos con firma: pantalla (Firma y lista de adelantos) | HU-04 | ui | Alta | 6.5 | Hecho |
| `F3-T4` | Adelantos con firma: estados vacíos, carga y errores con mensajes en español | HU-04 | ui | Media | 2 | Hecho |
| `F3-T5` | Adelantos con firma: verificación manual de HU-04 en un teléfono y CHANGELOG | HU-04 | pruebas | Media | 2 | Requiere teléfono (verificado en web) |
| `F3-T6` | Planilla semanal: datos (planillas(desde, hasta, cerrada_en)) con migración y consultas | HU-05 | datos | Alta | 3.5 | Hecho |
| `F3-T7` | Planilla semanal: reglas en src/lib/ con pruebas, incluido el caso «Una semana cerrada no se edita» | HU-05 | lógica | Alta | 4.5 | Hecho |
| `F3-T8` | Planilla semanal: pantalla (Planilla y PDF) | HU-05 | ui | Alta | 6.5 | Hecho |
| `F3-T9` | Planilla semanal: estados vacíos, carga y errores con mensajes en español | HU-05 | ui | Media | 2 | Hecho |
| `F3-T10` | Planilla semanal: verificación manual de HU-05 en un teléfono y CHANGELOG | HU-05 | pruebas | Media | 2 | Requiere teléfono (verificado en web) |

### Fase 4 — Piloto y lanzamiento

| ID | Título | Historia | Etiqueta | Prioridad | Horas | Estado |
|---|---|---|---|---|---|---|
| `F4-T1` | Preparar datos de ejemplo y guía de uso de una página | — | tarea | Media | 4 | Hecho |
| `F4-T2` | Respaldo y restauración de la base antes de entregar la app a un cliente | — | datos | Alta | 8 | Hecho |
| `F4-T3` | Generar el APK (configurar EAS o compilación local) | — | tarea | Alta | 6 | Requiere al usuario |
| `F4-T4` | Instalar en 1 a 3 clientes piloto y explicar el uso | — | tarea | Alta | 8 | Requiere al usuario |
| `F4-T5` | Seguimiento semanal durante dos semanas y registro de problemas | — | pruebas | Alta | 20 | Requiere al usuario |
| `F4-T6` | Corregir los errores del piloto | — | tarea | Alta | 18 | Requiere al usuario |
| `F4-T7` | Íconos, nombre, textos y capturas para el README | — | ui | Media | 5 | Hecho |
| `F4-T8` | Publicar el release v1.0.0 y anotar precio acordado | — | tarea | Alta | 3 | Requiere al usuario |

## 4. Trazabilidad

| Historia | Función | Tareas |
|---|---|---|
| HU-01 | Trabajadores y cuadrillas | F2-T1, F2-T2, F2-T3, F2-T4, F2-T5 |
| HU-02 | Asistencia con foto y ubicación | F2-T6, F2-T7, F2-T8, F2-T9, F2-T10 |
| HU-03 | Horas extra | F2-T11, F2-T12, F2-T13, F2-T14, F2-T15 |
| HU-04 | Adelantos con firma | F3-T1, F3-T2, F3-T3, F3-T4, F3-T5 |
| HU-05 | Planilla semanal | F3-T6, F3-T7, F3-T8, F3-T9, F3-T10 |
