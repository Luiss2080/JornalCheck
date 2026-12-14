// Cada elemento es una migración. Para cambiar el esquema, AGREGÁ uno nuevo al final;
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
];

export const TABLAS = ['obras', 'trabajadores', 'asistencias', 'adelantos', 'planillas'] as const;
