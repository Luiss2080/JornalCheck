import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Camara } from '../src/components/Camara';
import { SelectorFecha } from '../src/components/SelectorFecha';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Cargando, Chips, EncabezadoApp, Hoja, Insignia, Pantalla, Separador, TituloSeccion, useDialogos, type OpcionChip } from '../src/components/ui';
import { corregirAsistencia, guardarAsistencias, listarCuadrillas, listarObras, listarTrabajadores, marcasDelDia, planillaQueContiene, MENSAJE_CERRADA, type Cuadrilla, type MarcaGuardada, type Obra, type Trabajador } from '../src/db/consultas';
import { guardarFoto } from '../src/lib/archivos';
import { ajustarHoras, horaActual, horasPorEstado, MENSAJE_DOBLE, MENSAJE_SIN_UBICACION, textoUbicacion, validarMarcado } from '../src/lib/asistencia';
import { fechaLarga, sumarDias } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { HORAS_JORNADA } from '../src/lib/pago';
import { obtenerUbicacion, type Ubicacion } from '../src/lib/ubicacion';
import { colores } from '../src/theme';
import { ESTADOS, nombreOficio } from '../src/ui/estados';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { useTema } from '../src/ui/tema';
import { espacios, radios } from '../src/ui/tokens';

type Borrador = Record<number, { estado: string; horas: number }>;
type Filtro = number | 'todas' | 'sin';

const OPCIONES_ESTADO = [
  { valor: 'presente', texto: 'Presente', color: colores.exito },
  { valor: 'medio_dia', texto: 'Medio día', color: colores.primario },
  { valor: 'falta', texto: 'Falta', color: colores.peligro },
] as const;

