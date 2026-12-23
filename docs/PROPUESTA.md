# Especificación de la propuesta — JornalCheck

> Documento vivo. [SPEC.md](SPEC.md) conserva las reglas de la versión base; si algo se contradice, vale lo que dice aquí.

## 1. Resumen
**Propuesta de valor:** Asistencia con foto y ubicación, adelantos firmados y planilla semanal.

**Cliente objetivo:** Contratistas y agroempresas. **Usuario principal:** contratista.

**Problema (por validar):** hoy no pueden marcar por grupo; ni evitar asistencias falsas; ni pagar lo trabajado, o lo hacen a mano.

## 2. Alcance
### Incluido
- Trabajadores y cuadrillas
- Asistencia con foto y ubicación
- Horas extra
- Adelantos con firma
- Planilla semanal

### Fuera de la 1.0
- Facturación fiscal.
- Cobros dentro de la app.
- Publicación en App Store.

## 3. Reglas de negocio
- **RP-01** No se marca dos veces el mismo día.
- **RP-02** Sin permiso se marca indicando que no hay ubicación.
- **RP-03** Cambiar la tarifa no altera semanas cerradas.
- **RP-04** Sin firma no se guarda el adelanto.
- **RP-05** Una semana cerrada no se edita.

## 4. Historias de usuario y criterios de aceptación

### HU-01 — Trabajadores y cuadrillas
**Como** contratista **quiero** trabajadores y cuadrillas **para** marcar por grupo.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 3 días.

- [x] Dado que uso la app, cuando marco la asistencia de una cuadrilla, entonces queda un registro por trabajador.
- [x] Caso borde: No se marca dos veces el mismo día.

### HU-02 — Asistencia con foto y ubicación
**Como** contratista **quiero** asistencia con foto y ubicación **para** evitar asistencias falsas.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 4 días.

- [x] Dado que uso la app, cuando marco con foto y permiso de ubicación, entonces se guardan foto, hora y coordenadas.
- [x] Caso borde: Sin permiso se marca indicando que no hay ubicación.

### HU-03 — Horas extra
**Como** contratista **quiero** horas extra **para** pagar lo trabajado.

**Fase:** 2 — Núcleo de la propuesta. **Estimación:** 2 días.

- [x] Dado que uso la app, cuando cargo horas extra, entonces se calculan con la tarifa configurada.
- [x] Caso borde: Cambiar la tarifa no altera semanas cerradas.

### HU-04 — Adelantos con firma
**Como** contratista **quiero** adelantos con firma **para** dejar constancia del dinero.

**Fase:** 3 — Diferenciador. **Estimación:** 3 días.

- [x] Dado que uso la app, cuando el trabajador firma en pantalla, entonces el adelanto se descuenta del saldo.
- [x] Caso borde: Sin firma no se guarda el adelanto.

### HU-05 — Planilla semanal
**Como** contratista **quiero** planilla semanal **para** pagar el sábado sin errores.

**Fase:** 3 — Diferenciador. **Estimación:** 3 días.

- [x] Dado que uso la app, cuando cierro la semana, entonces total es jornales más extras menos adelantos.
- [x] Caso borde: Una semana cerrada no se edita.

## 5. Pantallas
| Historia | Pantalla |
|---|---|
| HU-01 | Lista de la cuadrilla |
| HU-02 | Marcado con cámara |
| HU-03 | Ajuste de tarifa y carga |
| HU-04 | Firma y lista de adelantos |
| HU-05 | Planilla y PDF |

## 6. Datos sugeridos
Se agregan como migraciones nuevas sobre `src/db/schema.ts`; revisa las tablas existentes antes de crear otra con el mismo nombre.

| Historia | Tablas y campos |
|---|---|
| HU-01 | `cuadrillas(nombre), trabajadores(cuadrilla_id, jornal)` |
| HU-02 | `asistencias(foto_uri, lat, lon, hora)` |
| HU-03 | `extras(asistencia_id, horas, tarifa)` |
| HU-04 | `adelantos(trabajador_id, monto, firma_uri)` |
| HU-05 | `planillas(desde, hasta, cerrada_en)` |

## 7. Requisitos no funcionales
- Uso sin conexión en todo lo que no dependa de un servidor.
- Textos en español y montos en bolivianos.
- Acciones destructivas con confirmación.
- Listas fluidas con al menos 1.000 registros.

## 8. Servidor
Ninguna función planificada lo requiere.

## 9. Privacidad
Guardar solo los datos necesarios, pedir consentimiento antes de usar datos de terceros y permitir borrarlos. **Hecho:** el alta de un trabajador pide confirmar su consentimiento (foto, ubicación y firma); un trabajador de baja con movimientos tiene «Borrar sus datos personales»; la cuenta de un capataz se puede borrar.

## 10. Riesgos
| Riesgo | Mitigación |
|---|---|
| La función no resuelve un problema real | Entrevistar a 5 clientes antes de la fase 2 |
| El cliente no quiere cargar datos a mano | Medir el tiempo de carga en el piloto y simplificar formularios |
| Se pierden los datos si se daña el teléfono | Respaldo y restauración antes del piloto |
| Un permiso denegado bloquea el uso | Toda función con cámara o ubicación tiene alternativa manual |

## 11. Criterios para lanzar
- [x] Todas las historias aceptadas (ver [AUDITORIA.md](AUDITORIA.md)).
- [x] Respaldo y restauración probados (con fotos desde la v2 del respaldo).
- [ ] Piloto de dos semanas sin errores que impidan trabajar (requiere clientes reales).
