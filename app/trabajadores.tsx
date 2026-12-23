import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import {
  Aparece,
  Aviso,
  BotonDegradado,
  BotonRedondo,
  Buscador,
  Cargando,
  Chips,
  EncabezadoApp,
  Hoja,
  Insignia,
  OpcionHoja,
  ListaHojas, Pantalla,
  TituloSeccion,
  type OpcionChip,
} from '../src/components/ui';
import { listarCuadrillas, listarFichas, type Cuadrilla, type TrabajadorFicha } from '../src/db/consultas';
import { paginar, POR_PAGINA } from '../src/lib/listas';
import { nombreOficio } from '../src/ui/estados';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Filtro = number | 'todos' | 'sin' | 'baja';

const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Trabajadores() {
  const db = useSQLiteContext();
  const { puede } = useSesion();
  const [fichas, setFichas] = useState<TrabajadorFicha[] | null>(null);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [error, setError] = useState(false);
  const [paginas, setPaginas] = useState(1);

  const cargar = useCallback(async () => {
    try {
      setError(false);
      const [f, c] = await Promise.all([listarFichas(db), listarCuadrillas(db)]);
      setFichas(f);
      setCuadrillas(c);
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return (fichas ?? []).filter((f) => {
      if (filtro === 'baja' ? f.activo : !f.activo) return false;
      if (typeof filtro === 'number' && f.cuadrilla_id !== filtro) return false;
      if (filtro === 'sin' && f.cuadrilla_id != null) return false;
      return !q || normalizar(`${f.nombre} ${nombreOficio(f.oficio)} ${f.cuadrilla ?? ''} ${f.documento ?? ''}`).includes(q);
    });
  }, [fichas, busqueda, filtro]);

  // Con muchas personas la lista se pinta de a 50; al buscar o filtrar vuelve a la primera página.
  const { visibles: pagina, quedan } = paginar(visibles, paginas);
  const cambiarBusqueda = (t: string) => {
    setBusqueda(t);
    setPaginas(1);
  };
  const cambiarFiltro = (f: Filtro) => {
    setFiltro(f);
    setPaginas(1);
  };

  const activos = (fichas ?? []).filter((f) => f.activo).length;
  const bajas = (fichas ?? []).length - activos;
  const chips: OpcionChip<Filtro>[] = [
    { valor: 'todos', texto: 'Activos', contador: activos },
    ...cuadrillas.map((c) => ({ valor: c.id as Filtro, texto: c.nombre, contador: c.miembros })),
    ...((fichas ?? []).some((f) => f.activo && f.cuadrilla_id == null) ? [{ valor: 'sin' as Filtro, texto: 'Sin cuadrilla' }] : []),
    ...(bajas ? [{ valor: 'baja' as Filtro, texto: 'De baja', contador: bajas }] : []),
  ];

  const encabezado = (
    <EncabezadoApp
      titulo="Personal"
      subtitulo={fichas ? `${activos} trabajadores activos · ${cuadrillas.length} cuadrillas` : 'Cargando…'}
      acciones={
        puede('gestionar_personal') ? (
          <>
            <BotonRedondo icono="people-circle-outline" etiqueta="Cuadrillas" onPress={() => router.push('/cuadrillas')} />
            <BotonRedondo icono="person-add" etiqueta="Agregar trabajador" onPress={() => router.push('/trabajador')} />
          </>
        ) : undefined
      }
    />
  );

  return (
    <Pantalla encabezado={encabezado} barra="trabajadores">
      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Intenta de nuevo." icono="alert-circle-outline" accion="Reintentar" onAccion={() => void cargar()} />
      ) : !fichas ? (
        <Cargando />
      ) : fichas.length === 0 ? (
        <Aviso
          titulo="Todavía no hay trabajadores"
          mensaje="Registra a tu cuadrilla con su oficio y jornal diario para marcar asistencia y pagar la planilla."
          imagen={imagenes.vacios.trabajadores}
          accion={puede('gestionar_personal') ? 'Agregar trabajador' : undefined}
          iconoAccion="person-add"
          onAccion={() => router.push('/trabajador')}
        />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
              <Buscador valor={busqueda} onCambiar={cambiarBusqueda} placeholder="Buscar por nombre, oficio o CI" />
              <Chips opciones={chips} valor={filtro} onCambiar={cambiarFiltro} etiqueta="Filtrar por cuadrilla" />
            </Hoja>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo={filtro === 'baja' ? 'Dados de baja' : 'Trabajadores'} subtitulo={`${visibles.length} ${visibles.length === 1 ? 'resultado' : 'resultados'}`} />
            {visibles.length === 0 ? (
              <Aviso titulo="Sin resultados" mensaje={busqueda ? `No hay nadie que coincida con «${busqueda}».` : 'No hay trabajadores en este filtro.'} imagen={imagenes.vacios.busqueda} accion={busqueda ? 'Borrar búsqueda' : undefined} onAccion={() => setBusqueda('')} />
            ) : (
              <ListaHojas>
                {pagina.map((f) => (
                  <View key={f.id}>
                    <OpcionHoja
                      icono="person"
                      imagen={imagenOficio(f.oficio)}
                      texto={f.nombre}
                      detalle={`${nombreOficio(f.oficio)} · ${f.cuadrilla ?? 'Sin cuadrilla'} · Bs ${f.jornal_diario}/día`}
                      derecha={f.activo ? undefined : <Insignia texto="De baja" tono="neutro" />}
                      onPress={() => router.push({ pathname: '/ficha/[id]', params: { id: String(f.id) } })}
                    />
                  </View>
                ))}
              </ListaHojas>
            )}
            {quedan > 0 ? <BotonDegradado texto={`Ver ${Math.min(quedan, POR_PAGINA)} más (quedan ${quedan})`} icono="chevron-down" variante="contorno" onPress={() => setPaginas((p) => p + 1)} /> : null}
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}
