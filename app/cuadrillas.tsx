import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Text } from '../src/components/Texto';
import {
  Aparece,
  Aviso,
  BotonDegradado,
  BotonRedondo,
  Campo,
  Cargando,
  Chips,
  EncabezadoApp,
  Hoja,
  HojaApp,
  Insignia,
  OpcionHoja,
  Pantalla,
  Separador,
  TituloSeccion,
  useDialogos,
} from '../src/components/ui';
import { borrarCuadrilla, guardarCuadrilla, listarCuadrillas, listarObras, type Cuadrilla, type Obra } from '../src/db/consultas';
import { hoyISO } from '../src/lib/format';
import { validarNombre } from '../src/lib/validacion';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Formulario = { id: number | null; nombre: string; obra: number | 0 };

/** Cuadrillas (HU-01): grupos de trabajadores para marcar la asistencia por grupo. */
export default function Cuadrillas() {
  const db = useSQLiteContext();
  const { confirmar } = useDialogos();
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[] | null>(null);
  const [obras, setObras] = useState<Obra[]>([]);
  const [form, setForm] = useState<Formulario | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    const [c, o] = await Promise.all([listarCuadrillas(db), listarObras(db, hoyISO())]);
    setCuadrillas(c);
    setObras(o);
  }, [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const nueva = () => setForm({ id: null, nombre: '', obra: obras[0]?.id ?? 0 });

  async function guardar() {
    if (!form) return;
    const e = validarNombre(form.nombre, { minimo: 3, maximo: 40 });
    const repetida = cuadrillas?.some((c) => c.id !== form.id && c.nombre.trim().toLowerCase() === form.nombre.trim().toLowerCase());
    setError(e ?? (repetida ? 'Ya hay una cuadrilla con ese nombre' : null));
    if (e || repetida) return;
    setGuardando(true);
    try {
      await guardarCuadrilla(db, form.id, { nombre: form.nombre.trim(), obra_id: form.obra || null });
      setForm(null);
      await cargar();
    } catch {
      setError('No se pudo guardar. Intentá de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!form?.id) return;
    const ok = await confirmar({
      titulo: `¿Borrar la cuadrilla «${form.nombre}»?`,
      mensaje: 'Sus trabajadores quedan «sin cuadrilla»; no se borra a nadie ni sus marcas. Esta acción no se puede deshacer.',
      icono: 'trash-outline',
      textoAceptar: 'Borrar',
      peligro: true,
    });
    if (!ok) return;
    await borrarCuadrilla(db, form.id);
    setForm(null);
    await cargar();
  }

  const encabezado = (
    <EncabezadoApp
      titulo="Cuadrillas"
      subtitulo="Marcá la asistencia por grupo"
      onAtras={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      acciones={<BotonRedondo icono="add" etiqueta="Nueva cuadrilla" onPress={nueva} />}
    />
  );

  return (
    <Pantalla encabezado={encabezado}>
      {!cuadrillas ? (
        <Cargando />
      ) : cuadrillas.length === 0 ? (
        <Aviso titulo="Todavía no hay cuadrillas" mensaje="Agrupá a tus trabajadores (por ejemplo «Estructura» o «Acabados») para marcarlos juntos con una sola foto." imagen={imagenes.vacios.cuadrillas} accion="Crear cuadrilla" iconoAccion="add" onAccion={nueva} />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.m}>
              {cuadrillas.map((c, i) => (
                <View key={c.id}>
                  {i > 0 ? <Separador /> : null}
                  <OpcionHoja
                    icono="people"
                    texto={c.nombre}
                    detalle={c.obra ?? 'Sin obra asignada'}
                    derecha={<Insignia texto={`${c.miembros} ${c.miembros === 1 ? 'persona' : 'personas'}`} tono={c.miembros ? 'marca' : 'neutro'} />}
                    onPress={() => setForm({ id: c.id, nombre: c.nombre, obra: c.obra_id ?? 0 })}
                  />
                </View>
              ))}
            </Hoja>
          </Aparece>
          <Aparece indice={1} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="¿Cómo se arma una cuadrilla?" />
            <Hoja relleno={espacios.l}>
              <Text style={{ color: neutros.gris, fontFamily: fuentes.media, lineHeight: 20 }}>
                Creá la cuadrilla y después, en Personal, editá a cada trabajador y elegí su cuadrilla. En Asistencia, la cuadrilla se marca con una sola foto.
              </Text>
            </Hoja>
            <BotonDegradado texto="Ir a Personal" icono="people" variante="contorno" onPress={() => router.navigate('/trabajadores')} />
          </Aparece>
        </>
      )}

      <HojaApp visible={!!form} titulo={form?.id == null ? 'Nueva cuadrilla' : 'Editar cuadrilla'} onCerrar={() => setForm(null)}>
        {form ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Campo etiqueta="Nombre" icono="people" placeholder="Ej.: Estructura" value={form.nombre} onChangeText={(t) => setForm({ ...form, nombre: t })} error={error} autoCapitalize="sentences" />
            <Text style={{ fontFamily: fuentes.negrita, color: neutros.tinta, marginLeft: 4 }}>Obra</Text>
            <Chips opciones={[{ valor: 0, texto: 'Sin obra' }, ...obras.map((o) => ({ valor: o.id, texto: o.nombre, icono: 'business' as const }))]} valor={form.obra} onCambiar={(v) => setForm({ ...form, obra: v })} etiqueta="Obra" />
            <BotonDegradado texto={form.id == null ? 'Crear cuadrilla' : 'Guardar cambios'} icono="checkmark" onPress={guardar} cargando={guardando} />
            {form.id != null ? <BotonDegradado texto="Borrar cuadrilla" icono="trash-outline" variante="peligro" onPress={borrar} /> : null}
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}
