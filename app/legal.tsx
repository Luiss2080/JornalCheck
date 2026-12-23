import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, EncabezadoApp, Grilla, Hoja, IconoMarca, Pantalla } from '../src/components/ui';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

const SECCIONES: { icono: 'phone-portrait' | 'camera' | 'people' | 'cloud-download' | 'trash' | 'document-text'; titulo: string; texto: string }[] = [
  { icono: 'phone-portrait', titulo: 'Tus datos quedan en el teléfono', texto: 'JornalCheck funciona sin internet y no tiene servidor: obras, trabajadores, marcas, adelantos y planillas se guardan solo en la base de datos de este teléfono (o de este navegador, en la versión web).' },
  { icono: 'camera', titulo: 'Fotos y ubicación', texto: 'La foto de la cuadrilla y la ubicación se piden solo al marcar asistencia, como constancia. Si no das permiso, la marca se guarda indicando que no hay foto o ubicación.' },
  { icono: 'people', titulo: 'Datos de los trabajadores', texto: 'Carga solo lo necesario para pagar: nombre, oficio, jornal y, si quieres, carnet y teléfono. Pide su consentimiento para la foto y la firma.' },
  { icono: 'cloud-download', titulo: 'Respaldos', texto: 'El respaldo es un archivo que tú guardas y compartes. Quien tenga ese archivo puede ver los datos: guárdalo en un lugar seguro.' },
  { icono: 'trash', titulo: 'Borrar los datos', texto: 'Al desinstalar la app (o borrar los datos del sitio en el navegador) se eliminan todos los datos. Haz un respaldo antes si los necesitas.' },
  { icono: 'document-text', titulo: 'Uso de la app', texto: 'JornalCheck es una herramienta de apoyo para calcular jornales. Revisa la planilla antes de pagar: el contratista es responsable de los montos que paga.' },
];

export default function Legal() {
  const encabezado = <EncabezadoApp titulo="Términos y privacidad" subtitulo="Qué se guarda y dónde" onAtras={() => router.back()} />;
  return (
    <Pantalla encabezado={encabezado}>
      <Grilla>
        {SECCIONES.map((s, i) => (
        <Aparece key={s.titulo} indice={i}>
          <Hoja relleno={espacios.l} style={estilos.fila}>
            <IconoMarca icono={s.icono} tamano={44} variante={i % 2 ? 'oscuro' : 'marca'} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" style={estilos.titulo}>
                {s.titulo}
              </Text>
              <Text style={estilos.texto}>{s.texto}</Text>
            </View>
          </Hoja>
        </Aparece>
        ))}
      </Grilla>
      <Text style={estilos.version}>JornalCheck {Constants.expoConfig?.version ?? ''} · Licencia MIT</Text>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', gap: espacios.m, alignItems: 'flex-start' },
  titulo: { fontSize: 16, fontFamily: fuentes.extra, color: neutros.tinta },
  texto: { fontSize: 14, color: neutros.gris, lineHeight: 20 },
  version: { fontSize: 12.5, color: neutros.gris, textAlign: 'center' },
});
