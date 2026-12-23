import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Chips, EncabezadoApp, Hoja, Interruptor, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { ESCALAS_TEXTO } from '../src/db/cuentas';
import { TIPOS, TIPOS_AVISO, type TipoAviso } from '../src/db/extras';
import { espacios } from '../src/ui/tokens';
import { AVISOS_DEL_SISTEMA, pedirPermisoAvisos } from '../src/lib/notificaciones';
import { MODOS_TEMA, useTema } from '../src/ui/tema';

export default function Preferencias() {
  const { c } = useTema();
  const { preferencias, cambiarPreferencias, puede } = useSesion();
  const { toast } = useDialogos();
  // El capataz no recibe el recordatorio de cierre de semana.
  const tipos = TIPOS.filter((t) => t !== 'semana' || puede('ver_planilla'));

  function alternar(tipo: TipoAviso, encendido: boolean) {
    const apagados = encendido ? preferencias.avisosApagados.filter((t) => t !== tipo) : [...preferencias.avisosApagados, tipo];
    void cambiarPreferencias({ ...preferencias, avisosApagados: apagados });
    toast({ texto: `${TIPOS_AVISO[tipo].texto}: ${encendido ? 'encendido' : 'apagado'}`, icono: encendido ? 'notifications' : 'notifications-off' });
  }

  async function alternarRecordatorios(encendido: boolean) {
    if (encendido && !(await pedirPermisoAvisos())) {
      toast({ texto: 'Sin permiso para avisar: actívalo en los ajustes del teléfono', icono: 'notifications-off' });
      return;
    }
    void cambiarPreferencias({ ...preferencias, recordatorios: encendido });
    toast({ texto: encendido ? 'Recordatorios encendidos' : 'Recordatorios apagados', icono: encendido ? 'alarm' : 'notifications-off' });
  }

  const encabezado = <EncabezadoApp titulo="Preferencias" subtitulo="Se guardan para tu cuenta" onAtras={() => router.back()} />;

  return (
    <Pantalla encabezado={encabezado}>
      <Aparece>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.s }}>
          <TituloSeccion titulo="Avisos" subtitulo="Qué aparece en la campana del inicio" />
          {tipos.map((t, i) => (
            <View key={t}>
              {i > 0 ? <Separador /> : null}
              <Interruptor icono={TIPOS_AVISO[t].icono as keyof typeof Ionicons.glyphMap} texto={TIPOS_AVISO[t].texto} detalle={TIPOS_AVISO[t].detalle} valor={!preferencias.avisosApagados.includes(t)} onCambiar={(v) => alternar(t, v)} />
            </View>
          ))}
          {AVISOS_DEL_SISTEMA ? (
            <View>
              <Separador />
              <Interruptor
                icono="alarm"
                texto="Recordatorios en el teléfono"
                detalle={puede('ver_planilla') ? 'Asistencia a las 9:00 y cierre de semana el viernes a las 17:00' : 'Marcar la asistencia a las 9:00'}
                valor={preferencias.recordatorios}
                onCambiar={(v) => void alternarRecordatorios(v)}
              />
            </View>
          ) : null}
        </Hoja>
      </Aparece>

      <Aparece indice={1}>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
          <TituloSeccion titulo="Tamaño del texto" subtitulo="Para leer mejor en la obra, con sol" />
          <Chips
            opciones={ESCALAS_TEXTO.map((e) => ({ valor: e.valor, texto: e.texto }))}
            valor={preferencias.texto}
            onCambiar={(v) => void cambiarPreferencias({ ...preferencias, texto: v })}
            etiqueta="Tamaño del texto"
          />
          <View className="bg-fondo-claro dark:bg-noche-fondo rounded-campo p-[16px] gap-[4px]">
            <Text className="text-[16px] font-extra text-tinta dark:text-noche-tinta">Juan Pérez · Presente</Text>
            <Text className="text-[14px] text-gris dark:text-noche-gris leading-[20px]">Así se ve el texto con el tamaño elegido.</Text>
          </View>
        </Hoja>
      </Aparece>

      <Aparece indice={2}>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
          <TituloSeccion titulo="Tema" subtitulo="Oscuro descansa la vista de noche; Sistema sigue al teléfono" />
          <Chips
            opciones={MODOS_TEMA.map((m) => ({ valor: m.valor, texto: m.texto, icono: m.icono }))}
            valor={preferencias.tema}
            onCambiar={(v) => {
              void cambiarPreferencias({ ...preferencias, tema: v });
              toast({ texto: `Tema ${MODOS_TEMA.find((m) => m.valor === v)?.texto.toLowerCase()}`, icono: v === 'oscuro' ? 'moon' : v === 'claro' ? 'sunny' : 'phone-portrait' });
            }}
            etiqueta="Tema"
          />
        </Hoja>
      </Aparece>

      <Aparece indice={3}>
        <Hoja relleno={espacios.l} style={{ flexDirection: 'row', gap: espacios.m, alignItems: 'center' }}>
          <Ionicons name="information-circle" size={22} color={c.gris} />
          <Text className="text-[14px] text-gris dark:text-noche-gris leading-[20px]" style={{ flex: 1 }}>La app funciona en español. El tema y el tamaño del texto se recuerdan en este teléfono para tu cuenta.</Text>
        </Hoja>
      </Aparece>
    </Pantalla>
  );
}
