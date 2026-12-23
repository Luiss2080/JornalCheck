import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Buscador, Cargando, Chips, EncabezadoApp, Hoja, Insignia, OpcionHoja, Pantalla, Separador, useDialogos } from '../src/components/ui';
import { historial, type FiltroHistorial, type Movimiento, type OrdenHistorial } from '../src/db/extras';
import { compartirTexto } from '../src/lib/archivos';
import { aCSV } from '../src/lib/csv';
import { fechaCorta } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { agruparPorFecha, tituloFecha } from '../src/lib/listas';
import { colores } from '../src/theme';
import { ESTADOS } from '../src/ui/estados';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

const ORDENES: Record<OrdenHistorial, string> = { reciente: 'Más recientes primero', antiguo: 'Más antiguos primero', nombre: 'Por nombre (A a Z)' };

export default function Historial() {
  const db = useSQLiteContext();
  const { opciones, toast, avisar } = useDialogos();
  const [lista, setLista] = useState<Movimiento[] | null>(null);
  const [filtro, setFiltro] = useState<FiltroHistorial>('todo');
  const [orden, setOrden] = useState<OrdenHistorial>('reciente');
  const [texto, setTexto] = useState('');
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => setLista(await historial(db, { filtro, texto, orden, limite: 300 })), [db, filtro, texto, orden]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );
  // La búsqueda espera a que se deje de escribir.
  useEffect(() => {
    const t = setTimeout(() => void cargar(), 250);
    return () => clearTimeout(t);
  }, [cargar]);

  const grupos = orden === 'nombre' ? [{ fecha: '', items: lista ?? [] }] : agruparPorFecha(lista ?? []);
  const hoy = hoyISO();

  async function compartir() {
    if (!lista?.length) return;
    const csv = aCSV(
      ['Fecha', 'Hora', 'Tipo', 'Trabajador', 'Estado', 'Horas', 'Monto', 'Detalle'],
      lista.map((m) => [fechaCorta(m.fecha), m.hora ?? '', m.tipo, m.nombre, m.estado ? (ESTADOS[m.estado]?.texto ?? m.estado) : '', m.horas ?? '', m.monto ?? '', m.detalle ?? '']),
    );
    try {
      await compartirTexto(`historial-${hoy}.csv`, csv, 'text/csv');
      toast({ texto: `Historial con ${lista.length} movimientos listo para compartir`, icono: 'share-social' });
    } catch {
      void avisar({ titulo: 'No se pudo compartir', tipo: 'error' });
    }
  }

  function elegirOrden() {
    opciones(
      'Ordenar',
      (Object.keys(ORDENES) as OrdenHistorial[]).map((o) => ({ icono: o === 'nombre' ? 'text' : o === 'reciente' ? 'arrow-down' : 'arrow-up', texto: ORDENES[o], elegida: o === orden, onPress: () => setOrden(o) })),
    );
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Historial"
      subtitulo="Asistencias, adelantos y descuentos"
      onAtras={() => router.back()}
      acciones={
        <>
          <BotonRedondo icono="swap-vertical" etiqueta="Ordenar" onPress={elegirOrden} />
          <BotonRedondo icono="share-social" etiqueta="Compartir historial" onPress={() => void compartir()} />
        </>
      }
    />
  );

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
      <Aparece style={{ gap: espacios.m }}>
        <Buscador valor={texto} onCambiar={setTexto} placeholder="Buscar por trabajador" />
        <Chips<FiltroHistorial>
          opciones={[
            { valor: 'todo', texto: 'Todo', icono: 'layers' },
            { valor: 'asistencia', texto: 'Asistencias', icono: 'camera' },
            { valor: 'adelanto', texto: 'Adelantos', icono: 'cash' },
            { valor: 'descuento', texto: 'Descuentos', icono: 'remove-circle' },
          ]}
          valor={filtro}
          onCambiar={setFiltro}
          etiqueta="Filtrar movimientos"
        />
        <Text style={estilos.orden}>
          {lista ? `${lista.length} movimientos · ` : ''}
          {ORDENES[orden]}
        </Text>
      </Aparece>

      {!lista ? (
        <Cargando filas={5} />
      ) : lista.length === 0 ? (
        <Aviso
          titulo={texto ? 'Sin resultados' : 'Todavía no hay movimientos'}
          mensaje={texto ? `Nada coincide con «${texto}».` : 'Las marcas de asistencia y los adelantos aparecen aquí.'}
          imagen={texto ? imagenes.vacios.busqueda : imagenes.vacios.fotos}
          accion={texto ? 'Borrar búsqueda' : undefined}
          onAccion={() => setTexto('')}
        />
      ) : (
        grupos.map((g, gi) => (
          <Aparece key={g.fecha || 'todos'} indice={Math.min(gi + 1, 6)} style={{ gap: espacios.s }}>
            {g.fecha ? <Text style={estilos.grupo}>{tituloFecha(g.fecha, hoy)}</Text> : null}
            <Hoja relleno={espacios.m}>
              {g.items.map((m, i) => (
                <View key={m.clave}>
                  {i > 0 ? <Separador /> : null}
                  <OpcionHoja
                    icono={m.tipo === 'asistencia' ? 'camera' : m.tipo === 'adelanto' ? 'cash' : 'remove-circle'}
                    texto={m.nombre}
                    detalle={
                      m.tipo === 'asistencia'
                        ? `${orden === 'nombre' ? `${fechaCorta(m.fecha)} · ` : ''}${m.hora ?? 'Sin hora'}${m.horas != null ? ` · ${m.horas} h` : ''}${m.detalle ? ` · ${m.detalle}` : ''}`
                        : `${orden === 'nombre' ? `${fechaCorta(m.fecha)} · ` : ''}${m.tipo === 'adelanto' ? 'Adelanto' : 'Descuento'}${m.detalle ? ` · ${m.detalle}` : ''}`
                    }
                    derecha={
                      m.tipo === 'asistencia' ? (
                        <Insignia texto={ESTADOS[m.estado ?? '']?.texto ?? m.estado ?? ''} tono={ESTADOS[m.estado ?? '']?.tono ?? 'neutro'} />
                      ) : (
                        <Text style={[estilos.monto, m.tipo === 'descuento' && { color: colores.peligro }]}>−{formatearMonto(m.monto ?? 0)}</Text>
                      )
                    }
                    onPress={() => router.push(`/ficha/${m.trabajador_id}`)}
                  />
                </View>
              ))}
            </Hoja>
          </Aparece>
        ))
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  orden: { fontSize: 13, color: neutros.gris, marginLeft: 4 },
  grupo: { fontSize: 13, fontFamily: fuentes.extra, color: neutros.gris, textTransform: 'uppercase', letterSpacing: 0.6, marginLeft: 4 },
  monto: { fontSize: 15, fontFamily: fuentes.extra, color: neutros.tinta },
});
