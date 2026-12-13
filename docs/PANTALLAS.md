# Pantallas — JornalCheck

## Mapa de navegación
```
app/index.tsx  (Lista principal)
├── app/nuevo.tsx  (Alta)
├── app/detalle/[id].tsx  (Detalle)
├── app/trabajadores-y-cuadrillas.tsx  (HU-01, propuesta)
├── app/asistencia-foto-y-ubicacion.tsx  (HU-02, propuesta)
├── app/horas-extra.tsx  (HU-03, propuesta)
├── app/adelantos-firma.tsx  (HU-04, propuesta)
└── app/planilla-semanal.tsx  (HU-05, propuesta)
```
Las rutas marcadas como propuesta son sugeridas; algunas pueden quedar como sección del detalle.

## Elementos comunes
- Encabezado con título y botón volver.
- Botón principal abajo, visible con el teclado cerrado.
- Estado **cargando**, estado **vacío** con la acción para empezar y estado **error** con «Reintentar».
- Confirmación antes de borrar o anular.

## Pantallas ya programadas

### Lista principal — `app/index.tsx`
- **Objetivo:** Ver registros y abrir uno.
- **Estado vacío:** «Todavía no hay registros».
- **Pendiente:** editar, borrar y buscar.

### Alta — `app/nuevo.tsx`
- **Objetivo:** Cargar un registro nuevo con validación.
- **Estado vacío:** «Todavía no hay registros».
- **Pendiente:** editar, borrar y buscar.

### Detalle — `app/detalle/[id].tsx`
- **Objetivo:** Ver el registro, sus movimientos y el total.
- **Estado vacío:** «Todavía no hay registros».
- **Pendiente:** editar, borrar y buscar.

## Pantallas de la propuesta

### HU-01 Trabajadores y cuadrillas — `app/trabajadores-y-cuadrillas.tsx`

**Qué muestra:** Lista de la cuadrilla.

**Objetivo:** marcar por grupo.

```
┌──────────────────────────────┐
│ ← Trabajadores y cuadrillas  │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** marco la asistencia de una cuadrilla → queda un registro por trabajador.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intentá de nuevo.» |
| Regla incumplida | «No se marca dos veces el mismo día.» |

### HU-02 Asistencia con foto y ubicación — `app/asistencia-foto-y-ubicacion.tsx`

**Qué muestra:** Marcado con cámara.

**Objetivo:** evitar asistencias falsas.

```
┌──────────────────────────────┐
│ ← Asistencia con foto y ubic │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** marco con foto y permiso de ubicación → se guardan foto, hora y coordenadas.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intentá de nuevo.» |
| Regla incumplida | «Sin permiso se marca indicando que no hay ubicación.» |

### HU-03 Horas extra — `app/horas-extra.tsx`

**Qué muestra:** Ajuste de tarifa y carga.

**Objetivo:** pagar lo trabajado.

```
┌──────────────────────────────┐
│ ← Horas extra                │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** cargo horas extra → se calculan con la tarifa configurada.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intentá de nuevo.» |
| Regla incumplida | «Cambiar la tarifa no altera semanas cerradas.» |

### HU-04 Adelantos con firma — `app/adelantos-firma.tsx`

**Qué muestra:** Firma y lista de adelantos.

**Objetivo:** dejar constancia del dinero.

```
┌──────────────────────────────┐
│ ← Adelantos con firma        │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** el trabajador firma en pantalla → el adelanto se descuenta del saldo.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intentá de nuevo.» |
| Regla incumplida | «Sin firma no se guarda el adelanto.» |

### HU-05 Planilla semanal — `app/planilla-semanal.tsx`

**Qué muestra:** Planilla y PDF.

**Objetivo:** pagar el sábado sin errores.

```
┌──────────────────────────────┐
│ ← Planilla semanal           │
├──────────────────────────────┤
│ Resumen o búsqueda           │
│ Lista / formulario           │
│ Avisos de validación         │
├──────────────────────────────┤
│      [ Acción principal ]    │
└──────────────────────────────┘
```

**Flujo:** cierro la semana → total es jornales más extras menos adelantos.

| Estado | Qué se ve |
|---|---|
| Cargando | Indicador sin bloquear el botón volver |
| Vacío | Explicación corta y botón para empezar |
| Éxito | «Guardado correctamente.» |
| Error | «No se pudo guardar. Intentá de nuevo.» |
| Regla incumplida | «Una semana cerrada no se edita.» |

