import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import {
  Acordeon,
  Aparece,
  Aviso,
  BotonDegradado,
  Campo,
  Chips,
  EncabezadoApp,
  estilosAcordeon,
  Hoja,
  HojaApp,
  IconoMarca,
  Insignia,
  OpcionHoja,
  Grilla, Pantalla,
  Redes,
  Separador,
  TituloSeccion,
  useDialogos,
} from '../src/components/ui';
import { cambiarEstadoReporte, crearReporte, ESTADOS_REPORTE, listarReportes, TEMAS_REPORTE, validarReporte, type EstadoReporte, type Reporte } from '../src/db/extras';
import { fechaCorta } from '../src/lib/fechas';
import { imagenes } from '../src/ui/imagenes';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

type Icono = keyof typeof Ionicons.glyphMap;

const PREGUNTAS: { icono: Icono; pregunta: string; respuesta: string }[] = [
  { icono: 'camera', pregunta: '¿Cómo marco la asistencia?', respuesta: 'Toca el botón central «Asistencia», elige la cuadrilla, saca la foto del grupo y marca a cada uno como presente, medio día o falta. La hora y la ubicación se guardan solas.' },
  { icono: 'location', pregunta: '¿Qué pasa si no hay GPS o señal?', respuesta: 'La marca se guarda igual, con la indicación «sin ubicación». JornalCheck funciona sin internet: todo queda en el teléfono.' },
  { icono: 'create', pregunta: '¿Por qué el adelanto pide firma?', respuesta: 'La firma del trabajador con el dedo es la constancia de que recibió el dinero. Sin firma el adelanto no se guarda; los descuentos (por ejemplo, un casco perdido) no la necesitan.' },
  { icono: 'calculator', pregunta: '¿Cómo se calcula la planilla?', respuesta: 'Jornales de la semana más horas extra (cada hora sobre 8 vale el jornal ÷ 8 por el factor de Ajustes) menos adelantos, descuentos y el saldo arrastrado de semanas anteriores.' },
  { icono: 'lock-closed', pregunta: '¿Puedo cambiar una semana cerrada?', respuesta: 'No. Al cerrar la semana los montos quedan fijos para que nadie los cambie después. Si hubo un error, registra el ajuste en la semana siguiente.' },
  { icono: 'cloud-download', pregunta: '¿Cómo no pierdo mis datos?', respuesta: 'En Ajustes → Respaldo de datos guarda un archivo de vez en cuando y compártelo a tu correo o a otro teléfono. Con ese archivo se restaura todo.' },
];

