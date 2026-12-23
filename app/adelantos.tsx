import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import { VerFirma } from '../src/components/Firma';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Cargando, Chips, EncabezadoApp, FilaDato, Hoja, HojaApp, Insignia, OpcionHoja, ListaHojas, Pantalla, TituloSeccion, useDialogos } from '../src/components/ui';
import { borrarAdelanto, listarAdelantos, planillaQueContiene, MENSAJE_CERRADA, type Adelanto } from '../src/db/consultas';
import { fechaCorta, rangoSemana } from '../src/lib/fechas';
import { formatearMonto } from '../src/lib/format';
import { imagenes } from '../src/ui/imagenes';
import { useTema } from '../src/ui/tema';
import { espacios } from '../src/ui/tokens';

type Filtro = 'semana' | 'todos' | 'adelanto' | 'descuento';

export default function Adelantos() {
  const { c } = useTema();
  const db = useSQLiteContext();
  const { puede } = useSesion();
  const { confirmar, avisar } = useDialogos();
  const [lista, setLista] = useState<Adelanto[] | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [detalle, setDetalle] = useState<(Adelanto & { cerrada: boolean }) | null>(null);
  const { desde, hasta } = rangoSemana();

  const cargar = useCallback(async () => setLista(await listarAdelantos(db, 300)), [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const visibles = useMemo(
    () =>
      (lista ?? []).filter((a) => {
        if (filtro === 'semana') return a.fecha >= desde && a.fecha <= hasta;
        if (filtro === 'adelanto' || filtro === 'descuento') return a.tipo === filtro;
        return true;
      }),
    [lista, filtro, desde, hasta],
  );
  const semana = (lista ?? []).filter((a) => a.fecha >= desde && a.fecha <= hasta);
  const totalAdelantos = semana.filter((a) => a.tipo === 'adelanto').reduce((s, a) => s + a.monto, 0);
  const totalDescuentos = semana.filter((a) => a.tipo === 'descuento').reduce((s, a) => s + a.monto, 0);

  async function abrir(a: Adelanto) {
    setDetalle({ ...a, cerrada: !!(await planillaQueContiene(db, a.fecha)) });
  }

  async function anular() {
    if (!detalle) return;
    const ok = await confirmar({
      titulo: `¿Anular el ${detalle.tipo} de ${detalle.nombre}?`,
      mensaje: `${formatearMonto(detalle.monto)} del ${fechaCorta(detalle.fecha)}. ¿Seguro que quieres borrarlo? Esta acción no se puede deshacer.`,
      icono: 'trash-outline',
      textoAceptar: 'Anular',
      peligro: true,
    });
    if (!ok) return;
    try {
      await borrarAdelanto(db, detalle.id);
      setDetalle(null);
      await cargar();
    } catch (e) {
      void avisar({ titulo: 'No se pudo anular', mensaje: e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'Intenta de nuevo.', tipo: 'error' });
    }
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Adelantos"
      subtitulo="Adelantos firmados y descuentos"
      onAtras={puede('ver_planilla') ? () => (router.canGoBack() ? router.back() : router.replace('/')) : undefined}
      acciones={<BotonRedondo icono="add" etiqueta="Nuevo adelanto" onPress={() => router.push('/adelanto')} />}
    />
  );

  return (
    <Pantalla encabezado={encabezado} barra="adelantos">
      {!lista ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <Text className="text-gris dark:text-noche-gris text-[13.5px] font-negrita">Esta semana ({fechaCorta(desde).slice(0, 5)} al {fechaCorta(hasta).slice(0, 5)})</Text>
              <Text className="text-[36px] font-extra text-tinta dark:text-noche-tinta">{formatearMonto(totalAdelantos + totalDescuentos)}</Text>
              <View className="flex-row flex-wrap gap-[8px]">
                <Insignia texto={`Adelantos ${formatearMonto(totalAdelantos)}`} tono="marca" icono="create" />
                <Insignia texto={`Descuentos ${formatearMonto(totalDescuentos)}`} tono="peligro" icono="remove-circle" />
              </View>
              <BotonDegradado texto="Registrar adelanto" icono="create-outline" onPress={() => router.push('/adelanto')} />
            </Hoja>
          </Aparece>

          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Movimientos" subtitulo="Toca uno para ver la firma" />
            <Chips
              opciones={[
                { valor: 'semana', texto: 'Esta semana' },
                { valor: 'todos', texto: 'Todos' },
                { valor: 'adelanto', texto: 'Adelantos' },
                { valor: 'descuento', texto: 'Descuentos' },
              ]}
              valor={filtro}
              onCambiar={setFiltro}
              etiqueta="Filtrar movimientos"
            />
            {visibles.length === 0 ? (
              <Aviso
                titulo={lista.length === 0 ? 'Todavía no hay adelantos' : 'Nada en este filtro'}
                mensaje={lista.length === 0 ? 'Cada adelanto se guarda con la firma del trabajador y se descuenta en la planilla.' : 'Prueba con «Todos».'}
                imagen={imagenes.ilustraciones.firmaAdelanto}
                accion={lista.length === 0 ? 'Registrar adelanto' : undefined}
                onAccion={() => router.push('/adelanto')}
              />
            ) : (
              <ListaHojas>
                {visibles.map((a, i) => (
                  <View key={a.id}>
                    <OpcionHoja
                      icono={a.tipo === 'descuento' ? 'remove-circle' : 'create'}
                      texto={a.nombre}
                      detalle={`${fechaCorta(a.fecha)}${a.nota ? ` · ${a.nota}` : ''}${a.tipo === 'adelanto' ? ' · firmado' : ''}`}
                      derecha={<Text className="font-extra text-tinta dark:text-noche-tinta text-[15px]" style={a.tipo === 'descuento' && { color: c.peligro }}>−{formatearMonto(a.monto)}</Text>}
                      onPress={() => void abrir(a)}
                    />
                  </View>
                ))}
              </ListaHojas>
            )}
          </Aparece>
        </>
      )}

      <HojaApp visible={!!detalle} titulo={detalle ? `${detalle.tipo === 'descuento' ? 'Descuento' : 'Adelanto'} · ${detalle.nombre}` : ''} subtitulo={detalle ? fechaCorta(detalle.fecha) : undefined} onCerrar={() => setDetalle(null)}>
        {detalle ? (
          <View style={{ gap: espacios.m, paddingTop: espacios.m }}>
            <FilaDato etiqueta="Monto" valor={formatearMonto(detalle.monto)} destacado />
            <FilaDato etiqueta="Motivo" valor={detalle.nota ?? '—'} />
            <FilaDato etiqueta="Registrado por" valor={detalle.registrado_por ?? '—'} />
            <FilaDato etiqueta="Semana" valor={detalle.cerrada ? 'Cerrada (no se edita)' : 'Abierta'} separador={false} />
            {detalle.tipo === 'adelanto' ? (
              <>
                <Text className="text-gris dark:text-noche-gris text-[13.5px] font-negrita">Firma del trabajador</Text>
                <VerFirma firma={detalle.firma} alto={130} />
              </>
            ) : null}
            {puede('anular_adelanto') && !detalle.cerrada ? <BotonDegradado texto="Anular" icono="trash-outline" variante="peligro" onPress={anular} /> : null}
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}
