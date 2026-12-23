import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Camara } from '../src/components/Camara';
import { SelectorFecha } from '../src/components/SelectorFecha';
import { Text } from '../src/components/Texto';
import {
  Aparece,
  Aviso,
  BotonDegradado,
  Cargando,
  Chips,
  EncabezadoApp,
  Hoja,
  Insignia,
  Pantalla,
  Separador,
  TituloSeccion,
  useDialogos,
  type OpcionChip,
} from '../src/components/ui';
import {
  corregirAsistencia,
  guardarAsistencias,
  listarCuadrillas,
  listarObras,
  listarTrabajadores,
  marcasDelDia,
  planillaQueContiene,
  MENSAJE_CERRADA,
  type Cuadrilla,
  type MarcaGuardada,
  type Obra,
  type Trabajador,
} from '../src/db/consultas';
import { guardarFoto } from '../src/lib/archivos';
import { ajustarHoras, horaActual, horasPorEstado, MENSAJE_DOBLE, MENSAJE_SIN_UBICACION, textoUbicacion, validarMarcado } from '../src/lib/asistencia';
import { fechaLarga, sumarDias } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { HORAS_JORNADA } from '../src/lib/pago';
import { obtenerUbicacion, type Ubicacion } from '../src/lib/ubicacion';
import { colores } from '../src/theme';
import { ESTADOS, nombreOficio } from '../src/ui/estados';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

type Borrador = Record<number, { estado: string; horas: number }>;
type Filtro = number | 'todas' | 'sin';

const OPCIONES_ESTADO = [
  { valor: 'presente', texto: 'Presente', color: colores.exito },
  { valor: 'medio_dia', texto: 'Medio día', color: colores.primario },
  { valor: 'falta', texto: 'Falta', color: colores.peligro },
] as const;

