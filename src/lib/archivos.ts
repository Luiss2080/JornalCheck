/** Archivos en el teléfono: fotos de asistencia, exportaciones y respaldos (en web se usa `archivos.web.ts`). */
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/** Guarda la foto tomada con la cámara en documentos/fotos (no se borra con la caché). */
export async function guardarFoto(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  const carpeta = new Directory(Paths.document, 'fotos');
  if (!carpeta.exists) carpeta.create({ intermediates: true, idempotent: true });
  const destino = new File(carpeta, `marca-${Date.now()}.jpg`);
  await new File(uri).copy(destino);
  return destino.uri;
}

/** Comparte un archivo de texto: CSV de la planilla o respaldo JSON. */
export async function compartirTexto(nombre: string, contenido: string, tipo: string): Promise<void> {
  const archivo = new File(Paths.cache, nombre);
  if (archivo.exists) archivo.delete();
  archivo.create();
  await archivo.write(contenido);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartir no está disponible en este teléfono');
  await Sharing.shareAsync(archivo.uri, { mimeType: tipo, dialogTitle: nombre });
}

/** PDF desde HTML (expo-print): se genera el archivo y se comparte. */
export async function compartirPdf(html: string, titulo: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartir no está disponible en este teléfono');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: titulo });
}

/** Abre el selector y devuelve el texto del archivo elegido (null si se canceló). */
export async function elegirArchivoTexto(): Promise<{ nombre: string; texto: string } | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  return { nombre: a.name, texto: await new File(a.uri).text() };
}
