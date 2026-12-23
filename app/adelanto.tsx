import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { PanelFirma } from '../src/components/Firma';
import { Text } from '../src/components/Texto';
import { Aparece, Aviso, BotonDegradado, Buscador, Campo, Cargando, Chips, EncabezadoApp, Grilla, Hoja, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { crearAdelanto, listarTrabajadores, planillaQueContiene, MENSAJE_CERRADA, type Trabajador } from '../src/db/consultas';
import { firmaValida, MENSAJE_SIN_FIRMA } from '../src/lib/firma';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { leerMonto, validarMonto } from '../src/lib/validacion';
import { nombreOficio } from '../src/ui/estados';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Tipo = 'adelanto' | 'descuento';

/** Registrar un adelanto (con firma del trabajador, RP-04) o un descuento. */
export default function NuevoAdelanto() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { avisar } = useDialogos();
  const params = useLocalSearchParams<{ trabajador?: string }>();
  const [trabajadores, setTrabajadores] = useState<Trabajador[] | null>(null);
  const [elegido, setElegido] = useState<number | null>(params.trabajador ? Number(params.trabajador) : null);
  const [busqueda, setBusqueda] = useState('');
  const [tipo, setTipo] = useState<Tipo>('adelanto');
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [firma, setFirma] = useState<string | null>(null);
  const [errores, setErrores] = useState<{ trabajador?: string; monto?: string; firma?: string; nota?: string }>({});
  const [cerrada, setCerrada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // Al cambiar de trabajador se limpia la firma (cada firma es de una persona).
  const [claveFirma, setClaveFirma] = useState(0);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const [t, p] = await Promise.all([listarTrabajadores(db), planillaQueContiene(db, hoyISO())]);
        setTrabajadores(t);
        setCerrada(!!p);
      })();
    }, [db]),
  );

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/adelantos'));
  const trabajador = trabajadores?.find((t) => t.id === elegido) ?? null;

  function elegir(id: number) {
    setElegido(id);
    setFirma(null);
    setClaveFirma((k) => k + 1);
    setErrores((e) => ({ ...e, trabajador: undefined }));
  }

  async function guardar() {
    const nuevos: typeof errores = {};
    if (!trabajador) nuevos.trabajador = 'Elige a quién se le da el adelanto';
    const errorMonto = validarMonto(monto, { maximo: 5000 });
    if (errorMonto) nuevos.monto = errorMonto;
    if (tipo === 'descuento' && !nota.trim()) nuevos.nota = 'Escribe el motivo del descuento';
    if (tipo === 'adelanto' && !firmaValida(firma)) nuevos.firma = MENSAJE_SIN_FIRMA;
    setErrores(nuevos);
    if (Object.keys(nuevos).length || !trabajador) return;
    setGuardando(true);
    try {
      const valor = leerMonto(monto);
      await crearAdelanto(db, { trabajadorId: trabajador.id, monto: valor, fecha: hoyISO(), nota: nota.trim() || null, tipo, firma: tipo === 'adelanto' ? firma : null, registradoPor: usuario?.usuario });
      await avisar({ titulo: 'Guardado correctamente', mensaje: `${tipo === 'adelanto' ? 'Adelanto' : 'Descuento'} de ${formatearMonto(valor)} para ${trabajador.nombre}. Se descuenta en la planilla de esta semana.`, tipo: 'exito' });
      volver();
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      void avisar({ titulo: 'No se pudo guardar', mensaje: m === MENSAJE_CERRADA || m === MENSAJE_SIN_FIRMA ? m : 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  const encabezado = <EncabezadoApp titulo={tipo === 'adelanto' ? 'Nuevo adelanto' : 'Nuevo descuento'} subtitulo="Queda constancia con la firma" onAtras={volver} />;

  if (!trabajadores) {
    return (
      <Pantalla encabezado={encabezado}>
        <Cargando filas={3} />
      </Pantalla>
    );
  }
  if (cerrada || trabajadores.length === 0) {
    return (
      <Pantalla encabezado={encabezado}>
        <Aviso
          titulo={cerrada ? 'Semana cerrada' : 'Todavía no hay trabajadores'}
          mensaje={cerrada ? MENSAJE_CERRADA : 'Registra a tu cuadrilla para anotar adelantos.'}
          imagen={cerrada ? imagenes.ilustraciones.planillaCerrada : imagenes.vacios.trabajadores}
          accion="Volver"
          onAccion={volver}
        />
      </Pantalla>
    );
  }

  const q = busqueda.trim().toLowerCase();
  const filtrados = trabajadores.filter((t) => !q || t.nombre.toLowerCase().includes(q));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pantalla encabezado={encabezado} pie={<BotonDegradado texto={tipo === 'adelanto' ? 'Guardar adelanto firmado' : 'Guardar descuento'} icono="checkmark" onPress={guardar} cargando={guardando} />}>
        {/* En tablet: tipo y trabajador a la izquierda, monto y firma a la derecha. */}
        <Grilla alinear="inicio">
        <View style={{ gap: espacios.l }}>
        <Aparece>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Tipo de movimiento" />
            <Chips
              opciones={[
                { valor: 'adelanto', texto: 'Adelanto', icono: 'create' },
                { valor: 'descuento', texto: 'Descuento', icono: 'remove-circle' },
              ]}
              valor={tipo}
              onCambiar={(t) => {
                setTipo(t);
                setErrores({});
              }}
              etiqueta="Tipo de movimiento"
            />
            <Text className="text-gris dark:text-noche-gris text-[13px]">{tipo === 'adelanto' ? 'Dinero entregado al trabajador: firma obligatoria.' : 'Daño, pérdida o multa acordada: no lleva firma, pero sí el motivo.'}</Text>
          </Hoja>
        </Aparece>

        <Aparece indice={1}>
          <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Trabajador" subtitulo={trabajador ? `${nombreOficio(trabajador.oficio)} · Bs ${trabajador.jornal_diario}/día` : 'Elige de la lista'} accion={trabajador ? 'Cambiar' : undefined} onAccion={() => setElegido(null)} />
            {trabajador ? (
              <OpcionHoja icono="person" imagen={imagenOficio(trabajador.oficio)} texto={trabajador.nombre} detalle="Elegido" elegida />
            ) : (
              <>
                <Buscador valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar trabajador" />
                <View>
                  {filtrados.slice(0, 8).map((t, i) => (
                    <View key={t.id}>
                      {i > 0 ? <Separador /> : null}
                      <OpcionHoja icono="person" imagen={imagenOficio(t.oficio)} texto={t.nombre} detalle={nombreOficio(t.oficio)} onPress={() => elegir(t.id)} />
                    </View>
                  ))}
                  {filtrados.length === 0 ? <Text className="text-gris dark:text-noche-gris text-[13px]">Nadie coincide con «{busqueda}».</Text> : null}
                </View>
                {errores.trabajador ? <Text className="text-peligro dark:text-noche-peligro font-negrita text-[12.5px] ml-[12px]">{errores.trabajador}</Text> : null}
              </>
            )}
          </Hoja>
        </Aparece>

        </View>
        <View style={{ gap: espacios.l }}>
        <Aparece indice={2}>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
            <TituloSeccion titulo="Monto y motivo" />
            <Campo etiqueta="Monto" icono="cash" placeholder="Ej.: 200" value={monto} onChangeText={(t) => {
              setMonto(t);
              if (errores.monto) setErrores((e) => ({ ...e, monto: undefined }));
            }} error={errores.monto} keyboardType="decimal-pad" sufijo="Bs" />
            <Campo etiqueta={tipo === 'descuento' ? 'Motivo' : 'Motivo (opcional)'} icono="chatbubble-ellipses" placeholder={tipo === 'descuento' ? 'Ej.: Casco extraviado' : 'Ej.: Compra de herramientas'} value={nota} onChangeText={(t) => {
              setNota(t);
              if (errores.nota) setErrores((e) => ({ ...e, nota: undefined }));
            }} error={errores.nota} maxLength={80} />
          </Hoja>
        </Aparece>

        {tipo === 'adelanto' ? (
          <Aparece indice={3}>
            <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
              <View className="flex-row items-center gap-[8px]">
                <Image source={imagenes.ilustraciones.firmaAdelanto} style={estilos.firmaImagen} resizeMode="contain" accessibilityIgnoresInvertColors />
                <View style={{ flex: 1 }}>
                  <TituloSeccion titulo="Firma" subtitulo={trabajador ? `${trabajador.nombre} firma que recibió el dinero` : 'Firma del trabajador'} />
                </View>
              </View>
              <PanelFirma key={claveFirma} onCambio={(f) => {
                setFirma(f);
                if (f) setErrores((e) => ({ ...e, firma: undefined }));
              }} error={errores.firma} />
            </Hoja>
          </Aparece>
        ) : null}
        </View>
        </Grilla>
      </Pantalla>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  firmaImagen: { width: 84, height: 54 },
});
