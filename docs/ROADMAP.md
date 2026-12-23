# Roadmap de JornalCheck

> Asistencia con foto y ubicación, adelantos firmados y planilla semanal.

**Estado (diciembre 2026):** fases 1 a 3 hechas y verificadas en el navegador; de la fase 4 están hechos los datos de ejemplo, el respaldo (con fotos) y las capturas. Falta lo que pide un teléfono real o al usuario: APK, piloto y release. Detalle ítem por ítem en [AUDITORIA.md](AUDITORIA.md).

## Resumen
- **Objetivo:** Asistencia con foto y ubicación, adelantos firmados y planilla semanal.
- **Usuario:** Contratistas y agroempresas.
- **Duración estimada:** 31 días (40 tareas, ~187.5 horas).
- **Servidor:** no se necesita.

## Línea de tiempo

| Fase | Nombre | Objetivo | Días | Semana acumulada | Estado |
|---|---|---|---|---|---|
| 1 | Completar la base | Dejar lo ya programado verificado en un teléfono y permitir corregir errores de carga. | 4 | 1 | Hecha (falta probar en teléfono) |
| 2 | Núcleo de la propuesta | Construir lo que el cliente usa cada semana. | 9 | 3 | Hecha |
| 3 | Diferenciador | Construir lo que justifica pagar por la app. | 6 | 4 | Hecha |
| 4 | Piloto y lanzamiento | Validar con clientes reales y publicar la versión 1.0.0. | 12 | 7 | En parte: falta APK, piloto y release (usuario) |

## Hitos

### Hito 1 — Completar la base
**Demo:** Corrijo un registro mal cargado y lo veo actualizado al reabrir la app.

### Hito 2 — Núcleo de la propuesta
**Demo:** Cuando marco la asistencia de una cuadrilla, queda un registro por trabajador; cuando marco con foto y permiso de ubicación, se guardan foto, hora y coordenadas; cuando cargo horas extra, se calculan con la tarifa configurada.

### Hito 3 — Diferenciador
**Demo:** Cuando el trabajador firma en pantalla, el adelanto se descuenta del saldo; cuando cierro la semana, total es jornales más extras menos adelantos.

### Hito 4 — Piloto y lanzamiento
**Demo:** Un cliente real la usa en su trabajo sin ayuda.

## Detalle por fase

### Fase 1 — Completar la base
- **Objetivo:** Dejar lo ya programado verificado en un teléfono y permitir corregir errores de carga.
- **Historias:** ninguna.
- **Depende de:** la base programada.
- **Duración:** 4 días, 24 horas.
- **Entregables:**
  - Instalar dependencias (npm install) y abrir la app en Expo Go
  - Probar alta, lista y detalle en modo avión y anotar fallas
  - Revisar que la base se cree y migre sola en una instalación limpia
  - Editar registros reutilizando el formulario, con validación
  - Borrar registros con confirmación y borrado de sus datos relacionados
  - Pruebas de las funciones de edición y borrado
  - Actualizar ESTADO.md y CHANGELOG
- **Criterio de salida:**
  - Creo, edito, borro y consulto en modo avión sin errores.
  - Los datos siguen ahí al reiniciar la app.

### Fase 2 — Núcleo de la propuesta
- **Objetivo:** Construir lo que el cliente usa cada semana.
- **Historias:** HU-01 Trabajadores y cuadrillas; HU-02 Asistencia con foto y ubicación; HU-03 Horas extra.
- **Depende de:** fase 1.
- **Duración:** 9 días, 54.5 horas.
- **Entregables:**
  - Trabajadores y cuadrillas: Lista de la cuadrilla
  - Asistencia con foto y ubicación: Marcado con cámara
  - Horas extra: Ajuste de tarifa y carga
- **Criterio de salida:**
  - HU-01: queda un registro por trabajador.
  - HU-02: se guardan foto, hora y coordenadas.
  - HU-03: se calculan con la tarifa configurada.

### Fase 3 — Diferenciador
- **Objetivo:** Construir lo que justifica pagar por la app.
- **Historias:** HU-04 Adelantos con firma; HU-05 Planilla semanal.
- **Depende de:** fase 2.
- **Duración:** 6 días, 37 horas.
- **Entregables:**
  - Adelantos con firma: Firma y lista de adelantos
  - Planilla semanal: Planilla y PDF
- **Criterio de salida:**
  - HU-04: el adelanto se descuenta del saldo.
  - HU-05: total es jornales más extras menos adelantos.

### Fase 4 — Piloto y lanzamiento
- **Objetivo:** Validar con clientes reales y publicar la versión 1.0.0.
- **Historias:** ninguna.
- **Depende de:** fase 3.
- **Duración:** 12 días, 72 horas.
- **Entregables:**
  - Preparar datos de ejemplo y guía de uso de una página
  - Respaldo y restauración de la base antes de entregar la app a un cliente
  - Generar el APK (configurar EAS o compilación local)
  - Instalar en 1 a 3 clientes piloto y explicar el uso
  - Seguimiento semanal durante dos semanas y registro de problemas
  - Corregir los errores del piloto
  - Íconos, nombre, textos y capturas para el README
  - Publicar el release v1.0.0 y anotar precio acordado
- **Criterio de salida:**
  - El APK instala y funciona en un teléfono limpio.
  - Al menos un cliente usó la app dos semanas y dijo cuánto pagaría.

## Riesgos y mitigaciones
| Riesgo | Mitigación |
|---|---|
| La función no resuelve un problema real | Entrevistar a 5 clientes antes de la fase 2 |
| El cliente no quiere cargar datos a mano | Medir el tiempo de carga en el piloto y simplificar formularios |
| Se pierden los datos si se daña el teléfono | Respaldo y restauración antes del piloto |
| Un permiso denegado bloquea el uso | Toda función con cámara o ubicación tiene alternativa manual |

## Después de la 1.0
- Versión iOS y publicación en tiendas.
- Sincronización y respaldo en la nube.
- Varios usuarios con permisos (hecho: contratista y capataz, cada uno con lo suyo).
- Tema oscuro, recordatorios del teléfono y respaldo con fotos (hechos en la tercera vuelta).
- Lo que pidan los clientes del piloto y no haya entrado.
