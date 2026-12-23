import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, Cargando, Chips, EncabezadoApp, Hoja, Pantalla, Pulsa, TituloSeccion, useDialogos } from '../src/components/ui';
import {
  borrarFicha,
  cambiarActivo,
  guardarFicha,
  listarCuadrillas,
  obtenerFicha,
  tieneMovimientos,
  type Cuadrilla,
  type TrabajadorFicha,
} from '../src/db/consultas';
import { leerMonto, validarTrabajador, type DatosTrabajador } from '../src/lib/validacion';
import { colores } from '../src/theme';
import { OFICIOS } from '../src/ui/estados';
import { imagenOficio } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/trabajadores');
}

/** Alta y edición de un trabajador (contratista). Sin `id` crea; con `id` edita, da de baja o borra. */
export default function Trabajador() {
  const db = useSQLiteContext();
  const { avisar, confirmar } = useDialogos();
  const { id: idTexto } = useLocalSearchParams<{ id?: string }>();
  const id = idTexto ? Number(idTexto) : null;

  const [ficha, setFicha] = useState<TrabajadorFicha | null>(null);
  const [cuadrillas, setCuadrillas] = useState<Cuadrilla[]>([]);
  const [cargado, setCargado] = useState(id == null);
  const [datos, setDatos] = useState<DatosTrabajador>({ nombre: '', telefono: '', jornal: '', documento: '' });
  const [oficio, setOficio] = useState<string>('albanil');
  const [cuadrilla, setCuadrilla] = useState<number | 0>(0);
  const [errores, setErrores] = useState<Partial<Record<keyof DatosTrabajador, string>>>({});
  const [guardando, setGuardando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setCuadrillas(await listarCuadrillas(db));
        if (id == null) return;
        const f = await obtenerFicha(db, id);
        setFicha(f);
        if (f) {
          setDatos({ nombre: f.nombre, telefono: f.telefono ?? '', jornal: String(f.jornal_diario).replace('.', ','), documento: f.documento ?? '' });
          setOficio(f.oficio);
          setCuadrilla(f.cuadrilla_id ?? 0);
        }
        setCargado(true);
      })();
    }, [db, id]),
  );

  const poner = (campo: keyof DatosTrabajador) => (valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    if (errores[campo]) setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  async function guardar() {
    const nuevos = validarTrabajador(datos);
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    setGuardando(true);
    try {
      const jornalAnterior = ficha?.jornal_diario;
      const jornal = leerMonto(datos.jornal);
      await guardarFicha(db, id, {
        nombre: datos.nombre.trim(),
        telefono: datos.telefono.trim() || null,
        documento: datos.documento.trim() || null,
        jornal,
        oficio,
        cuadrilla_id: cuadrilla || null,
      });
      await avisar({
        titulo: 'Guardado correctamente',
        mensaje: jornalAnterior != null && jornalAnterior !== jornal ? 'El jornal nuevo se aplica desde hoy. Los días ya marcados conservan el jornal anterior.' : undefined,
        tipo: 'exito',
      });
      volver();
    } catch (e) {
      console.error(e);
      void avisar({ titulo: 'No se pudo guardar', mensaje: 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function alternarBaja() {
    if (!ficha) return;
    const baja = !!ficha.activo;
    const ok = await confirmar({
      titulo: baja ? `¿Dar de baja a ${ficha.nombre}?` : `¿Reactivar a ${ficha.nombre}?`,
      mensaje: baja ? 'Deja de aparecer al marcar asistencia. Sus marcas, adelantos firmados y saldo se conservan en la planilla.' : 'Vuelve a aparecer al marcar asistencia.',
      icono: baja ? 'person-remove-outline' : 'person-add-outline',
      textoAceptar: baja ? 'Dar de baja' : 'Reactivar',
    });
    if (!ok) return;
    await cambiarActivo(db, ficha.id, !baja);
    volver();
  }

  async function borrar() {
    if (!ficha) return;
    if (await tieneMovimientos(db, ficha.id)) {
      return avisar({ titulo: 'No se puede borrar', mensaje: 'Tiene asistencias o adelantos firmados. Dalo de baja para conservar la constancia.', icono: 'shield-checkmark-outline' });
    }
    const ok = await confirmar({ titulo: `¿Borrar a ${ficha.nombre}?`, mensaje: '¿Seguro que quieres borrarlo? Esta acción no se puede deshacer.', icono: 'trash-outline', textoAceptar: 'Borrar', peligro: true });
    if (!ok) return;
    await borrarFicha(db, ficha.id);
    router.replace('/trabajadores');
  }

  const encabezado = <EncabezadoApp titulo={id == null ? 'Nuevo trabajador' : 'Editar trabajador'} subtitulo="Datos, oficio, cuadrilla y jornal" onAtras={volver} />;

  if (!cargado) {
    return (
      <Pantalla encabezado={encabezado}>
        <Cargando filas={3} />
      </Pantalla>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pantalla encabezado={encabezado} pie={<BotonDegradado texto={id == null ? 'Agregar trabajador' : 'Guardar cambios'} icono="checkmark" onPress={guardar} cargando={guardando} />}>
        <Aparece>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
            <TituloSeccion titulo="Datos personales" />
            <Campo etiqueta="Nombre completo" icono="person" placeholder="Ej.: Juan Mamani" value={datos.nombre} onChangeText={poner('nombre')} error={errores.nombre} autoCapitalize="words" />
            <Campo etiqueta="Carnet de identidad (opcional)" icono="card" placeholder="Ej.: 6234501 SC" value={datos.documento} onChangeText={poner('documento')} error={errores.documento} autoCapitalize="characters" />
            <Campo etiqueta="Teléfono (opcional)" icono="call" placeholder="Ej.: 71234567" value={datos.telefono} onChangeText={poner('telefono')} error={errores.telefono} keyboardType="phone-pad" />
            <Campo
              etiqueta="Jornal diario"
              icono="cash"
              placeholder="Ej.: 150"
              value={datos.jornal}
              onChangeText={poner('jornal')}
              error={errores.jornal}
              keyboardType="decimal-pad"
              sufijo="Bs"
              ayuda="Medio día paga el 50 %. Las horas extra se pagan con el factor de Ajustes."
            />
          </Hoja>
        </Aparece>

        <Aparece indice={1}>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Oficio" subtitulo="Elige del catálogo" />
            <View style={estilos.catalogo} accessibilityRole="radiogroup" accessibilityLabel="Oficio">
              {OFICIOS.map((o) => {
                const activo = oficio === o.valor;
                return (
                  <Pulsa key={o.valor} accessibilityRole="radio" accessibilityState={{ selected: activo }} accessibilityLabel={o.texto} onPress={() => setOficio(o.valor)} style={[estilos.oficio, activo && estilos.oficioActivo]}>
                    <Image source={imagenOficio(o.valor)} style={estilos.oficioImagen} accessibilityIgnoresInvertColors />
                    <Text style={[estilos.oficioTexto, activo && { color: colores.secundario }]} numberOfLines={1}>
                      {o.texto}
                    </Text>
                  </Pulsa>
                );
              })}
            </View>
          </Hoja>
        </Aparece>

        <Aparece indice={2}>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Cuadrilla" subtitulo="Para marcar la asistencia por grupo" />
            <Chips
              opciones={[{ valor: 0, texto: 'Sin cuadrilla' }, ...cuadrillas.map((c) => ({ valor: c.id, texto: c.nombre, icono: 'people' as const }))]}
              valor={cuadrilla}
              onCambiar={setCuadrilla}
              etiqueta="Cuadrilla"
            />
          </Hoja>
        </Aparece>

        {ficha ? (
          <Aparece indice={3}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Más acciones" />
              <BotonDegradado texto={ficha.activo ? 'Dar de baja' : 'Reactivar'} icono={ficha.activo ? 'person-remove-outline' : 'person-add-outline'} variante="contorno" onPress={alternarBaja} />
              <BotonDegradado texto="Borrar trabajador" icono="trash-outline" variante="peligro" onPress={borrar} />
            </Hoja>
          </Aparece>
        ) : null}
      </Pantalla>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  catalogo: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.s },
  oficio: { width: '23%', flexGrow: 1, minWidth: 72, alignItems: 'center', paddingVertical: espacios.s, borderRadius: radios.boton, borderWidth: 1.5, borderColor: neutros.linea, backgroundColor: neutros.blanco },
  oficioActivo: { borderColor: colores.primario, backgroundColor: colores.crema },
  oficioImagen: { width: 52, height: 52 },
  oficioTexto: { fontSize: 12, fontFamily: fuentes.extra, color: neutros.tinta, marginTop: 2 },
});
