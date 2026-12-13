# Plan de desarrollo de JornalCheck

Ya programado: lista y alta, pantalla de detalle y formularios (trabajadores con asistencias, adelantos y saldo por pagar). Falta probarlo en un teléfono. Ver [ESTADO.md](ESTADO.md).

## Forma de trabajo
1. Una rama por fase y commits chicos (`feat:`, `fix:`, `test:`, `docs:`).
2. Primero la lógica y su prueba, después la pantalla.
3. Probar en el teléfono al terminar cada tarea.

**Terminado significa:** `npx tsc --noEmit` y `npm test` sin errores, funciona en modo avión lo que no dependa de un servidor, los datos persisten y los textos están en español.

Duración estimada: **31 días** de trabajo (el piloto incluye dos semanas de uso).

## Fase 1: Completar la base

**Objetivo:** Dejar lo programado usable a diario. **Estimación:** 4 días. **Rama:** `fase-1`.

### F1-T1 Probar la base en un teléfono (1 d)
- [ ] Creo y consulto registros en modo avión sin errores

### F1-T2 Editar y borrar registros (3 d)
- [ ] Corrijo o elimino un registro, con confirmación antes de borrar

## Fase 2: Núcleo de la propuesta

**Objetivo:** Construir lo que el cliente usa cada semana. **Estimación:** 9 días. **Rama:** `fase-2`.

### F2-T1 Trabajadores y cuadrillas (3 d)
- [ ] Datos: tablas, migración y consultas necesarias (solo agregar al arreglo de migraciones)
- [ ] Lógica: regla en `src/lib/` con su prueba
- [ ] Pantalla: flujo completo con estados vacíos y errores en español
- [ ] Verificar en un teléfono en modo avión

**Se acepta cuando:** Marco la asistencia de una cuadrilla completa.

### F2-T2 Asistencia con foto y ubicación (4 d)
- [ ] Datos: tablas, migración y consultas necesarias (solo agregar al arreglo de migraciones)
- [ ] Lógica: regla en `src/lib/` con su prueba
- [ ] Pantalla: flujo completo con estados vacíos y errores en español
- [ ] Verificar en un teléfono en modo avión

**Se acepta cuando:** Cada marca guarda foto, hora y ubicación con permiso.

### F2-T3 Horas extra (2 d)
- [ ] Datos: tablas, migración y consultas necesarias (solo agregar al arreglo de migraciones)
- [ ] Lógica: regla en `src/lib/` con su prueba
- [ ] Pantalla: flujo completo con estados vacíos y errores en español
- [ ] Verificar en un teléfono en modo avión

**Se acepta cuando:** Las horas extra se pagan con la tarifa configurada.

## Fase 3: Diferenciador

**Objetivo:** Construir lo que justifica pagar por la app. **Estimación:** 6 días. **Rama:** `fase-3`.

### F3-T1 Adelantos con firma (3 d)
- [ ] Datos: tablas, migración y consultas necesarias (solo agregar al arreglo de migraciones)
- [ ] Lógica: regla en `src/lib/` con su prueba
- [ ] Pantalla: flujo completo con estados vacíos y errores en español
- [ ] Verificar en un teléfono en modo avión

**Se acepta cuando:** El adelanto guarda la firma y descuenta del saldo.

### F3-T2 Planilla semanal (3 d)
- [ ] Datos: tablas, migración y consultas necesarias (solo agregar al arreglo de migraciones)
- [ ] Lógica: regla en `src/lib/` con su prueba
- [ ] Pantalla: flujo completo con estados vacíos y errores en español
- [ ] Verificar en un teléfono en modo avión

**Se acepta cuando:** Jornales más extras menos adelantos igual al total.

## Fase 4: Piloto y lanzamiento

**Objetivo:** Validar con clientes reales y publicar. **Estimación:** 12 días. **Rama:** `fase-4`.

### F4-T1 Piloto con 1 a 3 clientes (10 d)
- [ ] Usan la app dos semanas y anoto qué falta

### F4-T2 APK y release v1.0.0 (2 d)
- [ ] El APK instala y funciona en un teléfono limpio

## Si te trabás
Más de dos horas sin avanzar: reducí la tarea al caso mínimo y anotá lo que quedó fuera en el backlog.
