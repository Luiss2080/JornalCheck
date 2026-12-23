// Cada elemento es una migración. Para cambiar el esquema, AGREGA uno nuevo al final;
// nunca edites uno ya publicado.
export const MIGRACIONES: string[] = [
  `CREATE TABLE obras (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, direccion TEXT);
CREATE TABLE trabajadores (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, telefono TEXT, jornal_diario REAL NOT NULL);
CREATE TABLE asistencias (id INTEGER PRIMARY KEY AUTOINCREMENT, trabajador_id INTEGER NOT NULL REFERENCES trabajadores(id) ON DELETE CASCADE, obra_id INTEGER REFERENCES obras(id) ON DELETE SET NULL, fecha TEXT NOT NULL, horas REAL NOT NULL DEFAULT 8, estado TEXT NOT NULL DEFAULT 'presente');
CREATE TABLE adelantos (id INTEGER PRIMARY KEY AUTOINCREMENT, trabajador_id INTEGER NOT NULL REFERENCES trabajadores(id) ON DELETE CASCADE, monto REAL NOT NULL, fecha TEXT NOT NULL, nota TEXT);
CREATE TABLE planillas (id INTEGER PRIMARY KEY AUTOINCREMENT, desde TEXT NOT NULL, hasta TEXT NOT NULL, total REAL NOT NULL);`,
  // v2: ajustes clave/valor (usuario local, hash de contraseña, "recordarme").
  `CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);`,
  // v3: detalle por trabajador de cada planilla cerrada (RN-06 y RN-07) e índices de consulta.
  `CREATE TABLE planilla_detalle (id INTEGER PRIMARY KEY AUTOINCREMENT, planilla_id INTEGER NOT NULL REFERENCES planillas(id) ON DELETE CASCADE, trabajador_id INTEGER NOT NULL, nombre TEXT NOT NULL, dias REAL NOT NULL, horas_extra REAL NOT NULL, basico REAL NOT NULL, extras REAL NOT NULL, adelantos REAL NOT NULL, arrastre REAL NOT NULL, neto REAL NOT NULL, saldo REAL NOT NULL);
CREATE INDEX idx_asistencias_fecha ON asistencias (fecha, trabajador_id);
CREATE INDEX idx_adelantos_fecha ON adelantos (fecha, trabajador_id);
CREATE INDEX idx_detalle_planilla ON planilla_detalle (planilla_id);`,
  // v4: baja de trabajadores y jornal guardado en cada asistencia (un cambio de jornal no es retroactivo).
  `ALTER TABLE trabajadores ADD COLUMN activo INTEGER NOT NULL DEFAULT 1;
ALTER TABLE asistencias ADD COLUMN jornal REAL;
UPDATE asistencias SET jornal = (SELECT jornal_diario FROM trabajadores t WHERE t.id = asistencias.trabajador_id);`,
  // v5: cuadrillas y oficios (HU-01), foto y ubicación de cada marca (HU-02), firma de adelantos (HU-04),
  // datos del cierre de planilla (HU-05) y una sola marca por trabajador y día (RP-01).
  `CREATE TABLE cuadrillas (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, obra_id INTEGER REFERENCES obras(id) ON DELETE SET NULL);
ALTER TABLE trabajadores ADD COLUMN cuadrilla_id INTEGER REFERENCES cuadrillas(id) ON DELETE SET NULL;
ALTER TABLE trabajadores ADD COLUMN oficio TEXT NOT NULL DEFAULT 'ayudante';
ALTER TABLE trabajadores ADD COLUMN documento TEXT;
ALTER TABLE asistencias ADD COLUMN hora TEXT;
ALTER TABLE asistencias ADD COLUMN foto_uri TEXT;
ALTER TABLE asistencias ADD COLUMN lat REAL;
ALTER TABLE asistencias ADD COLUMN lon REAL;
ALTER TABLE asistencias ADD COLUMN precision_m REAL;
ALTER TABLE asistencias ADD COLUMN sin_ubicacion INTEGER NOT NULL DEFAULT 0;
ALTER TABLE asistencias ADD COLUMN marcado_por TEXT;
ALTER TABLE asistencias ADD COLUMN corregida INTEGER NOT NULL DEFAULT 0;
ALTER TABLE adelantos ADD COLUMN tipo TEXT NOT NULL DEFAULT 'adelanto';
ALTER TABLE adelantos ADD COLUMN firma TEXT;
ALTER TABLE adelantos ADD COLUMN registrado_por TEXT;
UPDATE adelantos SET tipo = 'descuento' WHERE nota LIKE 'descuento%';
ALTER TABLE planillas ADD COLUMN cerrada_en TEXT;
ALTER TABLE planillas ADD COLUMN cerrada_por TEXT;
ALTER TABLE planillas ADD COLUMN factor REAL;
DELETE FROM asistencias WHERE id NOT IN (SELECT MAX(id) FROM asistencias GROUP BY trabajador_id, fecha);
CREATE UNIQUE INDEX idx_asistencia_unica ON asistencias (trabajador_id, fecha);
CREATE INDEX idx_trabajadores_cuadrilla ON trabajadores (cuadrilla_id);`,
  // v6: avisos del centro de notificaciones, trabajadores favoritos y reportes de problemas con su estado.
  `CREATE TABLE avisos (id INTEGER PRIMARY KEY AUTOINCREMENT, clave TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL, titulo TEXT NOT NULL, mensaje TEXT NOT NULL, ruta TEXT, creado_en TEXT NOT NULL, leido INTEGER NOT NULL DEFAULT 0, borrado INTEGER NOT NULL DEFAULT 0);
CREATE TABLE favoritos (trabajador_id INTEGER PRIMARY KEY REFERENCES trabajadores(id) ON DELETE CASCADE, creado_en TEXT NOT NULL);
CREATE TABLE reportes (id INTEGER PRIMARY KEY AUTOINCREMENT, tema TEXT NOT NULL, detalle TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto','en_revision','resuelto')), respuesta TEXT, creado_por TEXT, creado_en TEXT NOT NULL, actualizado_en TEXT NOT NULL);
CREATE INDEX idx_avisos_creado ON avisos (borrado, creado_en);`,
  // v7: «leído» y «borrado» de cada aviso por usuario (antes eran de toda la empresa). La columna
  // avisos.leido queda para los avisos que el sistema da por resueltos (cuadrilla ya marcada).
  `CREATE TABLE avisos_usuario (aviso_id INTEGER NOT NULL REFERENCES avisos(id) ON DELETE CASCADE, usuario_id INTEGER NOT NULL, leido INTEGER NOT NULL DEFAULT 0, borrado INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (aviso_id, usuario_id));`,
  // v8: constancia del consentimiento del trabajador (foto, ubicación y firma) y marca de datos personales borrados.
  `ALTER TABLE trabajadores ADD COLUMN consentimiento_en TEXT;
ALTER TABLE trabajadores ADD COLUMN anonimizado INTEGER NOT NULL DEFAULT 0;`,
];

/** Tablas de datos de una empresa, en orden de inserción (respaldo y restauración). */
export const TABLAS = ['obras', 'cuadrillas', 'trabajadores', 'asistencias', 'adelantos', 'planillas', 'planilla_detalle', 'favoritos', 'reportes', 'avisos', 'avisos_usuario', 'ajustes'] as const;

/** Base de cuentas (una por instalación): usuarios con rol y la sesión recordada. */
export const MIGRACIONES_CUENTAS: string[] = [
  `CREATE TABLE usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, nombre TEXT NOT NULL, rol TEXT NOT NULL CHECK (rol IN ('contratista','capataz')), empresa TEXT NOT NULL, sal TEXT NOT NULL, clave_hash TEXT NOT NULL, activo INTEGER NOT NULL DEFAULT 1, creado_en TEXT NOT NULL);
CREATE TABLE sesion (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);`,
  // v2: avatar (color o foto) y preferencias de cada usuario (avisos, tamaño de texto).
  `ALTER TABLE usuarios ADD COLUMN avatar TEXT;
CREATE TABLE preferencias (usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, clave TEXT NOT NULL, valor TEXT NOT NULL, PRIMARY KEY (usuario_id, clave));`,
];
