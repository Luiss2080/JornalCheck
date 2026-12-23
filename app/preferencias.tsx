import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, Chips, EncabezadoApp, Hoja, Interruptor, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { ESCALAS_TEXTO } from '../src/db/cuentas';
import { TIPOS, TIPOS_AVISO, type TipoAviso } from '../src/db/extras';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

export default function Preferencias() {
  const { preferencias, cambiarPreferencias, puede } = useSesion();
  const { toast } = useDialogos();
  // El capataz no recibe el recordatorio de cierre de semana.
  const tipos = TIPOS.filter((t) => t !== 'semana' || puede('ver_planilla'));

  function alternar(tipo: TipoAviso, encendido: boolean) {
    const apagados = encendido ? preferencias.avisosApagados.filter((t) => t !== tipo) : [...preferencias.avisosApagados, tipo];
    void cambiarPreferencias({ ...preferencias, avisosApagados: apagados });
    toast({ texto: `${TIPOS_AVISO[tipo].texto}: ${encendido ? 'encendido' : 'apagado'}`, icono: encendido ? 'notifications' : 'notifications-off' });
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
          <View style={estilos.muestra}>
            <Text style={estilos.muestraTitulo}>Juan Pérez · Presente</Text>
            <Text style={estilos.muestraTexto}>Así se ve el texto con el tamaño elegido.</Text>
          </View>
        </Hoja>
      </Aparece>

      <Aparece indice={2}>
        <Hoja relleno={espacios.l} style={{ flexDirection: 'row', gap: espacios.m, alignItems: 'center' }}>
          <Ionicons name="information-circle" size={22} color={neutros.gris} />
          <Text style={[estilos.muestraTexto, { flex: 1 }]}>El tema oscuro y otros idiomas todavía no están disponibles. La app funciona en español.</Text>
        </Hoja>
      </Aparece>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  muestra: { backgroundColor: neutros.fondoClaro, borderRadius: 16, padding: espacios.l, gap: 4 },
  muestraTitulo: { fontSize: 16, fontFamily: fuentes.extra, color: neutros.tinta },
  muestraTexto: { fontSize: 14, color: neutros.gris, lineHeight: 20 },
});
