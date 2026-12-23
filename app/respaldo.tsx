import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, EncabezadoApp, FilaDato, Hoja, Pantalla, TituloSeccion, useDialogos } from '../src/components/ui';
import { compartirTexto, elegirArchivoTexto, guardarFotoDeRespaldo, leerFotoParaRespaldo } from '../src/lib/archivos';
import { fechaCorta } from '../src/lib/fechas';
import { hoyISO } from '../src/lib/format';
import { crearRespaldo, leerRespaldo, restaurarRespaldo, resumenRespaldo } from '../src/lib/respaldo';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

/** Respaldo (HU-06): guardar todos los datos en un archivo y restaurarlos en otro teléfono. */
export default function Respaldo() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const { avisar, confirmar } = useDialogos();
  const [trabajando, setTrabajando] = useState<'exportar' | 'importar' | null>(null);

  async function exportar() {
    setTrabajando('exportar');
    try {
      const r = await crearRespaldo(db, usuario?.empresa ?? null, new Date(), leerFotoParaRespaldo);
      await compartirTexto(`jornalcheck-respaldo-${hoyISO()}.json`, JSON.stringify(r), 'application/json');
      const n = resumenRespaldo(r);
      void avisar({ titulo: 'Respaldo listo', mensaje: `${n.trabajadores} trabajadores, ${n.asistencias} marcas, ${n.adelantos} adelantos y ${n.fotos} fotos.${n.fotosOmitidas ? ` ${n.fotosOmitidas} fotos no entraron (pesan mucho o ya no están en el teléfono).` : ''} Guárdalo en tu correo o en la nube.`, tipo: 'exito' });
    } catch (e) {
      void avisar({ titulo: 'No se pudo crear el respaldo', mensaje: e instanceof Error ? e.message : undefined, tipo: 'error' });
    } finally {
      setTrabajando(null);
    }
  }

  async function importar() {
    setTrabajando('importar');
    try {
      const archivo = await elegirArchivoTexto();
      if (!archivo) return;
      const r = leerRespaldo(archivo.texto);
      const n = resumenRespaldo(r);
      const ok = await confirmar({
        titulo: 'Restaurar el respaldo',
        mensaje: `Del ${fechaCorta(r.creado.slice(0, 10))}: ${n.obras} obras, ${n.trabajadores} trabajadores, ${n.asistencias} marcas, ${n.adelantos} adelantos, ${n.planillas} planillas y ${n.fotos} fotos. Reemplaza todos los datos actuales de la empresa y no se puede deshacer.`,
        icono: 'cloud-upload-outline',
        textoAceptar: 'Restaurar',
        peligro: true,
      });
      if (!ok) return;
      await restaurarRespaldo(db, r, guardarFotoDeRespaldo);
      await avisar({ titulo: 'Datos restaurados', tipo: 'exito' });
      router.replace('/');
    } catch (e) {
      void avisar({ titulo: 'No se pudo restaurar', mensaje: e instanceof Error ? e.message : 'Intenta de nuevo.', tipo: 'error' });
    } finally {
      setTrabajando(null);
    }
  }

  return (
    <Pantalla encabezado={<EncabezadoApp titulo="Respaldo de datos" subtitulo="Guarda o restaura un archivo" onAtras={() => (router.canGoBack() ? router.back() : router.replace('/ajustes'))} />}>
      <Aparece>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.m, alignItems: 'stretch' }}>
          <Image source={imagenes.ilustraciones.respaldo} style={estilos.imagen} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text className="text-gris dark:text-noche-gris text-[14px] leading-[20px] text-center">Los datos viven solo en este teléfono. Guarda un respaldo cada semana, después de cerrar la planilla.</Text>
          <BotonDegradado texto="Guardar respaldo" icono="cloud-download-outline" onPress={exportar} cargando={trabajando === 'exportar'} />
          <BotonDegradado texto="Restaurar desde archivo" icono="cloud-upload-outline" variante="contorno" onPress={importar} cargando={trabajando === 'importar'} />
        </Hoja>
      </Aparece>
      <Aparece indice={1}>
        <Hoja relleno={espacios.l}>
          <TituloSeccion titulo="Qué incluye" />
          <FilaDato etiqueta="Obras y cuadrillas" valor="Sí" />
          <FilaDato etiqueta="Trabajadores y jornales" valor="Sí" />
          <FilaDato etiqueta="Asistencias (hora y ubicación)" valor="Sí" />
          <FilaDato etiqueta="Adelantos con firma" valor="Sí" />
          <FilaDato etiqueta="Planillas cerradas" valor="Sí" />
          <FilaDato etiqueta="Fotos de asistencia" valor="Sí, hasta 1,5 MB cada una" />
          <FilaDato etiqueta="Cuentas y contraseñas" valor="No, se crean en cada teléfono" separador={false} />
        </Hoja>
      </Aparece>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  imagen: { width: '100%', height: 150 },
});
