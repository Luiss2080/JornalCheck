import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import { EvidenciaMarca } from '../src/components/asistencia/EvidenciaMarca';
import { FilaMarcado } from '../src/components/asistencia/FilaMarcado';
import { OPCIONES_ESTADO } from '../src/components/asistencia/opciones';
import { useDatosAsistencia } from '../src/components/asistencia/useDatosAsistencia';
import { Camara } from '../src/components/Camara';
import { SelectorFecha } from '../src/components/SelectorFecha';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Cargando, Chips, EncabezadoApp, Hoja, Pantalla, TituloSeccion, useDialogos, type OpcionChip } from '../src/components/ui';
import { corregirAsistencia, guardarAsistencias, MENSAJE_CERRADA, type MarcaGuardada, type Trabajador } from '../src/db/consultas';
import { guardarFoto } from '../src/lib/archivos';
import { ajustarHoras, horaActual, horasPorEstado, MENSAJE_DOBLE, MENSAJE_SIN_UBICACION, validarMarcado } from '../src/lib/asistencia';
import { fechaLarga, sumarDias } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { HORAS_JORNADA } from '../src/lib/pago';
import { imagenes } from '../src/ui/imagenes';
import { useTema } from '../src/ui/tema';
import { espacios } from '../src/ui/tokens';

type Filtro = number | 'todas' | 'sin';

