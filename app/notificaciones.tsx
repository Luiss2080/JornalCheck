import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Cargando, Chips, Deslizable, EncabezadoApp, Grilla, Hoja, IconoMarca, Pantalla, Pulsa, useDialogos } from '../src/components/ui';
import { borrarAviso, generarAvisos, listarAvisos, marcarLeido, marcarTodosLeidos, TIPOS, TIPOS_AVISO, type Aviso as AvisoDatos, type TipoAviso } from '../src/db/extras';
import { agruparPorFecha, tituloFecha } from '../src/lib/listas';
import { hoyISO } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Filtro = 'todas' | 'sin_leer' | TipoAviso;

export default function Notificaciones() {
  const db = useSQLiteContext();
  const { puede, preferencias } = useSesion();
  const { opciones, toast } = useDialogos();
  const [lista, setLista] = useState<AvisoDatos[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [refrescando, setRefrescando] = useState(false);
  const tipos = useMemo(() => TIPOS.filter((t) => !preferencias.avisosApagados.includes(t)), [preferencias.avisosApagados]);

  const cargar = useCallback(async () => {
    await generarAvisos(db, { contratista: puede('ver_planilla') });
    setLista(await listarAvisos(db, tipos));
  }, [db, puede, tipos]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const visibles = (lista ?? []).filter((a) => (filtro === 'todas' ? true : filtro === 'sin_leer' ? !a.leido : a.tipo === filtro));
  const sinLeer = (lista ?? []).filter((a) => !a.leido).length;
  const grupos = agruparPorFecha(visibles.map((a) => ({ ...a, fecha: a.creado_en.slice(0, 10) })));
  const hoy = hoyISO();

  async function abrir(a: AvisoDatos) {
    if (!a.leido) await marcarLeido(db, a.id);
    if (a.ruta) router.push(a.ruta as Href);
    else void cargar();
  }

  async function alternarLeido(a: AvisoDatos) {
    await marcarLeido(db, a.id, !a.leido);
    await cargar();
  }

  async function borrar(a: AvisoDatos) {
    await borrarAviso(db, a.id);
    await cargar();
    toast({
      texto: 'Aviso borrado',
      icono: 'trash',
      accion: 'Deshacer',
      onAccion: async () => {
        await borrarAviso(db, a.id, false);
        await cargar();
      },
    });
  }

  async function todasLeidas() {
    await marcarTodosLeidos(db);
    await cargar();
    toast({ texto: 'Todos los avisos quedaron leídos', icono: 'checkmark-done' });
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Avisos"
      subtitulo={sinLeer ? `${sinLeer} sin leer` : 'Estás al día'}
      onAtras={() => router.back()}
      acciones={
        <>
          <BotonRedondo icono="checkmark-done" etiqueta="Marcar todos como leídos" onPress={() => void todasLeidas()} />
          <BotonRedondo icono="options" etiqueta="Qué avisos recibo" onPress={() => router.push('/preferencias')} />
        </>
      }
    />
  );

  const chips = [
    { valor: 'todas' as Filtro, texto: 'Todas', contador: lista?.length },
    { valor: 'sin_leer' as Filtro, texto: 'Sin leer', contador: sinLeer },
    ...tipos.map((t) => ({ valor: t as Filtro, texto: TIPOS_AVISO[t].texto.split(' ')[0], icono: TIPOS_AVISO[t].icono as keyof typeof Ionicons.glyphMap })),
  ];

  return (
    <Pantalla
      encabezado={encabezado}
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={async () => {
            setRefrescando(true);
            await cargar();
            setRefrescando(false);
          }}
          tintColor={colores.secundario}
        />
      }
    >
      <Aparece>
        <Chips opciones={chips} valor={filtro} onCambiar={setFiltro} etiqueta="Filtrar avisos" />
      </Aparece>

      {!lista ? (
        <Cargando filas={4} />
      ) : visibles.length === 0 ? (
        <Aparece indice={1}>
          <Aviso
            titulo={filtro === 'sin_leer' ? 'No tienes avisos sin leer' : 'No hay avisos'}
            mensaje="Te avisamos cuando la semana esté por cerrar, falte marcar una cuadrilla o haya un adelanto nuevo."
            imagen={imagenes.vacios.avisos}
            accion={filtro === 'todas' ? undefined : 'Ver todos'}
            onAccion={() => setFiltro('todas')}
          />
        </Aparece>
      ) : (
        grupos.map((g, gi) => (
          <Aparece key={g.fecha} indice={gi + 1} style={{ gap: espacios.s }}>
            <Text style={estilos.grupo}>{tituloFecha(g.fecha, hoy)}</Text>
            <Grilla separacion={espacios.s}>
            {g.items.map((a) => (
              <Deslizable
                key={a.id}
                acciones={[
                  { texto: a.leido ? 'No leído' : 'Leído', icono: a.leido ? 'mail-unread' : 'mail-open', color: colores.secundario, onPress: () => void alternarLeido(a) },
                  { texto: 'Borrar', icono: 'trash', color: colores.peligro, onPress: () => void borrar(a) },
                ]}
              >
                <Pulsa
                  onPress={() => void abrir(a)}
                  onLongPress={() =>
                    opciones(a.titulo, [
                      { icono: a.leido ? 'mail-unread' : 'mail-open', texto: a.leido ? 'Marcar como no leído' : 'Marcar como leído', onPress: () => void alternarLeido(a) },
                      ...(a.ruta ? [{ icono: 'open' as const, texto: 'Abrir', onPress: () => void abrir(a) }] : []),
                      { icono: 'trash', texto: 'Borrar aviso', peligro: true, onPress: () => void borrar(a) },
                    ])
                  }
                  accessibilityLabel={`${a.leido ? '' : 'Sin leer. '}${a.titulo}. ${a.mensaje}`}
                  style={estilos.fila}
                >
                  <Hoja relleno={espacios.m} style={[estilos.tarjeta, !a.leido && estilos.noLeido]}>
                    <IconoMarca icono={TIPOS_AVISO[a.tipo]?.icono as keyof typeof Ionicons.glyphMap} tamano={46} variante={a.leido ? 'suave' : a.tipo === 'semana' ? 'oscuro' : 'marca'} />
                    <View style={{ flex: 1 }}>
                      <Text style={[estilos.titulo, !!a.leido && estilos.leido]} numberOfLines={2}>
                        {a.titulo}
                      </Text>
                      <Text style={estilos.mensaje} numberOfLines={3}>
                        {a.mensaje}
                      </Text>
                      <Text style={estilos.hora}>{new Date(a.creado_en).toTimeString().slice(0, 5)}</Text>
                    </View>
                    {!a.leido ? <View style={estilos.punto} accessibilityElementsHidden /> : null}
                  </Hoja>
                </Pulsa>
              </Deslizable>
            ))}
            </Grilla>
          </Aparece>
        ))
      )}
      {visibles.length > 0 ? <Text style={estilos.ayuda}>Desliza un aviso a la izquierda o mantenlo presionado para ver más opciones.</Text> : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  grupo: { fontSize: 13, fontFamily: fuentes.extra, color: neutros.gris, textTransform: 'uppercase', letterSpacing: 0.6, marginLeft: 4 },
  fila: {},
  tarjeta: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, shadowOpacity: 0.04 },
  noLeido: { borderLeftWidth: 4, borderLeftColor: colores.primario },
  titulo: { fontSize: 15.5, fontFamily: fuentes.extra, color: neutros.tinta },
  leido: { fontFamily: fuentes.negrita, color: '#334155' },
  mensaje: { fontSize: 13.5, color: neutros.gris, marginTop: 2, lineHeight: 18 },
  hora: { fontSize: 12, color: neutros.gris, marginTop: 4 },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: colores.primario },
  ayuda: { fontSize: 12.5, color: neutros.gris, textAlign: 'center' },
});
