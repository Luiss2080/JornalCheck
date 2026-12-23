import Constants from 'expo-constants';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, EncabezadoApp, Grilla, Hoja, IconoMarca, Pantalla } from '../src/components/ui';
import { espacios } from '../src/ui/tokens';

const SECCIONES: { icono: 'phone-portrait' | 'camera' | 'people' | 'cloud-download' | 'trash' | 'document-text'; titulo: string; texto: string }[] = [
  { icono: 'phone-portrait', titulo: 'Tus datos quedan en el teléfono', texto: 'JornalCheck funciona sin internet y no tiene servidor: obras, trabajadores, marcas, adelantos y planillas se guardan solo en la base de datos de este teléfono (o de este navegador, en la versión web).' },
  { icono: 'camera', titulo: 'Fotos y ubicación', texto: 'La foto de la cuadrilla y la ubicación se piden solo al marcar asistencia, como constancia. Si no das permiso, la marca se guarda indicando que no hay foto o ubicación.' },
  { icono: 'people', titulo: 'Datos de los trabajadores', texto: 'Carga solo lo necesario para pagar: nombre, oficio, jornal y, si quieres, carnet y teléfono. Al darlo de alta, la app pide confirmar que aceptó que se guarden su foto, su ubicación y su firma.' },
  { icono: 'cloud-download', titulo: 'Respaldos', texto: 'El respaldo es un archivo que tú guardas y compartes. Quien tenga ese archivo puede ver los datos: guárdalo en un lugar seguro.' },
  { icono: 'trash', titulo: 'Borrar los datos', texto: 'Un trabajador sin movimientos se borra del todo. Si ya tiene marcas o adelantos, dalo de baja y usa «Borrar sus datos personales»: se quitan nombre, carnet y teléfono y quedan solo los montos como constancia. La cuenta de un capataz se borra desde Capataces. Al desinstalar la app (o borrar los datos del sitio en el navegador) se elimina todo; haz un respaldo antes si lo necesitas.' },
  { icono: 'document-text', titulo: 'Uso de la app', texto: 'JornalCheck es una herramienta de apoyo para calcular jornales. Revisa la planilla antes de pagar: el contratista es responsable de los montos que paga.' },
];

export default function Legal() {
  const encabezado = <EncabezadoApp titulo="Términos y privacidad" subtitulo="Qué se guarda y dónde" onAtras={() => router.back()} />;
  return (
    <Pantalla encabezado={encabezado}>
      <Grilla>
        {SECCIONES.map((s, i) => (
        <Aparece key={s.titulo} indice={i}>
          <Hoja relleno={espacios.l} className="flex-row gap-[12px] items-start">
            <IconoMarca icono={s.icono} tamano={44} variante={i % 2 ? 'oscuro' : 'marca'} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text accessibilityRole="header" className="text-[16px] font-extra text-tinta dark:text-noche-tinta">
                {s.titulo}
              </Text>
              <Text className="text-[14px] text-gris dark:text-noche-gris leading-[20px]">{s.texto}</Text>
            </View>
          </Hoja>
        </Aparece>
        ))}
      </Grilla>
      <Text className="text-[12.5px] text-gris dark:text-noche-gris text-center">JornalCheck {Constants.expoConfig?.version ?? ''} · Licencia MIT</Text>
    </Pantalla>
  );
}
