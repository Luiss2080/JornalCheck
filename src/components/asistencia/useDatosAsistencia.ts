import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { MarcaBorrador } from './opciones';
import { listarCuadrillas, listarObras, listarTrabajadores, marcasDelDia, planillaQueContiene, type Cuadrilla, type MarcaGuardada, type Obra, type Trabajador } from '../../db/consultas';
import { HORAS_JORNADA } from '../../lib/pago';
import { obtenerUbicacion, type Ubicacion } from '../../lib/ubicacion';

export type Borrador = Record<number, MarcaBorrador>;

/** Obras, cuadrillas, trabajadores y marcas del día elegido; se recargan al volver a la pantalla. */
export function useDatosAsistencia(fecha: string) {
  const db = useSQLiteContext();
  const [cargado, setCargado] = useState(false);
  const [obras, setObras] = useState<Obra[]>([]);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [marcas, setMarcas] = useState<Record<number, MarcaGuardada>>({});
  const [borrador, setBorrador] = useState<Borrador>({});
  const [obraElegida, setObraElegida] = useState<number | null>(null);
  const [cerrada, setCerrada] = useState(false);
  const [ubicacion, setUbicacion] = useState<Ubicacion>({ estado: 'buscando' });

  const cargar = useCallback(
    async (dia: string) => {
      const [o, c, t, m, p] = await Promise.all([listarObras(db, dia), listarCuadrillas(db), listarTrabajadores(db), marcasDelDia(db, dia), planillaQueContiene(db, dia)]);
      setObras(o);
      setCuadrillas(c);
      setTrabajadores(t);
      setMarcas(Object.fromEntries(m.map((x) => [x.trabajador_id, x])));
      setBorrador((b) => {
        const nuevo: Borrador = {};
        for (const x of t) nuevo[x.id] = b[x.id] ?? { estado: 'presente', horas: HORAS_JORNADA };
        return nuevo;
      });
      setObraElegida((actual) => (actual && o.some((x) => x.id === actual) ? actual : (o[0]?.id ?? null)));
      setCerrada(!!p);
      setCargado(true);
    },
    [db],
  );

  const buscarUbicacion = useCallback(async () => {
    setUbicacion({ estado: 'buscando' });
    setUbicacion(await obtenerUbicacion());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar(fecha);
    }, [cargar, fecha]),
  );
  useFocusEffect(
    useCallback(() => {
      void buscarUbicacion();
    }, [buscarUbicacion]),
  );

  return { db, cargado, obras, cuadrillas, trabajadores, marcas, borrador, setBorrador, obraElegida, setObraElegida, cerrada, ubicacion, cargar, buscarUbicacion };
}
