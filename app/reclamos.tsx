import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Share, View } from 'react-native';

import { useSesion } from '../src/auth';
import { TarjetaReporte } from '../src/components/reclamos/TarjetaReporte';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Campo, Cargando, Chips, EncabezadoApp, Hoja, HojaApp, Pantalla, TituloSeccion, usePantalla, useDialogos } from '../src/components/ui';
import { borrarReporte, cambiarEstadoReporte, crearReporte, ESTADOS_REPORTE, listarReportes, TEMAS_REPORTE, TEMAS_SUGERENCIA, validarReporte, type EstadoReporte, type Reporte } from '../src/db/extras';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Tipo = 'reclamo' | 'sugerencia';
const PASOS: EstadoReporte[] = ['abierto', 'en_revision', 'resuelto'];

/** Reclamos y sugerencias: se anotan en el teléfono, se comparten y el contratista sigue su estado. */
export default function Reclamos() {
  const db = useSQLiteContext();
  const { usuario, puede } = useSesion();
  const { confirmar, opciones, toast, avisar } = useDialogos();
  const { tablet } = usePantalla();
  const gestiona = puede('configurar');
  const [lista, setLista] = useState<Reporte[] | null>(null);
  const [tipo, setTipo] = useState<Tipo>('reclamo');
  const [tema, setTema] = useState('');
  const [detalle, setDetalle] = useState('');
  const [errores, setErrores] = useState<{ tema?: string; detalle?: string }>({});
  const [guardando, setGuardando] = useState(false);
  const [filtro, setFiltro] = useState<'todos' | EstadoReporte>('todos');
  const [respondiendo, setRespondiendo] = useState<Reporte | null>(null);
  const [respuesta, setRespuesta] = useState('');

  const cargar = useCallback(async () => setLista(await listarReportes(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const temas = tipo === 'reclamo' ? TEMAS_REPORTE : TEMAS_SUGERENCIA;

  async function guardar() {
    const e = validarReporte(tema, detalle);
    setErrores(e);
    if (e.tema || e.detalle) return;
    setGuardando(true);
    try {
      await crearReporte(db, { tema, detalle, creadoPor: usuario?.nombre });
      setDetalle('');
      setTema('');
      await cargar();
      toast({ texto: gestiona ? 'Quedó anotado' : 'Enviado al contratista', icono: 'checkmark-circle' });
    } catch {
      void avisar({ titulo: 'No se pudo guardar. Intenta de nuevo.', tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function cambiar(r: Reporte, estado: EstadoReporte, texto?: string) {
    const anterior = r.estado;
    await cambiarEstadoReporte(db, r.id, estado, texto);
    await cargar();
    toast({ texto: `Marcado como «${ESTADOS_REPORTE[estado].texto}»`, icono: 'checkmark-circle', accion: 'Deshacer', onAccion: () => void cambiarEstadoReporte(db, r.id, anterior).then(cargar) });
  }

  async function borrar(r: Reporte) {
    if (!(await confirmar({ titulo: '¿Borrar este reclamo?', mensaje: 'Esta acción no se puede deshacer.', icono: 'trash-outline', textoAceptar: 'Borrar', peligro: true }))) return;
    await borrarReporte(db, r.id);
    await cargar();
    toast({ texto: 'Reclamo borrado', icono: 'trash' });
  }

  function compartir(r: Reporte) {
    void Share.share({ message: `JornalCheck · ${r.tema}\n${r.detalle}\nEstado: ${ESTADOS_REPORTE[r.estado].texto}${r.respuesta ? `\nRespuesta: ${r.respuesta}` : ''}` }).catch(() => undefined);
  }

  function menu(r: Reporte) {
    opciones(r.tema, [
      ...(gestiona
        ? [
            ...PASOS.filter((e) => e !== r.estado).map((e) => ({ icono: e === 'resuelto' ? ('checkmark-done' as const) : e === 'en_revision' ? ('hourglass' as const) : ('refresh' as const), texto: `Marcar como «${ESTADOS_REPORTE[e].texto}»`, onPress: () => void cambiar(r, e) })),
            { icono: 'chatbubble' as const, texto: 'Responder', detalle: 'Quien lo creó recibe un aviso', onPress: () => (setRespuesta(r.respuesta ?? ''), setRespondiendo(r)) },
          ]
        : []),
      { icono: 'share-social', texto: 'Compartir', detalle: 'Por WhatsApp, correo u otra app', onPress: () => compartir(r) },
      ...(gestiona ? [{ icono: 'trash' as const, texto: 'Borrar', peligro: true, onPress: () => void borrar(r) }] : []),
    ]);
  }

  const visibles = (lista ?? []).filter((r) => filtro === 'todos' || r.estado === filtro);
  const encabezado = <EncabezadoApp titulo="Reclamos y sugerencias" subtitulo="Anota y sigue cada caso" onAtras={() => (router.canGoBack() ? router.back() : router.replace('/ajustes'))} />;

  const formulario = (
    <Hoja relleno={espacios.xl} className="gap-l" curva>
      <TituloSeccion titulo="Nuevo" subtitulo={gestiona ? 'Queda guardado en este teléfono' : 'Lo ve el contratista en este teléfono'} />
      <Chips<Tipo>
        etiqueta="Tipo"
        valor={tipo}
        onCambiar={(t) => (setTipo(t), setTema(''))}
        opciones={[
          { valor: 'reclamo', texto: 'Reclamo', icono: 'alert-circle' },
          { valor: 'sugerencia', texto: 'Sugerencia', icono: 'bulb' },
        ]}
      />
      <View style={{ gap: espacios.s }}>
        <Text className="text-[14px] font-negrita text-tinta dark:text-noche-tinta">Tema</Text>
        <Chips opciones={temas.map((t) => ({ valor: t as string, texto: t }))} valor={tema || null} onCambiar={(t) => (setTema(t), setErrores((e) => ({ ...e, tema: undefined })))} etiqueta="Tema" />
        {errores.tema ? <Text className="text-[13px] text-peligro dark:text-noche-peligro">{errores.tema}</Text> : null}
      </View>
      <Campo
        etiqueta={tipo === 'reclamo' ? '¿Qué pasó?' : '¿Qué se te ocurre?'}
        icono="chatbox-ellipses"
        placeholder={tipo === 'reclamo' ? 'Ej.: la foto de la cuadrilla no se guardó' : 'Ej.: poder marcar por obra y no por cuadrilla'}
        value={detalle}
        onChangeText={(t) => (setDetalle(t), errores.detalle ? setErrores((e) => ({ ...e, detalle: undefined })) : undefined)}
        error={errores.detalle}
        multiline
        maxLength={500}
        ayuda={`${detalle.trim().length} de 500 caracteres`}
      />
      <BotonDegradado texto="Guardar" icono="checkmark" onPress={() => void guardar()} cargando={guardando} />
    </Hoja>
  );

  const listado = (
    <View className="gap-m">
      <Chips<'todos' | EstadoReporte>
        etiqueta="Filtrar por estado"
        valor={filtro}
        onCambiar={setFiltro}
        opciones={[{ valor: 'todos', texto: 'Todos', contador: lista?.length }, ...PASOS.map((e) => ({ valor: e, texto: ESTADOS_REPORTE[e].texto, contador: (lista ?? []).filter((r) => r.estado === e).length }))]}
      />
      {!lista ? (
        <Cargando filas={3} />
      ) : visibles.length === 0 ? (
        <Aviso titulo="Sin reclamos" mensaje="Cuando anotes un problema o una idea, aquí ves su estado." imagen={imagenes.vacios.ayuda} />
      ) : (
        visibles.map((r, i) => (
          <Aparece key={r.id} indice={i}>
            <TarjetaReporte reporte={r} onPress={() => menu(r)} />
          </Aparece>
        ))
      )}
    </View>
  );

  return (
    <Pantalla encabezado={encabezado}>
      {tablet ? (
        <View className="flex-row items-start gap-l">
          <View className="flex-1">{formulario}</View>
          <View className="flex-1">{listado}</View>
        </View>
      ) : (
        <>
          <Aparece>{formulario}</Aparece>
          <Aparece indice={1}>{listado}</Aparece>
        </>
      )}

      <HojaApp visible={!!respondiendo} titulo="Responder" subtitulo={respondiendo?.detalle} onCerrar={() => setRespondiendo(null)}>
        <View style={{ gap: espacios.m, paddingTop: espacios.m }}>
          <Campo etiqueta="Respuesta" icono="chatbubble" placeholder="Ej.: ya corregí la marca" value={respuesta} onChangeText={setRespuesta} maxLength={200} />
          <BotonDegradado
            texto="Responder y marcar como resuelto"
            icono="checkmark-done"
            onPress={() => {
              if (respondiendo) void cambiar(respondiendo, 'resuelto', respuesta);
              setRespondiendo(null);
            }}
          />
        </View>
      </HojaApp>
    </Pantalla>
  );
}