export default function Ayuda() {
  const db = useSQLiteContext();
  const { usuario, puede } = useSesion();
  const { toast, avisar } = useDialogos();
  const [abierta, setAbierta] = useState<number | null>(0);
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [formulario, setFormulario] = useState(false);
  const [tema, setTema] = useState<string>('');
  const [detalle, setDetalle] = useState('');
  const [errores, setErrores] = useState<{ tema?: string; detalle?: string }>({});
  const [guardando, setGuardando] = useState(false);
  const [elegido, setElegido] = useState<Reporte | null>(null);
  const [respuesta, setRespuesta] = useState('');
  const gestiona = puede('configurar');

  const cargar = useCallback(async () => setReportes(await listarReportes(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function enviar() {
    const e = validarReporte(tema, detalle);
    setErrores(e);
    if (e.tema || e.detalle) return;
    setGuardando(true);
    try {
      await crearReporte(db, { tema, detalle, creadoPor: usuario?.nombre });
      setFormulario(false);
      setTema('');
      setDetalle('');
      await cargar();
      toast({ texto: gestiona ? 'Reporte guardado' : 'Reporte enviado al contratista', icono: 'send' });
    } catch {
      void avisar({ titulo: 'No se pudo guardar', mensaje: 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(estado: EstadoReporte) {
    if (!elegido) return;
    await cambiarEstadoReporte(db, elegido.id, estado, respuesta);
    setElegido(null);
    setRespuesta('');
    await cargar();
    toast({ texto: `Reporte en «${ESTADOS_REPORTE[estado].texto}»`, icono: 'checkmark-circle' });
  }

  const encabezado = <EncabezadoApp titulo="Centro de ayuda" subtitulo={`${PREGUNTAS.length} preguntas · reportes`} onAtras={() => router.back()} solape={0} />;

  return (
    <Pantalla encabezado={encabezado} solape={0}>
      <Aparece style={{ gap: espacios.m, marginTop: espacios.l }}>
        <Encabezado icono="help-circle" titulo="Preguntas frecuentes" subtitulo="Toca una para ver la respuesta" />
        <Grilla separacion={espacios.m} alinear="inicio">
          {PREGUNTAS.map((p, i) => (
          <Aparece key={p.pregunta} indice={i}>
            <Acordeon titulo={p.pregunta} icono={p.icono} oscuro={i % 2 === 1} abierto={abierta === i} onAlternar={() => setAbierta(abierta === i ? null : i)}>
              <Text style={estilosAcordeon.texto}>{p.respuesta}</Text>
            </Acordeon>
          </Aparece>
          ))}
        </Grilla>
      </Aparece>

      <Aparece indice={3} style={{ gap: espacios.m }}>
        <Encabezado icono="chatbubbles" titulo="¿Algo no funciona?" subtitulo={gestiona ? 'Anota el problema y sigue su estado' : 'Cuéntale al contratista qué pasó'} />
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="alert-circle" texto="Reportar un problema" detalle="Marcas, adelantos, planilla o la app" onPress={() => setFormulario(true)} />
          <Separador />
          <OpcionHoja icono="sparkles" texto="Ver la bienvenida otra vez" detalle="Los 3 pasos para empezar" onPress={() => router.push('/bienvenida')} />
          <Separador />
          <OpcionHoja icono="document-text" texto="Términos y privacidad" detalle="Qué datos se guardan y dónde" onPress={() => router.push('/legal')} />
        </Hoja>
      </Aparece>

      <Aparece indice={4} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Reportes" subtitulo={reportes.length ? `${reportes.filter((r) => r.estado !== 'resuelto').length} sin resolver` : undefined} />
        {reportes.length === 0 ? (
          <Aviso titulo="Sin reportes" mensaje="Cuando reportes un problema, vas a ver aquí si está abierto, en revisión o resuelto." imagen={imagenes.vacios.ayuda} />
        ) : (
          <Hoja relleno={espacios.m}>
            {reportes.map((r, i) => (
              <View key={r.id}>
                {i > 0 ? <Separador /> : null}
                <OpcionHoja
                  icono={r.estado === 'resuelto' ? 'checkmark-done' : r.estado === 'en_revision' ? 'hourglass' : 'alert-circle'}
                  texto={`${r.tema} · ${fechaCorta(r.creado_en.slice(0, 10))}`}
                  detalle={`${r.detalle}${r.respuesta ? `\nRespuesta: ${r.respuesta}` : ''}${r.creado_por ? `\nPor ${r.creado_por}` : ''}`}
                  derecha={<Insignia texto={ESTADOS_REPORTE[r.estado].texto} tono={ESTADOS_REPORTE[r.estado].tono} />}
                  onPress={gestiona ? () => setElegido(r) : undefined}
                />
              </View>
            ))}
          </Hoja>
        )}
      </Aparece>

      <Aparece indice={5}>
        <Hoja relleno={espacios.xl} style={{ alignItems: 'center', gap: espacios.m }}>
          <Text style={estilos.redes}>Síguenos y escríbenos</Text>
          <Redes />
        </Hoja>
      </Aparece>

      <HojaApp visible={formulario} titulo="Reportar un problema" subtitulo="Queda guardado en este teléfono para el contratista" onCerrar={() => setFormulario(false)}>
        <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
          <View style={{ gap: espacios.s }}>
            <Text style={estilos.etiqueta}>Tema</Text>
            <Chips
              opciones={TEMAS_REPORTE.map((t) => ({ valor: t, texto: t }))}
              valor={tema || null}
              onCambiar={(t) => {
                setTema(t);
                setErrores((e) => ({ ...e, tema: undefined }));
              }}
              etiqueta="Tema del reporte"
            />
            {errores.tema ? <Text style={estilos.error}>{errores.tema}</Text> : null}
          </View>
          <Campo
            etiqueta="¿Qué pasó?"
            icono="chatbox-ellipses"
            placeholder="Ej.: la foto de la cuadrilla no se guardó"
            value={detalle}
            onChangeText={(t) => {
              setDetalle(t);
              if (errores.detalle) setErrores((e) => ({ ...e, detalle: undefined }));
            }}
            error={errores.detalle}
            multiline
            maxLength={500}
            ayuda={`${detalle.trim().length} de 500 caracteres`}
          />
          <BotonDegradado texto="Enviar reporte" icono="send" onPress={enviar} cargando={guardando} />
        </View>
      </HojaApp>

      <HojaApp visible={!!elegido} titulo={elegido ? `${elegido.tema}: ${ESTADOS_REPORTE[elegido.estado].texto}` : ''} subtitulo={elegido?.detalle} onCerrar={() => setElegido(null)}>
        <View style={{ gap: espacios.m, paddingTop: espacios.m }}>
          <Campo etiqueta="Respuesta (opcional)" icono="chatbubble" placeholder="Ej.: ya corregí la marca" value={respuesta} onChangeText={setRespuesta} maxLength={200} />
          <BotonDegradado texto="Pasar a En revisión" icono="hourglass" variante="contorno" onPress={() => void cambiarEstado('en_revision')} />
          <BotonDegradado texto="Marcar como resuelto" icono="checkmark-done" onPress={() => void cambiarEstado('resuelto')} />
          {elegido?.estado === 'resuelto' ? <BotonDegradado texto="Reabrir" icono="refresh" variante="contorno" onPress={() => void cambiarEstado('abierto')} /> : null}
        </View>
      </HojaApp>
    </Pantalla>
  );
}

function Encabezado({ icono, titulo, subtitulo }: { icono: Icono; titulo: string; subtitulo: string }) {
  return (
    <View style={estilos.seccion}>
      <IconoMarca icono={icono} tamano={46} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={estilos.seccionTitulo}>
          {titulo}
        </Text>
        <Text style={estilos.seccionSub}>{subtitulo}</Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { flexDirection: 'row', alignItems: 'center', gap: espacios.m },
  seccionTitulo: { fontSize: 20, fontFamily: fuentes.extra, color: neutros.tinta },
  seccionSub: { fontSize: 13.5, color: neutros.gris },
  redes: { fontSize: 17, fontFamily: fuentes.extra, color: neutros.tinta },
  etiqueta: { fontSize: 14, fontFamily: fuentes.negrita, color: neutros.tinta },
  error: { fontSize: 13, color: '#dc2626' },
});
