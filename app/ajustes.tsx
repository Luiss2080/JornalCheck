import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSesion } from '../src/auth';
import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { guardarAjuste } from '../src/db/ajustes';
import { factorExtra } from '../src/db/consultas';
import { FACTOR_EXTRA } from '../src/lib/pago';
import { colores, radios, sombra } from '../src/theme';

export default function Ajustes() {
  const db = useSQLiteContext();
  const { usuario, salir, cambiarClave } = useSesion();

  const [factor, setFactor] = useState(String(FACTOR_EXTRA).replace('.', ','));
  const [errorFactor, setErrorFactor] = useState<string | null>(null);

  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [errorClave, setErrorClave] = useState<string | null>(null);
  const [guardandoClave, setGuardandoClave] = useState(false);

  useFocusEffect(
    useCallback(() => {
      factorExtra(db).then((f) => setFactor(String(f).replace('.', ',')));
    }, [db]),
  );

  async function guardarFactor() {
    const numero = Number(factor.trim().replace(',', '.'));
    if (!factor.trim()) return setErrorFactor('Completá este campo');
    if (!Number.isFinite(numero)) return setErrorFactor('Ingresá un número válido');
    if (numero < 1 || numero > 5) return setErrorFactor('Usá un valor entre 1 y 5');
    try {
      await guardarAjuste(db, 'factor_extra', String(numero));
      setErrorFactor(null);
      Alert.alert('Guardado', 'Las próximas planillas usan este factor.');
    } catch (e) {
      console.error(e);
      setErrorFactor('No se pudo guardar. Intentá de nuevo');
    }
  }

  async function guardarClave() {
    if (!actual) return setErrorClave('Escribí tu contraseña actual');
    setGuardandoClave(true);
    const r = await cambiarClave(actual, nueva);
    setGuardandoClave(false);
    if (!r.ok) return setErrorClave(r.error);
    setErrorClave(null);
    setActual('');
    setNueva('');
    Alert.alert('Guardado', 'Tu contraseña se actualizó.');
  }

  function confirmarSalida() {
    Alert.alert('Cerrar sesión', '¿Querés salir de JornalCheck? Tus datos quedan guardados en el teléfono.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => void salir() },
    ]);
  }

  const horaExtra = Number(factor.replace(',', '.'));

  return (
    <ScrollView contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Ajustes' }} />

      <View style={[estilos.tarjeta, sombra]}>
        <Titulo icono="time" texto="Horas extra" />
        <Text style={estilos.ayuda}>Cada hora sobre las 8 se paga a (jornal ÷ 8) × este factor. Por defecto 1,5.</Text>
        <Campo etiqueta="Factor de horas extra" icono="flash" keyboardType="decimal-pad" value={factor} onChangeText={setFactor} error={errorFactor} />
        {Number.isFinite(horaExtra) && horaExtra > 0 ? <Text style={estilos.ayuda}>Ejemplo: jornal de Bs 100 → cada hora extra paga Bs {((100 / 8) * horaExtra).toFixed(2).replace('.', ',')}.</Text> : null}
        <BotonDegradado titulo="Guardar factor" icono="save" onPress={guardarFactor} />
      </View>

      <View style={[estilos.tarjeta, sombra]}>
        <Titulo icono="lock-closed" texto="Contraseña" />
        <Text style={estilos.ayuda}>Usuario: {usuario}</Text>
        <Campo etiqueta="Contraseña actual" icono="lock-closed" secreto value={actual} onChangeText={setActual} />
        <Campo etiqueta="Contraseña nueva" icono="key" secreto value={nueva} onChangeText={setNueva} error={errorClave} />
        <BotonDegradado titulo="Cambiar contraseña" icono="shield-checkmark" onPress={guardarClave} cargando={guardandoClave} />
      </View>

      <View style={[estilos.tarjeta, sombra]}>
        <Titulo icono="information-circle" texto="Acerca de" />
        <Text style={estilos.ayuda}>JornalCheck {Constants.expoConfig?.version ?? ''}</Text>
        <Text style={estilos.ayuda}>Funciona sin internet: tus datos viven solo en este teléfono y no se envían a ningún servidor. Para guardar una copia, exportá la planilla en CSV cada semana.</Text>
      </View>

      <BotonDegradado titulo="Cerrar sesión" icono="log-out-outline" onPress={confirmarSalida} />
    </ScrollView>
  );
}

function Titulo({ icono, texto }: { icono: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View style={estilos.titulo}>
      <Ionicons name={icono} size={20} color={colores.secundario} />
      <Text style={estilos.tituloTexto}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenido: { padding: 16, gap: 14, paddingBottom: 40 },
  tarjeta: { backgroundColor: colores.superficie, borderRadius: radios.tarjeta, padding: 16, gap: 12 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tituloTexto: { fontSize: 18, fontWeight: '800', color: colores.texto },
  ayuda: { color: colores.textoSuave, fontSize: 13 },
});
