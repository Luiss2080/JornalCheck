import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Chips } from '../src/components/Chips';
import { Marco } from '../src/components/Marco';
import { Tarjeta } from '../src/components/Tarjeta';
import { Vacio } from '../src/components/Vacio';
import {
  crearAdelanto,
  listarAdelantos,
  listarTrabajadores,
  MENSAJE_CERRADA,
  type Adelanto,
  type Trabajador,
} from '../src/db/consultas';
import { fechaCorta } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { imagenes } from '../src/ui/imagenes';
import { colores, radios } from '../src/theme';
import { Text } from '../src/components/Texto';

type Tipo = 'adelanto' | 'descuento';

export default function Adelantos() {
  const db = useSQLiteContext();
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [lista, setLista] = useState<Adelanto[]>([]);
  const [cargado, setCargado] = useState(false);
  const [trabajadorId, setTrabajadorId] = useState<number | null>(null);
  const [tipo, setTipo] = useState<Tipo>('adelanto');
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [errores, setErrores] = useState<{ trabajador?: string; monto?: string }>({});
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    const [t, l] = await Promise.all([listarTrabajadores(db), listarAdelantos(db)]);
    setTrabajadores(t);
    setLista(l);
    setCargado(true);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function guardar() {
    const numero = Number(monto.trim().replace(',', '.'));
    const nuevos: typeof errores = {};
    if (trabajadorId == null) nuevos.trabajador = 'Elegí un trabajador';
    if (!monto.trim()) nuevos.monto = 'Completá este campo';
    else if (!Number.isFinite(numero)) nuevos.monto = 'Ingresá un número válido';
    else if (numero <= 0) nuevos.monto = 'El monto debe ser mayor a 0';
    setErrores(nuevos);
    if (Object.keys(nuevos).length || trabajadorId == null) return;

    setGuardando(true);
    try {
      // RN-08: el descuento va a la misma tabla con la nota «descuento».
      const texto = tipo === 'descuento' ? ['descuento', nota.trim()].filter(Boolean).join(': ') : nota.trim();
      await crearAdelanto(db, trabajadorId, numero, hoyISO(), texto || null);
      setMonto('');
      setNota('');
      setErrores({});
      await cargar();
    } catch (e) {
      Alert.alert(e instanceof Error && e.message === MENSAJE_CERRADA ? MENSAJE_CERRADA : 'No se pudo guardar. Intentá de nuevo');
    } finally {
      setGuardando(false);
    }
  }

  if (cargado && trabajadores.length === 0) {
    return (
      <Marco titulo="Adelantos" subtitulo="Adelantos y descuentos por trabajador">
        <Vacio
          imagen={imagenes.vacios.trabajadores}
          titulo="Todavía no hay trabajadores"
          texto="Registrá a alguien para anotarle adelantos y descuentos."
          accion={{ titulo: 'Agregar trabajador', onPress: () => router.push('/trabajador') }}
        />
      </Marco>
    );
  }

  return (
    <Marco titulo="Adelantos" subtitulo="Adelantos y descuentos por trabajador">
      <Tarjeta estilo={estilos.tarjeta}>
        <Text style={estilos.titulo}>Nuevo registro</Text>
        <Chips<Tipo>
          opciones={[
            { valor: 'adelanto', etiqueta: 'Adelanto' },
            { valor: 'descuento', etiqueta: 'Descuento' },
          ]}
          valor={tipo}
          onCambio={setTipo}
        />
        <Text style={estilos.etiqueta}>Trabajador</Text>
        <Chips opciones={trabajadores.map((t) => ({ valor: t.id, etiqueta: t.nombre }))} valor={trabajadorId} onCambio={setTrabajadorId} />
        {errores.trabajador ? <Text style={estilos.error}>{errores.trabajador}</Text> : null}
        <Campo etiqueta="Monto (Bs)" icono="cash" keyboardType="decimal-pad" value={monto} onChangeText={setMonto} error={errores.monto} />
        <Campo etiqueta="Nota (opcional)" icono="create" value={nota} onChangeText={setNota} autoCapitalize="sentences" />
        <BotonDegradado titulo={tipo === 'adelanto' ? 'Guardar adelanto' : 'Guardar descuento'} icono="save" onPress={guardar} cargando={guardando} />
      </Tarjeta>

      <Text style={estilos.seccion}>Historial</Text>
      {cargado && lista.length === 0 ? (
        <Vacio
          imagen={imagenes.vacios.adelantos}
          titulo="Sin adelantos todavía"
          texto="Lo que anotes se resta solo de la planilla semanal."
        />
      ) : (
        lista.map((a) => (
          <Tarjeta key={a.id} estilo={estilos.fila}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.nombre}>{a.nombre}</Text>
              <Text style={estilos.sub}>
                {fechaCorta(a.fecha)}
                {a.nota ? ` · ${a.nota}` : ''}
              </Text>
            </View>
            <Text style={estilos.monto}>− {formatearMonto(a.monto)}</Text>
          </Tarjeta>
        ))
      )}
    </Marco>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { padding: 16, gap: 12 },
  titulo: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  etiqueta: { color: colores.textoSuave, fontFamily: 'Nunito_600SemiBold', marginTop: 4 },
  error: { color: colores.peligro, fontSize: 13 },
  seccion: { fontSize: 18, fontFamily: 'Nunito_800ExtraBold', color: colores.texto, marginTop: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 64, borderRadius: radios.campo },
  nombre: { fontSize: 15, fontFamily: 'Nunito_700Bold', color: colores.texto },
  sub: { fontSize: 12, color: colores.textoSuave },
  monto: { fontSize: 15, fontFamily: 'Nunito_800ExtraBold', color: colores.peligro },
});
