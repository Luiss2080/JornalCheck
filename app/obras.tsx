import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  Aparece,
  Aviso,
  BotonDegradado,
  BotonRedondo,
  Campo,
  Cargando,
  EncabezadoApp,
  HojaApp,
  Insignia,
  OpcionHoja,
  ListaHojas, Pantalla,
  TituloSeccion,
  useDialogos,
} from '../src/components/ui';
import { borrarObra, crearObra, editarObra, listarObras, MENSAJE_OBRA_REPETIDA, type Obra } from '../src/db/consultas';
import { hoyISO } from '../src/lib/format';
import { validarNombre } from '../src/lib/validacion';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Formulario = { id: number | null; nombre: string; direccion: string };

export default function Obras() {
  const db = useSQLiteContext();
  const { confirmar, avisar } = useDialogos();
  const [obras, setObras] = useState<Obra[] | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => setObras(await listarObras(db, hoyISO())), [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function guardar() {
    if (!form) return;
    const e = validarNombre(form.nombre, { minimo: 3, maximo: 60 });
    setError(e);
    if (e) return;
    setGuardando(true);
    try {
      if (form.id == null) await crearObra(db, form.nombre.trim(), form.direccion.trim() || null);
      else await editarObra(db, form.id, form.nombre.trim(), form.direccion.trim() || null);
      setForm(null);
      await cargar();
    } catch (e) {
      setError(e instanceof Error && e.message === MENSAJE_OBRA_REPETIDA ? e.message : 'No se pudo guardar. Intenta de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!form?.id) return;
    const ok = await confirmar({
      titulo: `¿Borrar «${form.nombre}»?`,
      mensaje: 'Las asistencias ya marcadas se conservan (quedan sin obra) y las cuadrillas quedan sin obra asignada. ¿Seguro que quieres borrarla? Esta acción no se puede deshacer.',
      icono: 'trash-outline',
      textoAceptar: 'Borrar',
      peligro: true,
    });
    if (!ok) return;
    await borrarObra(db, form.id);
    setForm(null);
    await cargar();
    void avisar({ titulo: 'Obra borrada', tipo: 'exito' });
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Obras"
      subtitulo={obras ? `${obras.length} ${obras.length === 1 ? 'obra' : 'obras'} registradas` : 'Cargando…'}
      onAtras={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      acciones={<BotonRedondo icono="add" etiqueta="Agregar obra" onPress={() => setForm({ id: null, nombre: '', direccion: '' })} />}
    />
  );

  return (
    <Pantalla encabezado={encabezado}>
      {!obras ? (
        <Cargando />
      ) : obras.length === 0 ? (
        <Aviso titulo="Todavía no hay obras" mensaje="Agrega tu primera obra para marcar la asistencia de la cuadrilla." imagen={imagenes.vacios.obras} accion="Agregar obra" iconoAccion="add" onAccion={() => setForm({ id: null, nombre: '', direccion: '' })} />
      ) : (
        <>
          <Aparece>
            <ListaHojas>
              {obras.map((o, i) => (
                <View key={o.id}>
                  <OpcionHoja
                    icono="business"
                    texto={o.nombre}
                    detalle={`${o.direccion ?? 'Sin dirección'} · ${o.cuadrillas} ${o.cuadrillas === 1 ? 'cuadrilla' : 'cuadrillas'}`}
                    derecha={<Insignia texto={`${o.presentes} hoy`} tono={o.presentes ? 'exito' : 'neutro'} icono="people" />}
                    onPress={() => setForm({ id: o.id, nombre: o.nombre, direccion: o.direccion ?? '' })}
                  />
                </View>
              ))}
            </ListaHojas>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Cuadrillas" subtitulo="Asigna cada cuadrilla a su obra" accion="Ver cuadrillas" onAccion={() => router.push('/cuadrillas')} />
            <BotonDegradado texto="Agregar obra" icono="add" variante="contorno" onPress={() => setForm({ id: null, nombre: '', direccion: '' })} />
          </Aparece>
        </>
      )}

      <HojaApp visible={!!form} titulo={form?.id == null ? 'Nueva obra' : 'Editar obra'} subtitulo="Nombre y dirección" onCerrar={() => setForm(null)}>
        {form ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Campo etiqueta="Nombre de la obra" icono="business" placeholder="Ej.: Edificio Mirador Norte" value={form.nombre} onChangeText={(t) => setForm({ ...form, nombre: t })} error={error} autoCapitalize="sentences" />
            <Campo etiqueta="Dirección (opcional)" icono="location" placeholder="Ej.: Av. Banzer, 4.º anillo" value={form.direccion} onChangeText={(t) => setForm({ ...form, direccion: t })} />
            <BotonDegradado texto={form.id == null ? 'Agregar obra' : 'Guardar cambios'} icono="checkmark" onPress={guardar} cargando={guardando} />
            {form.id != null ? <BotonDegradado texto="Borrar obra" icono="trash-outline" variante="peligro" onPress={borrar} /> : null}
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}
