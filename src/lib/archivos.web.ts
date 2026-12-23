/**
 * Reemplazo para el navegador (react-native-web) de `archivos.ts`: en web no existen el sistema de
 * archivos ni la hoja de compartir del teléfono, así que se descarga el archivo o se abre la impresión.
 * Misma interfaz que la versión nativa; las pantallas no cambian.
 */
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';

/** La cámara en web devuelve un data URL: se guarda tal cual en la base. */
export async function guardarFoto(uri: string): Promise<string> {
  return uri;
}

/** Descarga un archivo de texto (CSV de la planilla o respaldo JSON). */
export async function compartirTexto(nombre: string, contenido: string, tipo: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([contenido], { type: `${tipo};charset=utf-8` }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Abre la impresión del navegador (desde ahí se elige «Guardar como PDF»). */
export async function compartirPdf(html: string, _titulo: string): Promise<void> {
  await Print.printAsync({ html });
}

/** Abre el selector de archivos y devuelve el texto (null si se canceló). */
export async function elegirArchivoTexto(): Promise<{ nombre: string; texto: string } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], multiple: false });
  if (r.canceled || !r.assets?.length || !r.assets[0].file) return null;
  return { nombre: r.assets[0].name, texto: await r.assets[0].file.text() };
}

/** En web las fotos ya son data URL dentro de la base: el respaldo las lleva tal cual. */
export async function leerFotoParaRespaldo(uri: string, tope: number): Promise<string | null> {
  return uri.startsWith('data:') && uri.length <= tope ? uri : null;
}

export async function guardarFotoDeRespaldo(dataUrl: string): Promise<string> {
  return dataUrl;
}
