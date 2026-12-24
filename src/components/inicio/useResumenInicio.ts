import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useSesion } from '../../auth';
import { leerAjuste } from '../../db/ajustes';
import { calcularPlanilla, planillaCerrada } from '../../db/consultas';
import { contarNoLeidos, generarAvisos, listarFavoritos, tiposVisibles, type Favorito } from '../../db/extras';
import { rangoSemana, sumarDias } from '../../lib/fechas';
import { hoyISO } from '../../lib/format';

export type Pendiente = { id: number; nombre: string; obra: string | null; miembros: number; marcados: number };
export type Ultima = { id: number; nombre: string; fecha: string; hora: string | null; estado: string; foto_uri: string | null; sin_ubicacion: number };
export type Resumen = {
  empresa: string;
  trabajadores: number;
  presentes: number;
  marcadosHoy: number;
  adelantos: number;
  dias: number;
  aPagar: number;
  cerrada: boolean;
  porDia: number[];
  pendientes: Pendiente[];
  ultimas: Ultima[];
  avisos: number;
  favoritos: Favorito[];
};

export const INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Resumen de la semana para el inicio: conteos, a pagar, cuadrillas pendientes, últimas marcas, avisos y favoritos. */
export function useResumenInicio() {
  const db = useSQLiteContext();
  const { usuario, puede, preferencias } = useSesion();
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [error, setError] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  const yo = usuario?.id;
  const cargar = useCallback(async () => {
    setError(false);
    try {
      const { desde, hasta } = rangoSemana();
      const hoy = hoyISO();
      const numero = async (sql: string, ...params: string[]) => (await db.getFirstAsync<{ n: number }>(sql, ...params))?.n ?? 0;
      const [empresa, trabajadores, presentes, marcadosHoy, adelantos, dias, cerrada, filasDia, pendientes, ultimas] = await Promise.all([
        leerAjuste(db, 'empresa_nombre'),
        numero('SELECT COUNT(*) AS n FROM trabajadores WHERE activo = 1'),
        numero("SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ? AND estado IN ('presente','medio_dia')", hoy),
        numero('SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ?', hoy),
        numero('SELECT COALESCE(SUM(monto), 0) AS n FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
        numero("SELECT COALESCE(SUM(CASE estado WHEN 'presente' THEN 1 WHEN 'medio_dia' THEN 0.5 ELSE 0 END), 0) AS n FROM asistencias WHERE fecha BETWEEN ? AND ?", desde, hasta),
        planillaCerrada(db, desde),
        db.getAllAsync<{ fecha: string; n: number }>(
          "SELECT fecha, COUNT(*) AS n FROM asistencias WHERE fecha BETWEEN ? AND ? AND estado IN ('presente','medio_dia') GROUP BY fecha",
          desde,
          hasta,
        ),
        db.getAllAsync<Pendiente>(
          `SELECT c.id, c.nombre, o.nombre AS obra,
             (SELECT COUNT(*) FROM trabajadores t WHERE t.cuadrilla_id = c.id AND t.activo = 1) AS miembros,
             (SELECT COUNT(*) FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id WHERE t.cuadrilla_id = c.id AND t.activo = 1 AND a.fecha = ?) AS marcados
           FROM cuadrillas c LEFT JOIN obras o ON o.id = c.obra_id ORDER BY c.nombre COLLATE NOCASE`,
          hoy,
        ),
        db.getAllAsync<Ultima>(
          `SELECT a.id, t.nombre, a.fecha, a.hora, a.estado, a.foto_uri, a.sin_ubicacion FROM asistencias a
           JOIN trabajadores t ON t.id = a.trabajador_id ORDER BY a.fecha DESC, a.hora DESC, a.id DESC LIMIT 4`,
        ),
      ]);
      const tipos = tiposVisibles(preferencias.avisosApagados, puede('ver_planilla'));
      await generarAvisos(db, { contratista: puede('ver_planilla') });
      const [avisos, favoritos] = await Promise.all([contarNoLeidos(db, tipos, yo), listarFavoritos(db)]);
      const aPagar = cerrada ? cerrada.planilla.total : (await calcularPlanilla(db, desde, hasta)).reduce((s, f) => s + f.neto, 0);
      const porDia = INICIALES.map((_, i) => filasDia.find((f) => f.fecha === sumarDias(desde, i))?.n ?? 0);
      setDatos({
        empresa: empresa ?? 'Mi empresa',
        trabajadores,
        presentes,
        marcadosHoy,
        adelantos,
        dias,
        aPagar: Math.round(aPagar * 100) / 100,
        cerrada: !!cerrada,
        porDia,
        pendientes: pendientes.filter((p) => p.miembros > 0),
        ultimas,
        avisos,
        favoritos: favoritos.filter((f) => f.activo).slice(0, 8),
      });
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, [db, preferencias.avisosApagados, puede, yo]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return { datos, error, refrescando, setRefrescando, cargar };
}