export default function Asistencia() {
  const { c } = useTema();
  const { usuario, puede } = useSesion();
  const { avisar, confirmar, opciones } = useDialogos();
  const params = useLocalSearchParams<{ cuadrilla?: string }>();
  const hoy = hoyISO();

  const [filtro, setFiltro] = useState<Filtro>(params.cuadrilla ? Number(params.cuadrilla) : 'todas');
  const [fecha, setFecha] = useState(hoy);
  const [foto, setFoto] = useState<string | null>(null);
  const [sinFoto, setSinFoto] = useState(false);
  const [camara, setCamara] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const { db, cargado, obras, cuadrillas, trabajadores, marcas, borrador, setBorrador, obraElegida, setObraElegida, cerrada, ubicacion, cargar, buscarUbicacion } = useDatosAsistencia(fecha);

  const esHoy = fecha === hoy;

  const cuadrillaActual = typeof filtro === 'number' ? cuadrillas.find((c) => c.id === filtro) : undefined;
  const obraId = cuadrillaActual?.obra_id ?? obraElegida;
  const visibles = useMemo(
    () => trabajadores.filter((t) => (filtro === 'todas' ? true : filtro === 'sin' ? t.cuadrilla_id == null : t.cuadrilla_id === filtro)),
    [trabajadores, filtro],
  );
  const pendientes = visibles.filter((t) => !marcas[t.id]);
  const marcados = visibles.length - pendientes.length;

  const chipsCuadrilla: OpcionChip<Filtro>[] = [
    { valor: 'todas', texto: 'Todos', contador: trabajadores.length },
    ...cuadrillas.filter((c) => c.miembros > 0).map((c) => ({ valor: c.id as Filtro, texto: c.nombre, contador: c.miembros })),
    ...(trabajadores.some((t) => t.cuadrilla_id == null) ? [{ valor: 'sin' as Filtro, texto: 'Sin cuadrilla' }] : []),
  ];

  function poner(id: number, estado: string) {
    setBorrador((b) => ({ ...b, [id]: { estado, horas: horasPorEstado(estado) } }));
  }
  function horas(id: number, delta: number) {
    setBorrador((b) => ({ ...b, [id]: { ...b[id], horas: ajustarHoras(b[id].horas, delta) } }));
  }
  function todosPresentes() {
    setBorrador((b) => {
      const nuevo = { ...b };
      for (const t of pendientes) nuevo[t.id] = { estado: 'presente', horas: HORAS_JORNADA };
      return nuevo;
    });
  }

  async function corregir(t: Trabajador, marca: MarcaGuardada) {
    if (!puede('corregir_marca')) {
      return avisar({ titulo: MENSAJE_DOBLE, mensaje: `${t.nombre} ya tiene su marca de este día. Solo el contratista puede corregirla.`, icono: 'lock-closed-outline' });
    }
    if (cerrada) return avisar({ titulo: 'Semana cerrada', mensaje: MENSAJE_CERRADA, icono: 'lock-closed-outline' });
    opciones(
      `Corregir a ${t.nombre}`,
      OPCIONES_ESTADO.map((o) => ({
        icono: o.valor === 'presente' ? 'checkmark-circle' : o.valor === 'medio_dia' ? 'contrast' : 'close-circle',
        texto: o.texto,
        detalle: o.valor === marca.estado ? 'Estado actual' : `${horasPorEstado(o.valor)} h`,
        elegida: o.valor === marca.estado,
        onPress: async () => {
          if (o.valor === marca.estado) return;
          const ok = await confirmar({
            titulo: 'Corregir la marca',
            mensaje: `${MENSAJE_DOBLE}: la marca de ${t.nombre} se corrige y queda señalada como «corregida». ¿Cambiar a «${o.texto}»?`,
            icono: 'create-outline',
            textoAceptar: 'Corregir',
          });
          if (!ok) return;
          try {
            await corregirAsistencia(db, marca.id, o.valor, horasPorEstado(o.valor));
            await cargar(fecha);
          } catch (e) {
            void avisar({ titulo: 'No se pudo corregir', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
          }
        },
      })),
      'La corrección queda registrada',
    );
  }

  async function guardar() {
    setError(null);
    if (!puede('marcar')) return;
    const invalido = validarMarcado({ seleccionados: pendientes.length, foto, sinFotoAceptado: sinFoto || !esHoy });
    if (invalido) {
      setError(invalido);
      if (!foto && esHoy && pendientes.length > 0) setCamara(true);
      return;
    }
    if (obraId == null) return setError('Elige la obra donde se marca');
    if (esHoy && ubicacion.estado !== 'ok') {
      const seguir = await confirmar({
        titulo: 'Sin ubicación',
        mensaje: `${MENSAJE_SIN_UBICACION}. La marca quedará señalada «sin ubicación». ¿Marcar igual?`,
        icono: 'location-outline',
        textoAceptar: 'Marcar igual',
      });
      if (!seguir) return;
    }
    setGuardando(true);
    try {
      const uri = foto ? await guardarFoto(foto) : null;
      const r = await guardarAsistencias(
        db,
        obraId,
        fecha,
        pendientes.map((t) => ({ trabajador_id: t.id, ...borrador[t.id] })),
        {
          hora: esHoy ? horaActual() : null,
          foto_uri: uri,
          lat: esHoy && ubicacion.estado === 'ok' ? ubicacion.lat : null,
          lon: esHoy && ubicacion.estado === 'ok' ? ubicacion.lon : null,
          precision_m: esHoy && ubicacion.estado === 'ok' ? ubicacion.precision : null,
          marcado_por: usuario?.usuario ?? null,
        },
      );
      setFoto(null);
      setSinFoto(false);
      await cargar(fecha);
      await avisar({
        titulo: 'Guardado correctamente',
        mensaje: `${r.guardados} ${r.guardados === 1 ? 'marca' : 'marcas'} del ${fechaLarga(fecha)}.${r.omitidos.length ? ` ${r.omitidos.length} ya estaban marcados (${MENSAJE_DOBLE.toLowerCase()}).` : ''}`,
        tipo: 'exito',
      });
    } catch (e) {
      const mensaje = e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'No se pudo guardar. Intenta de nuevo.';
      void avisar({ titulo: 'No se pudo guardar', mensaje, tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Asistencia"
      subtitulo={cargado ? `${marcados} de ${visibles.length} marcados · ${esHoy ? 'hoy' : fechaLarga(fecha)}` : 'Cargando…'}
      onAtras={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );

  if (!cargado) {
    return (
      <Pantalla encabezado={encabezado}>
        <Cargando />
      </Pantalla>
    );
  }
  if (trabajadores.length === 0 || obras.length === 0) {
    const sinObras = obras.length === 0;
    return (
      <Pantalla encabezado={encabezado} barra="asistencia">
        <Aviso
          titulo={sinObras ? 'Primero crea una obra' : 'Todavía no hay trabajadores'}
          mensaje={sinObras ? 'La asistencia se marca en una obra.' : 'Registra a tu cuadrilla con su jornal diario.'}
          imagen={sinObras ? imagenes.vacios.obras : imagenes.vacios.trabajadores}
          accion={puede('gestionar_obras') ? (sinObras ? 'Agregar obra' : 'Agregar trabajador') : undefined}
          onAccion={() => router.push(sinObras ? '/obras' : '/trabajador')}
        />
      </Pantalla>
    );
  }

  const puedeMarcarDia = puede('corregir_marca') || esHoy;

  return (
    <Pantalla
      encabezado={encabezado}
      pie={
        <BotonDegradado
          texto={cerrada ? 'Semana cerrada' : pendientes.length ? `Marcar ${pendientes.length} ${pendientes.length === 1 ? 'trabajador' : 'trabajadores'}` : 'Todos marcados'}
          icono={cerrada ? 'lock-closed' : 'checkmark-done'}
          onPress={guardar}
          cargando={guardando}
          deshabilitado={cerrada || pendientes.length === 0 || !puedeMarcarDia}
        />
      }
    >
      <Aparece>
        <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
          <SelectorFecha
            titulo={esHoy ? `Hoy · ${fechaLarga(fecha)}` : fechaLarga(fecha)}
            detalle={cerrada ? 'Semana cerrada' : esHoy ? 'Con foto y ubicación' : 'Carga atrasada (sin foto)'}
            onAnterior={() => puede('corregir_marca') ? setFecha((f) => sumarDias(f, -1)) : avisar({ titulo: 'Solo el día de hoy', mensaje: 'El capataz marca la asistencia del día. Las cargas atrasadas las hace el contratista.', icono: 'calendar-outline' })}
            onSiguiente={() => setFecha((f) => sumarDias(f, 1))}
            sinSiguiente={fecha >= hoy}
          />
          <Text className="text-[13px] font-negrita text-tinta dark:text-noche-tinta ml-[4px]">Cuadrilla</Text>
          <Chips opciones={chipsCuadrilla} valor={filtro} onCambiar={setFiltro} etiqueta="Filtrar por cuadrilla" />
          {!cuadrillaActual?.obra_id && obras.length > 1 ? (
            <>
              <Text className="text-[13px] font-negrita text-tinta dark:text-noche-tinta ml-[4px]">Obra</Text>
              <Chips opciones={obras.map((o) => ({ valor: o.id, texto: o.nombre, icono: 'business' as const }))} valor={obraElegida} onCambiar={setObraElegida} etiqueta="Obra" />
            </>
          ) : (
            <View className="flex-row items-center gap-[6px] ml-[4px]">
              <Ionicons name="business" size={16} color={c.marca} />
              <Text className="font-negrita text-gris dark:text-noche-gris">{obras.find((o) => o.id === obraId)?.nombre ?? 'Sin obra'}</Text>
            </View>
          )}
        </Hoja>
      </Aparece>

      {cerrada ? (
        <Aviso titulo="Semana cerrada" mensaje={MENSAJE_CERRADA} imagen={imagenes.ilustraciones.planillaCerrada} />
      ) : esHoy && pendientes.length > 0 ? (
        <Aparece indice={1}>
          <EvidenciaMarca
            foto={foto}
            sinFoto={sinFoto}
            error={error}
            ubicacion={ubicacion}
            onCamara={() => setCamara(true)}
            onUsarCamara={() => setSinFoto(false)}
            onReintentarUbicacion={() => void buscarUbicacion()}
          />
        </Aparece>
      ) : null}

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion
          titulo={cuadrillaActual?.nombre ?? (filtro === 'sin' ? 'Sin cuadrilla' : 'Todo el personal')}
          subtitulo={`${pendientes.length} por marcar · ${marcados} marcados`}
          accion={!cerrada && pendientes.length > 0 && puedeMarcarDia ? 'Todos presentes' : undefined}
          onAccion={todosPresentes}
        />
        {visibles.length === 0 ? (
          <Aviso titulo="Nadie en esta cuadrilla" mensaje="Asigna trabajadores a la cuadrilla desde Personal." imagen={imagenes.vacios.cuadrillas} />
        ) : (
          <Hoja relleno={espacios.m}>
            {visibles.map((t, i) => (
              <FilaMarcado
                key={t.id}
                trabajador={t}
                marca={marcas[t.id]}
                borrador={borrador[t.id] ?? { estado: 'presente', horas: HORAS_JORNADA }}
                separador={i > 0}
                editable={!cerrada && puedeMarcarDia}
                onCorregir={() => corregir(t, marcas[t.id])}
                onEstado={(estado) => poner(t.id, estado)}
                onHoras={(delta) => horas(t.id, delta)}
              />
            ))}
          </Hoja>
        )}
      </Aparece>

      <Camara
        visible={camara}
        onCerrar={() => setCamara(false)}
        onFoto={(uri) => {
          setFoto(uri);
          setSinFoto(false);
          setError(null);
          setCamara(false);
        }}
        onSinFoto={() => {
          setSinFoto(true);
          setError(null);
          setCamara(false);
        }}
      />
    </Pantalla>
  );
}
