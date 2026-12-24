/**
 * Funciones de la segunda vuelta: centro de avisos, favoritos, reportes de problemas,
 * historial combinado y estadísticas. Todo vive en la base de la empresa (migración v6).
 */
export {
  borrarAviso,
  contarNoLeidos,
  generarAvisos,
  listarAvisos,
  marcarLeido,
  marcarTodosLeidos,
  tiposVisibles,
  TIPOS,
  TIPOS_AVISO,
  type Aviso,
  type TipoAviso,
} from './avisos';
export * from './favoritos';
export * from './reportes';
export * from './estadisticas';
