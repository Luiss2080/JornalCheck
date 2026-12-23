import { useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../auth';
import { CLAVE_MIN } from '../lib/roles';
import { espacios } from '../ui/tokens';
import { BotonDegradado, Campo, HojaApp, useDialogos } from './ui';

/** Hoja para cambiar la contraseña (Ajustes y Perfil). */
export function HojaClave({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const { cambiarClave } = useSesion();
  const { avisar } = useDialogos();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [errores, setErrores] = useState<{ actual?: string; nueva?: string; repetir?: string }>({});
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const e: typeof errores = {};
    if (!actual) e.actual = 'Completa este campo';
    if (nueva.length < CLAVE_MIN) e.nueva = `Usa al menos ${CLAVE_MIN} caracteres`;
    if (repetir !== nueva) e.repetir = 'Las contraseñas no coinciden';
    setErrores(e);
    if (Object.keys(e).length) return;
    setGuardando(true);
    const r = await cambiarClave(actual, nueva);
    setGuardando(false);
    if (!r.ok) {
      setErrores({ [r.campo === 'nueva' ? 'nueva' : 'actual']: r.error });
      return;
    }
    onCerrar();
    setActual('');
    setNueva('');
    setRepetir('');
    void avisar({ titulo: 'Contraseña cambiada', mensaje: 'La próxima vez entra con la contraseña nueva.', tipo: 'exito' });
  }

  return (
    <HojaApp visible={visible} titulo="Cambiar contraseña" subtitulo={`Mínimo ${CLAVE_MIN} caracteres`} onCerrar={onCerrar}>
      <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
        <Campo etiqueta="Contraseña actual" icono="lock-closed" placeholder="Tu contraseña" value={actual} onChangeText={setActual} error={errores.actual} secreto />
        <Campo etiqueta="Contraseña nueva" icono="key" placeholder="Nueva contraseña" value={nueva} onChangeText={setNueva} error={errores.nueva} secreto />
        <Campo etiqueta="Repite la contraseña nueva" icono="key" placeholder="Repetir" value={repetir} onChangeText={setRepetir} error={errores.repetir} secreto />
        <BotonDegradado texto="Cambiar contraseña" icono="checkmark" onPress={guardar} cargando={guardando} />
      </View>
    </HojaApp>
  );
}
