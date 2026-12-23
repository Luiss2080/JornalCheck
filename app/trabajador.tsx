import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, Cargando, Chips, EncabezadoApp, Grilla, Hoja, Interruptor, Pantalla, Pulsa, TituloSeccion, useDialogos } from '../src/components/ui';
import { anonimizarTrabajador, borrarFicha, cambiarActivo, documentoRepetido, guardarFicha, listarCuadrillas, MENSAJE_SIN_CONSENTIMIENTO, obtenerFicha, tieneMovimientos, type Cuadrilla, type TrabajadorFicha } from '../src/db/consultas';
import { leerMonto, validarTrabajador, type DatosTrabajador } from '../src/lib/validacion';
import { OFICIOS } from '../src/ui/estados';
import { imagenOficio } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';
import { useTema } from '../src/ui/tema';

function volver() {
  if (router.canGoBack()) router.back();
  else router.replace('/trabajadores');
}

/** Alta y edición de un trabajador (contratista). Sin `id` crea; con `id` edita, da de baja o borra. */
export default function Trabajador() {
  const { c } = useTema();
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
  const [errores, setErrores] = useState<Partial<Record<keyof DatosTrabajador | 'consentimiento', string>>>({});
  const [consentimiento, setConsentimiento] = useState(false);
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
    const nuevos: typeof errores = validarTrabajador(datos);
    if (!nuevos.documento) {
      const otro = await documentoRepetido(db, datos.documento, id);
      if (otro) nuevos.documento = `Ese carnet ya es de ${otro}`;
    }
    if (id == null && !consentimiento) nuevos.consentimiento = MENSAJE_SIN_CONSENTIMIENTO;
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
        consentimiento_en: id == null ? new Date().toISOString() : undefined,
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

  async function borrarDatos() {
    if (!ficha) return;
    const ok = await confirmar({
      titulo: '¿Borrar sus datos personales?',
      mensaje: `El nombre pasa a «Trabajador ${ficha.id}» y se quitan el teléfono y el carnet, también en las planillas cerradas. Las marcas y los montos se conservan como constancia. No se puede deshacer.`,
      icono: 'eye-off-outline',
      textoAceptar: 'Borrar datos',
      peligro: true,
    });
    if (!ok) return;
    try {
      await anonimizarTrabajador(db, ficha.id);
      await avisar({ titulo: 'Datos personales borrados', tipo: 'exito' });
      volver();
    } catch (e) {
      void avisar({ titulo: 'No se pudo borrar', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
    }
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
        <Grilla alinear="inicio">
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

        <View style={{ gap: espacios.l }}>
        <Aparece indice={1}>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Oficio" subtitulo="Elige del catálogo" />
            <View className="flex-row flex-wrap gap-[8px]" accessibilityRole="radiogroup" accessibilityLabel="Oficio">
              {OFICIOS.map((o) => {
                const activo = oficio === o.valor;
                return (
                  <Pulsa key={o.valor} accessibilityRole="radio" accessibilityState={{ selected: activo }} accessibilityLabel={o.texto} onPress={() => setOficio(o.valor)} className={`w-[23%] grow min-w-[72px] items-center py-[8px] rounded-boton border-[1.5px] ${activo ? 'border-primario bg-crema dark:bg-noche-crema' : 'border-linea dark:border-noche-linea bg-white dark:bg-noche-superficie'}`}>
                    <Image source={imagenOficio(o.valor)} style={estilos.oficioImagen} accessibilityIgnoresInvertColors />
                    <Text className="text-[12px] font-extra text-tinta dark:text-noche-tinta mt-[2px]" style={activo && { color: c.marca }} numberOfLines={1}>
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
        {id == null ? (
          <Aparece indice={3}>
            <Hoja relleno={espacios.l} style={{ gap: espacios.s }}>
              <Interruptor icono="shield-checkmark" texto="El trabajador está de acuerdo" detalle="Aceptó que se guarden su foto en las marcas, su ubicación y su firma en los adelantos" valor={consentimiento} onCambiar={(v) => { setConsentimiento(v); if (v) setErrores((e) => ({ ...e, consentimiento: undefined })); }} />
              {errores.consentimiento ? <Text className="text-[13px] font-negrita text-peligro dark:text-noche-peligro">{errores.consentimiento}</Text> : null}
            </Hoja>
          </Aparece>
        ) : null}
        </View>
        </Grilla>

        {ficha ? (
          <Aparece indice={3}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Más acciones" />
              <BotonDegradado texto={ficha.activo ? 'Dar de baja' : 'Reactivar'} icono={ficha.activo ? 'person-remove-outline' : 'person-add-outline'} variante="contorno" onPress={alternarBaja} />
              {!ficha.activo && !ficha.anonimizado ? <BotonDegradado texto="Borrar sus datos personales" icono="eye-off-outline" variante="contorno" onPress={borrarDatos} /> : null}
              <BotonDegradado texto="Borrar trabajador" icono="trash-outline" variante="peligro" onPress={borrar} />
            </Hoja>
          </Aparece>
        ) : null}
      </Pantalla>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  oficioImagen: { width: 52, height: 52 },
});