export default function Asistencia() {
  const { c } = useTema();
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
          <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Evidencia de la marca" subtitulo="Foto de la cuadrilla, hora y ubicación" />
            {foto ? (
              <View>
                <Image source={{ uri: foto }} style={estilos.foto} resizeMode="cover" accessibilityLabel="Foto de la cuadrilla" />
                <Pressable accessibilityRole="button" onPress={() => setCamara(true)} className="absolute right-[10px] bottom-[10px] flex-row items-center gap-[6px] bg-[rgba(15,23,42,0.75)] rounded-pildora px-[12px] py-[8px]">
                  <Ionicons name="camera-reverse" size={16} color={colores.blanco} />
                  <Text className="text-white font-extra text-[13px]">Repetir foto</Text>
                </Pressable>
              </View>
            ) : sinFoto ? (
              <View className="flex-row items-center gap-[8px] bg-crema dark:bg-noche-crema rounded-campo p-[12px]">
                <Ionicons name="eye-off-outline" size={20} color={c.marca} />
                <Text className="flex-1 text-secundario dark:text-noche-marca font-negrita text-[13px]">Se marcará sin foto (cámara no disponible). Quedará señalado.</Text>
                <Pressable accessibilityRole="button" onPress={() => setSinFoto(false)} hitSlop={8}>
                  <Text className="text-secundario dark:text-noche-marca font-extra text-[14px]">Usar cámara</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Tomar foto de la cuadrilla" onPress={() => setCamara(true)} className="border-[1.5px] border-dashed border-claro rounded-boton bg-[#FFFBEB] dark:bg-noche-crema p-[12px] items-center gap-[8px]" style={error && !foto ? { borderColor: colores.peligro } : null}>
                <Image source={imagenes.ilustraciones.marcadoCamara} style={estilos.ilustracion} resizeMode="contain" accessibilityIgnoresInvertColors />
                <View className="flex-row items-center gap-[8px]">
                  <Ionicons name="camera" size={20} color={c.marca} />
                  <Text className="font-extra text-secundario dark:text-noche-marca text-[15px]">Tomar foto de la cuadrilla</Text>
                </View>
              </Pressable>
            )}
            <View className="flex-row items-center gap-[12px]">
              <View className="w-[36px] h-[36px] rounded-boton bg-crema dark:bg-noche-crema items-center justify-center" style={ubicacion.estado === 'ok' ? { backgroundColor: '#DCFCE7' } : null}>
                <Ionicons name={ubicacion.estado === 'ok' ? 'location' : 'location-outline'} size={18} color={ubicacion.estado === 'ok' ? colores.exito : colores.secundario} />
              </View>
              <View style={{ flex: 1 }}>
                <Text className="font-extra text-tinta dark:text-noche-tinta text-[14px]">
                  {ubicacion.estado === 'buscando' ? 'Buscando ubicación…' : ubicacion.estado === 'ok' ? 'Ubicación lista' : ubicacion.estado === 'denegada' ? 'Sin permiso de ubicación' : 'Sin ubicación'}
                </Text>
                <Text className="text-gris dark:text-noche-gris text-[12.5px]">
                  {ubicacion.estado === 'ok' ? textoUbicacion(ubicacion.lat, ubicacion.lon, ubicacion.precision) : ubicacion.estado === 'buscando' ? 'Esperando al GPS' : MENSAJE_SIN_UBICACION}
                </Text>
              </View>
              {ubicacion.estado !== 'ok' && ubicacion.estado !== 'buscando' ? (
                <Pressable accessibilityRole="button" onPress={() => void buscarUbicacion()} hitSlop={8}>
                  <Text className="text-secundario dark:text-noche-marca font-extra text-[14px]">Reintentar</Text>
                </Pressable>
              ) : null}
            </View>
            <View className="flex-row items-center gap-[12px]">
              <View className="w-[36px] h-[36px] rounded-boton bg-crema dark:bg-noche-crema items-center justify-center">
                <Ionicons name="time-outline" size={18} color={c.marca} />
              </View>
              <Text className="font-extra text-tinta dark:text-noche-tinta text-[14px]" style={{ flex: 1 }}>Hora de la marca: {horaActual()}</Text>
            </View>
            {error ? (
              <View className="flex-row items-center gap-[6px] bg-peligro-claro dark:bg-noche-peligro-claro rounded-campo p-[10px]" accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle" size={16} color={colores.peligro} />
                <Text className="flex-1 text-peligro dark:text-noche-peligro font-negrita text-[13px]">{error}</Text>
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
                  <View className="py-[12px] gap-[8px]">
                    <View className="flex-row items-center gap-[12px]">
                      <View className="w-[46px] h-[46px] rounded-icono bg-crema dark:bg-noche-crema items-center justify-center">
                        <Image source={imagenOficio(t.oficio)} style={estilos.avatarImagen} accessibilityIgnoresInvertColors />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text className="text-[15.5px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                          {t.nombre}
                        </Text>
                        <Text className="text-[12.5px] text-gris dark:text-noche-gris" numberOfLines={1}>
                          {nombreOficio(t.oficio)} · Bs {t.jornal_diario}/día
                        </Text>
                      </View>
                      {marca ? (
                        <Pressable accessibilityRole="button" accessibilityLabel={`${t.nombre}: ${ESTADOS[marca.estado]?.texto}. Ya marcado`} onPress={() => corregir(t, marca)} className="items-end gap-[3px]">
                          <Insignia texto={ESTADOS[marca.estado]?.texto ?? marca.estado} tono={ESTADOS[marca.estado]?.tono ?? 'neutro'} icono="lock-closed" />
                          <Text className="text-[11.5px] text-gris dark:text-noche-gris">
                            {marca.hora ?? 'Manual'}
                            {marca.horas > HORAS_JORNADA ? ` · +${marca.horas - HORAS_JORNADA} h` : ''}
                            {marca.corregida ? ' · corregida' : ''}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {!marca && !cerrada && puedeMarcarDia ? (
                      <>
                        <View className="flex-row gap-[6px]" accessibilityRole="radiogroup" accessibilityLabel={`Estado de ${t.nombre}`}>
                          {OPCIONES_ESTADO.map((o) => {
                            const activo = b.estado === o.valor;
                            return (
                              <Pressable
                                key={o.valor}
                                accessibilityRole="radio"
                                accessibilityLabel={`${t.nombre}: ${o.texto}`}
                                accessibilityState={{ selected: activo }}
                                onPress={() => poner(t.id, o.valor)}
                                className="flex-1 min-h-[42px] rounded-pildora border-[1.5px] border-linea dark:border-noche-linea bg-fondo-claro dark:bg-noche-fondo items-center justify-center" style={activo && { backgroundColor: o.color, borderColor: o.color }}
                              >
                                <Text className="font-extra text-gris dark:text-noche-gris text-[13px]" style={activo && { color: colores.blanco }}>{o.texto}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                        {b.estado === 'presente' ? (
                          <View className="flex-row items-center justify-between">
                            <Text className="text-tinta dark:text-noche-tinta font-negrita">
                              {b.horas} h{extra > 0 ? <Text className="text-secundario dark:text-noche-marca font-extra">{`  +${extra} h extra`}</Text> : null}
                            </Text>
                            <View className="flex-row gap-[8px]">
                              <Pressable accessibilityRole="button" accessibilityLabel={`Menos horas para ${t.nombre}`} onPress={() => horas(t.id, -1)} hitSlop={4} className="w-[44px] h-[38px] rounded-pildora bg-crema dark:bg-noche-crema items-center justify-center">
                                <Ionicons name="remove" size={20} color={c.marca} />
                              </Pressable>
                              <Pressable accessibilityRole="button" accessibilityLabel={`Más horas para ${t.nombre}`} onPress={() => horas(t.id, 1)} hitSlop={4} className="w-[44px] h-[38px] rounded-pildora bg-crema dark:bg-noche-crema items-center justify-center">
                                <Ionicons name="add" size={20} color={c.marca} />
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
  ilustracion: { width: '100%', height: 130 },
  foto: { width: '100%', height: 200, borderRadius: radios.boton, backgroundColor: 'rgba(148,163,184,0.18)' },
  avatarImagen: { width: 40, height: 40 },
});
