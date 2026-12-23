import { FontAwesome6 } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';

import { Text } from '../Texto';
import { useDialogos } from './Dialogos';
import { Pulsa } from './Pulsa';

/** Perfiles de JornalCheck. Mientras la URL sea null, el botón avisa «Muy pronto». */
export const REDES: { clave: string; etiqueta: string; icono: string; color: string; url: string | null }[] = [
  { clave: 'whatsapp', etiqueta: 'WhatsApp', icono: 'whatsapp', color: '#25D366', url: null },
  { clave: 'facebook', etiqueta: 'Facebook', icono: 'facebook-f', color: '#1877F2', url: null },
  { clave: 'instagram', etiqueta: 'Instagram', icono: 'instagram', color: '#E1306C', url: null },
  { clave: 'tiktok', etiqueta: 'TikTok', icono: 'tiktok', color: '#010101', url: null },
  { clave: 'x', etiqueta: 'X', icono: 'x-twitter', color: '#0F1419', url: null },
];

/** Fila «Síguenos en redes» con los íconos reales de cada red (FontAwesome 6, estilo de marca). */
export function Redes() {
  const { avisar } = useDialogos();

  async function abrir(etiqueta: string, url: string | null) {
    if (!url) {
      void avisar({ titulo: 'Muy pronto', mensaje: `Nuestro perfil de ${etiqueta} todavía no está disponible.`, icono: 'time-outline' });
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      void avisar({ titulo: 'No se pudo abrir el enlace', tipo: 'error' });
    }
  }

  return (
    <View className="items-center gap-[10px] mt-[18px]">
      <Text className="text-[13px] font-extra text-gris dark:text-noche-gris">Síguenos en redes</Text>
      <View className="flex-row gap-[12px]">
        {REDES.map((r) => (
          <Pulsa key={r.clave} accessibilityRole="link" accessibilityLabel={r.etiqueta} onPress={() => abrir(r.etiqueta, r.url)} className="w-[46px] h-[46px] rounded-pildora items-center justify-center dark:border dark:border-[rgba(255,255,255,0.35)]" style={[estilos.boton, { backgroundColor: r.color }]}>
            <FontAwesome6 name={r.icono} size={19} color="#FFFFFF" brand />
          </Pulsa>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  boton: { shadowColor: '#0F172A', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
});
