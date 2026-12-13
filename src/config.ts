import type { Config } from './lib/modelo';

// Formularios y consultas propios de esta app.
export const config: Config = {
  uno: "trabajador",
  resumen: {"etiqueta":"Saldo por pagar","dinero":true,"sql":"SELECT t.jornal_diario * COALESCE((SELECT SUM(horas) FROM asistencias a WHERE a.trabajador_id = t.id),0) / 8.0 - COALESCE((SELECT SUM(monto) FROM adelantos d WHERE d.trabajador_id = t.id),0) AS v FROM trabajadores t WHERE t.id = ?"},
  campos: [{"etiqueta":"Nombre","tipo":"texto"},{"etiqueta":"Teléfono","tipo":"texto?"},{"etiqueta":"Jornal diario (Bs)","tipo":"positivo"}],
  insertar: [{"sql":"INSERT INTO trabajadores (nombre, telefono, jornal_diario) VALUES (?, ?, ?)","args":[0,1,2]}],
  listar: "SELECT id, nombre AS titulo, 'Jornal Bs ' || jornal_diario AS detalle FROM trabajadores ORDER BY nombre",
  secciones: [{"titulo":"Asistencias","campos":[{"etiqueta":"Fecha (AAAA-MM-DD)","tipo":"fecha"},{"etiqueta":"Horas trabajadas","tipo":"positivo"}],"insertar":{"sql":"INSERT INTO asistencias (trabajador_id, fecha, horas) VALUES (?, ?, ?)","args":["id",0,1]},"listar":"SELECT id, fecha AS titulo, horas || ' horas' AS detalle FROM asistencias WHERE trabajador_id = ? ORDER BY fecha DESC"},{"titulo":"Adelantos","campos":[{"etiqueta":"Monto (Bs)","tipo":"positivo"},{"etiqueta":"Nota","tipo":"texto?"}],"insertar":{"sql":"INSERT INTO adelantos (trabajador_id, monto, nota, fecha) VALUES (?, ?, ?, ?)","args":["id",0,1,"hoy"]},"listar":"SELECT id, 'Bs ' || monto AS titulo, fecha || COALESCE(' · ' || nota,'') AS detalle FROM adelantos WHERE trabajador_id = ? ORDER BY id DESC"}],
};
