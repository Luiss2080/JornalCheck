import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Cargando, Chips, Deslizable, EncabezadoApp, Grilla, Hoja, IconoMarca, Pantalla, Pulsa, useDialogos } from '../src/components/ui';
import { borrarAviso, generarAvisos, listarAvisos, marcarLeido, marcarTodosLeidos, tiposVisibles, TIPOS_AVISO, type Aviso as AvisoDatos, type TipoAviso } from '../src/db/extras';
import { agruparPorFecha, tituloFecha } from '../src/lib/listas';
import { hoyISO } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Filtro = 'todas' | 'sin_leer' | TipoAviso;

export default function Notificaciones() {
  const db = useSQLiteContext();
  const { puede, preferencias, usuario } = useSesion();
  const yo = usuario?.id ?? 0;
  const { opciones, toast } = useDialogos();
  const [lista, setLista] = useState<AvisoDatos[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [refrescando, setRefrescando] = useState(false);
  const contratista = puede('ver_planilla');
  const tipos = useMemo(() => tiposVisibles(preferencias.avisosApagados, contratista), [preferencias.avisosApagados, contratista]);

  const cargar = useCallback(async () => {
    await generarAvisos(db, { contratista });
    setLista(await listarAvisos(db, tipos, yo));
  }, [db, contratista, tipos, yo]);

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
    if (!a.leido) await marcarLeido(db, a.id, true, yo);
    if (a.ruta) router.push(a.ruta as Href);
    else void cargar();
  }

  async function alternarLeido(a: AvisoDatos) {
    await marcarLeido(db, a.id, !a.leido, yo);
    await cargar();
  }

  async function borrar(a: AvisoDatos) {
    await borrarAviso(db, a.id, true, yo);
    await cargar();
    toast({
      texto: 'Aviso borrado',
      icono: 'trash',
      accion: 'Deshacer',
      onAccion: async () => {
        await borrarAviso(db, a.id, false, yo);
        await cargar();
      },
    });
  }

  async function todasLeidas() {
    await marcarTodosLeidos(db, yo, tipos);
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
            <Text className="text-[13px] font-extra text-gris dark:text-noche-gris uppercase tracking-[0.6px] ml-[4px]">{tituloFecha(g.fecha, hoy)}</Text>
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
                  className=""
                >
                  <Hoja relleno={espacios.m} className={`flex-row items-center gap-[12px] ${a.leido ? '' : 'border-l-[4px] border-l-primario'}`} style={estilos.tarjeta}>
                    <IconoMarca icono={TIPOS_AVISO[a.tipo]?.icono as keyof typeof Ionicons.glyphMap} tamano={46} variante={a.leido ? 'suave' : a.tipo === 'semana' ? 'oscuro' : 'marca'} />
                    <View style={{ flex: 1 }}>
                      <Text className={`text-[15.5px] ${!!a.leido ? 'font-negrita text-[#334155]' : 'font-extra text-tinta dark:text-noche-tinta'}`} numberOfLines={2}>
                        {a.titulo}
                      </Text>
                      <Text className="text-[13.5px] text-gris dark:text-noche-gris mt-[2px] leading-[18px]" numberOfLines={3}>
                        {a.mensaje}
                      </Text>
                      <Text className="text-[12px] text-gris dark:text-noche-gris mt-[4px]">{new Date(a.creado_en).toTimeString().slice(0, 5)}</Text>
                    </View>
                    {!a.leido ? <View className="w-[10px] h-[10px] rounded-[5px] bg-primario" accessibilityElementsHidden /> : null}
                  </Hoja>
                </Pulsa>
              </Deslizable>
            ))}
            </Grilla>
          </Aparece>
        ))
      )}
      {visibles.length > 0 ? <Text className="text-[12.5px] text-gris dark:text-noche-gris text-center">Desliza un aviso a la izquierda o mantenlo presionado para ver más opciones.</Text> : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // Sombra más suave que la de Hoja (solo se cambia la opacidad).
  tarjeta: { shadowOpacity: 0.04 },
});