export default function Asistencia() {
  const db = useSQLiteContext();
  const { usuario, puede } = useSesion();
  const { avisar, confirmar, opciones } = useDialogos();
  const params = useLocalSearchParams<{ cuadrilla?: string }>();
  const hoy = hoyISO();

  const [cargado, setCargado] = useState(false);
  const [obras, setObras] = useState<Obra[]>([]);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [marcas, setMarcas] = useState<Record<number, MarcaGuardada>>({});
  const [borrador, setBorrador] = useState<Borrador>({});
  const [filtro, setFiltro] = useState<Filtro>(params.cuadrilla ? Number(params.cuadrilla) : 'todas');
  const [obraElegida, setObraElegida] = useState<number | null>(null);
  const [fecha, setFecha] = useState(hoy);
  const [cerrada, setCerrada] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [sinFoto, setSinFoto] = useState(false);
  const [camara, setCamara] = useState(false);
  const [ubicacion, setUbicacion] = useState<Ubicacion>({ estado: 'buscando' });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const esHoy = fecha === hoy;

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
          <Text style={estilos.subtitulo}>Cuadrilla</Text>
          <Chips opciones={chipsCuadrilla} valor={filtro} onCambiar={setFiltro} etiqueta="Filtrar por cuadrilla" />
          {!cuadrillaActual?.obra_id && obras.length > 1 ? (
            <>
              <Text style={estilos.subtitulo}>Obra</Text>
              <Chips opciones={obras.map((o) => ({ valor: o.id, texto: o.nombre, icono: 'business' as const }))} valor={obraElegida} onCambiar={setObraElegida} etiqueta="Obra" />
            </>
          ) : (
            <View style={estilos.obraFila}>
              <Ionicons name="business" size={16} color={colores.secundario} />
              <Text style={estilos.obraTexto}>{obras.find((o) => o.id === obraId)?.nombre ?? 'Sin obra'}</Text>
            </View>
          )}
        </Hoja>
      </Aparece>

      {cerrada ? (
        <Aviso titulo="Semana cerrada" mensaje={MENSAJE_CERRADA} imagen={imagenes.ilustraciones.planillaCerrada} />
      ) : esHoy && pendientes.length > 0 ? (
        <Aparece indice={1}>
          <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Evidencia de la marca" subtitulo="Foto de la cuadrilla, hora y ubicación" />
            {foto ? (
              <View>
                <Image source={{ uri: foto }} style={estilos.foto} resizeMode="cover" accessibilityLabel="Foto de la cuadrilla" />
                <Pressable accessibilityRole="button" onPress={() => setCamara(true)} style={estilos.repetir}>
                  <Ionicons name="camera-reverse" size={16} color={colores.blanco} />
                  <Text style={estilos.repetirTexto}>Repetir foto</Text>
                </Pressable>
              </View>
            ) : sinFoto ? (
              <View style={estilos.sinFoto}>
                <Ionicons name="eye-off-outline" size={20} color={colores.secundario} />
                <Text style={estilos.sinFotoTexto}>Se marcará sin foto (cámara no disponible). Quedará señalado.</Text>
                <Pressable accessibilityRole="button" onPress={() => setSinFoto(false)} hitSlop={8}>
                  <Text style={estilos.enlace}>Usar cámara</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Tomar foto de la cuadrilla" onPress={() => setCamara(true)} style={[estilos.zonaFoto, error && !foto ? { borderColor: colores.peligro } : null]}>
                <Image source={imagenes.ilustraciones.marcadoCamara} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
                <View style={estilos.tomarFila}>
                  <Ionicons name="camera" size={20} color={colores.secundario} />
                  <Text style={estilos.tomarTexto}>Tomar foto de la cuadrilla</Text>
                </View>
              </Pressable>
            )}
            <View style={estilos.datoFila}>
              <View style={[estilos.datoIcono, ubicacion.estado === 'ok' ? { backgroundColor: '#DCFCE7' } : null]}>
                <Ionicons name={ubicacion.estado === 'ok' ? 'location' : 'location-outline'} size={18} color={ubicacion.estado === 'ok' ? colores.exito : colores.secundario} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.datoTitulo}>
                  {ubicacion.estado === 'buscando' ? 'Buscando ubicación…' : ubicacion.estado === 'ok' ? 'Ubicación lista' : ubicacion.estado === 'denegada' ? 'Sin permiso de ubicación' : 'Sin ubicación'}
                </Text>
                <Text style={estilos.datoTexto}>
                  {ubicacion.estado === 'ok' ? textoUbicacion(ubicacion.lat, ubicacion.lon, ubicacion.precision) : ubicacion.estado === 'buscando' ? 'Esperando al GPS' : MENSAJE_SIN_UBICACION}
                </Text>
              </View>
              {ubicacion.estado !== 'ok' && ubicacion.estado !== 'buscando' ? (
                <Pressable accessibilityRole="button" onPress={() => void buscarUbicacion()} hitSlop={8}>
                  <Text style={estilos.enlace}>Reintentar</Text>
                </Pressable>
              ) : null}
            </View>
            <View style={estilos.datoFila}>
              <View style={estilos.datoIcono}>
                <Ionicons name="time-outline" size={18} color={colores.secundario} />
              </View>
              <Text style={[estilos.datoTitulo, { flex: 1 }]}>Hora de la marca: {horaActual()}</Text>
            </View>
            {error ? (
              <View style={estilos.error} accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle" size={16} color={colores.peligro} />
                <Text style={estilos.errorTexto}>{error}</Text>
              </View>
            ) : null}
          </Hoja>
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
            {visibles.map((t, i) => {
              const marca = marcas[t.id];
              const b = borrador[t.id] ?? { estado: 'presente', horas: HORAS_JORNADA };
              const extra = Math.max(0, b.horas - HORAS_JORNADA);
              return (
                <View key={t.id}>
                  {i > 0 ? <Separador /> : null}
                  <View style={estilos.fila}>
                    <View style={estilos.cabezaFila}>
                      <View style={estilos.avatar}>
                        <Image source={imagenOficio(t.oficio)} style={estilos.avatarImagen} accessibilityIgnoresInvertColors />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={estilos.nombre} numberOfLines={1}>
                          {t.nombre}
                        </Text>
                        <Text style={estilos.detalle} numberOfLines={1}>
                          {nombreOficio(t.oficio)} · Bs {t.jornal_diario}/día
                        </Text>
                      </View>
                      {marca ? (
                        <Pressable accessibilityRole="button" accessibilityLabel={`${t.nombre}: ${ESTADOS[marca.estado]?.texto}. Ya marcado`} onPress={() => corregir(t, marca)} style={estilos.marcado}>
                          <Insignia texto={ESTADOS[marca.estado]?.texto ?? marca.estado} tono={ESTADOS[marca.estado]?.tono ?? 'neutro'} icono="lock-closed" />
                          <Text style={estilos.hora}>
                            {marca.hora ?? 'Manual'}
                            {marca.horas > HORAS_JORNADA ? ` · +${marca.horas - HORAS_JORNADA} h` : ''}
                            {marca.corregida ? ' · corregida' : ''}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {!marca && !cerrada && puedeMarcarDia ? (
                      <>
                        <View style={estilos.estados} accessibilityRole="radiogroup" accessibilityLabel={`Estado de ${t.nombre}`}>
                          {OPCIONES_ESTADO.map((o) => {
                            const activo = b.estado === o.valor;
                            return (
                              <Pressable
                                key={o.valor}
                                accessibilityRole="radio"
                                accessibilityLabel={`${t.nombre}: ${o.texto}`}
                                accessibilityState={{ selected: activo }}
                                onPress={() => poner(t.id, o.valor)}
                                style={[estilos.estado, activo && { backgroundColor: o.color, borderColor: o.color }]}
                              >
                                <Text style={[estilos.estadoTexto, activo && { color: colores.blanco }]}>{o.texto}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                        {b.estado === 'presente' ? (
                          <View style={estilos.horas}>
                            <Text style={estilos.horasTexto}>
                              {b.horas} h{extra > 0 ? <Text style={estilos.extra}>{`  +${extra} h extra`}</Text> : null}
                            </Text>
                            <View style={estilos.paso}>
                              <Pressable accessibilityRole="button" accessibilityLabel={`Menos horas para ${t.nombre}`} onPress={() => horas(t.id, -1)} style={estilos.pasoBoton}>
                                <Ionicons name="remove" size={20} color={colores.secundario} />
                              </Pressable>
                              <Pressable accessibilityRole="button" accessibilityLabel={`Más horas para ${t.nombre}`} onPress={() => horas(t.id, 1)} style={estilos.pasoBoton}>
                                <Ionicons name="add" size={20} color={colores.secundario} />
                              </Pressable>
                            </View>
                          </View>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                </View>
              );
            })}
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

const estilos = StyleSheet.create({
  subtitulo: { fontSize: 13, fontFamily: fuentes.negrita, color: neutros.tinta, marginLeft: 4 },
  obraFila: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 4 },
  obraTexto: { fontFamily: fuentes.negrita, color: neutros.gris },
  zonaFoto: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colores.claro, borderRadius: radios.boton, backgroundColor: '#FFFBEB', padding: espacios.m, alignItems: 'center', gap: espacios.s },
  ilustracion: { width: '100%', height: 130 },
  tomarFila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tomarTexto: { fontFamily: fuentes.extra, color: colores.secundario, fontSize: 15 },
  foto: { width: '100%', height: 200, borderRadius: radios.boton, backgroundColor: neutros.fondoClaro },
  repetir: { position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(15,23,42,0.75)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  repetirTexto: { color: colores.blanco, fontFamily: fuentes.extra, fontSize: 13 },
  sinFoto: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colores.crema, borderRadius: radios.campo, padding: espacios.m },
  sinFotoTexto: { flex: 1, color: colores.secundario, fontFamily: fuentes.negrita, fontSize: 13 },
  enlace: { color: colores.secundario, fontFamily: fuentes.extra, fontSize: 14 },
  datoFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  datoIcono: { width: 36, height: 36, borderRadius: 18, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  datoTitulo: { fontFamily: fuentes.extra, color: neutros.tinta, fontSize: 14 },
  datoTexto: { color: neutros.gris, fontSize: 12.5 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF2F2', borderRadius: radios.campo, padding: 10 },
  errorTexto: { flex: 1, color: colores.peligro, fontFamily: fuentes.negrita, fontSize: 13 },
  fila: { paddingVertical: espacios.m, gap: espacios.s },
  cabezaFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  avatar: { width: 46, height: 46, borderRadius: radios.icono, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  avatarImagen: { width: 40, height: 40 },
  nombre: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  detalle: { fontSize: 12.5, color: neutros.gris },
  marcado: { alignItems: 'flex-end', gap: 3 },
  hora: { fontSize: 11.5, color: neutros.gris },
  estados: { flexDirection: 'row', gap: 6 },
  estado: { flex: 1, minHeight: 42, borderRadius: radios.pildora, borderWidth: 1.5, borderColor: neutros.linea, backgroundColor: neutros.fondoClaro, alignItems: 'center', justifyContent: 'center' },
  estadoTexto: { fontFamily: fuentes.extra, color: neutros.gris, fontSize: 13 },
  horas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  horasTexto: { color: neutros.tinta, fontFamily: fuentes.negrita },
  extra: { color: colores.secundario, fontFamily: fuentes.extra },
  paso: { flexDirection: 'row', gap: 8 },
  pasoBoton: { width: 44, height: 38, borderRadius: radios.pildora, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
});
