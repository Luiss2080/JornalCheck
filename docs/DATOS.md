# Modelo de datos — JornalCheck

Base SQLite local (expo-sqlite). La parte 1 describe **las tablas que ya existen en el código**; la parte 2, los **cambios propuestos** para la propuesta.

## Convenciones
- Claves `id INTEGER PRIMARY KEY AUTOINCREMENT`; referencias `<entidad>_id`.
- Fechas como texto ISO 8601. Importes como `REAL`, redondeados a 2 decimales al calcular.
- Las migraciones van en `src/db/schema.ts`: se agrega una al final y **nunca se edita una publicada**.
- Activar `PRAGMA foreign_keys = ON` y usar transacciones cuando se escriben varias tablas.
- Consultas siempre con parámetros, sin concatenar texto del usuario.

## 0. Estado real (diciembre 2026)

La fuente de verdad es `src/db/schema.ts`. Base de la empresa en la **v8**; base de cuentas en la **v2**.

| Versión | Cambio |
|---|---|
| v1 a v6 | obras, trabajadores, asistencias, adelantos, planillas, cuadrillas, oficios, foto y ubicación, firma, planilla_detalle, avisos, favoritos, reportes |
| v7 | `avisos_usuario (aviso_id, usuario_id, leido, borrado)`: «leído» y «borrado» por usuario |
| v8 | `trabajadores.consentimiento_en` (fecha en que aceptó foto, ubicación y firma) y `trabajadores.anonimizado` (datos personales borrados) |

En la base de cuentas, `sesion` guarda además el tema del teléfono (`tema`) y los intentos fallidos de acceso
(`intentos:<usuario>`); `preferencias` guarda por usuario `avisos_apagados`, `texto`, `tema` y `recordatorios`.
El respaldo (formato v2) incluye todas las tablas de la empresa y las fotos de asistencia en base64.

## 1. Tablas actuales (versión base)

### `obras`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| nombre | TEXT | Texto |
| direccion | TEXT | Texto |

### `trabajadores`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| nombre | TEXT | Texto |
| telefono | TEXT | Teléfono con código de país para WhatsApp |
| jornal_diario | REAL | Número |

### `asistencias`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| trabajador_id | INTEGER | Referencia a la tabla relacionada |
| obra_id | INTEGER | Referencia a la tabla relacionada |
| fecha | TEXT | Fecha en formato ISO 8601 |
| horas | REAL | Número |
| estado | TEXT | Texto |

### `adelantos`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| trabajador_id | INTEGER | Referencia a la tabla relacionada |
| monto | REAL | Importe en Bs, mayor o igual a 0 |
| fecha | TEXT | Fecha en formato ISO 8601 |
| nota | TEXT | Texto |

### `planillas`

| Campo | Tipo | Descripción |
|---|---|---|
| id | INTEGER | Clave primaria |
| desde | TEXT | Fecha en formato ISO 8601 |
| hasta | TEXT | Fecha en formato ISO 8601 |
| total | REAL | Importe en Bs, mayor o igual a 0 |

## 2. Cambios propuestos

El SQL es una guía. Antes de aplicarlo, comparalo con las tablas actuales: si un concepto ya existe con otro nombre, reutilizalo en lugar de duplicarlo, y definí las referencias y valores por defecto.

### HU-01 Trabajadores y cuadrillas

Tabla nueva `cuadrillas`:

```sql
CREATE TABLE cuadrillas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT
);
```

- `nombre`: texto.

Columnas nuevas en `trabajadores`:

```sql
ALTER TABLE trabajadores ADD COLUMN cuadrilla_id INTEGER;
ALTER TABLE trabajadores ADD COLUMN jornal REAL;
```

- `cuadrilla_id`: referencia a la tabla relacionada.
- `jornal`: número.

Regla a respetar: No se marca dos veces el mismo día.

### HU-02 Asistencia con foto y ubicación

Columnas nuevas en `asistencias`:

```sql
ALTER TABLE asistencias ADD COLUMN foto_uri TEXT;
ALTER TABLE asistencias ADD COLUMN lat REAL;
ALTER TABLE asistencias ADD COLUMN lon REAL;
ALTER TABLE asistencias ADD COLUMN hora TEXT;
```

- `foto_uri`: ruta local del archivo.
- `lat`: número.
- `lon`: número.
- `hora`: texto.

Regla a respetar: Sin permiso se marca indicando que no hay ubicación.

### HU-03 Horas extra

Tabla nueva `extras`:

```sql
CREATE TABLE extras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asistencia_id INTEGER,
  horas REAL,
  tarifa REAL
);
```

- `asistencia_id`: referencia a la tabla relacionada.
- `horas`: número.
- `tarifa`: número.

Regla a respetar: Cambiar la tarifa no altera semanas cerradas.

### HU-04 Adelantos con firma

Columnas nuevas en `adelantos`:

```sql
ALTER TABLE adelantos ADD COLUMN firma_uri TEXT;
```

- `firma_uri`: ruta local del archivo.

Regla a respetar: Sin firma no se guarda el adelanto.

### HU-05 Planilla semanal

Columnas nuevas en `planillas`:

```sql
ALTER TABLE planillas ADD COLUMN cerrada_en INTEGER;
```

- `cerrada_en`: fecha en formato iso 8601.

Regla a respetar: Una semana cerrada no se edita.

## 3. Integridad y validaciones
- RP-01: No se marca dos veces el mismo día. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-02: Sin permiso se marca indicando que no hay ubicación. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-03: Cambiar la tarifa no altera semanas cerradas. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-04: Sin firma no se guarda el adelanto. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.
- RP-05: Una semana cerrada no se edita. Validar en `src/lib/` y, si se puede, también con una restricción o transacción en la base.

## 4. Índices recomendados
- Un índice por cada columna `_id` usada en listados.
- Un índice por las fechas que se filtran.

## 5. Respaldo y privacidad
- Exportar todas las tablas a un archivo con fecha y permitir restaurarlo en una instalación limpia.
- No guardar datos que ninguna pantalla use.
- Borrar un registro borra también sus fotos y archivos.
