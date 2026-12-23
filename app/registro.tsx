import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, EncabezadoApp, Hoja, Pantalla, TituloSeccion } from '../src/components/ui';
import { imagenes } from '../src/ui/imagenes';
import { espacios, neutros } from '../src/ui/tokens';

/** Registro de un contratista nuevo: crea su empresa con la base vacía y entra. */
export default function Registro() {
  const { registrar } = useSesion();
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    if (clave && repetir !== clave) return setErrores({ repetir: 'Las contraseñas no coinciden' });
    setEnviando(true);
    const r = await registrar({ nombre, usuario, clave });
    setEnviando(false);
    if (!r.ok) setErrores({ [r.campo ?? 'general']: r.error });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pantalla
        encabezado={<EncabezadoApp titulo="Crear cuenta" subtitulo="Contratista · tu propia planilla" imagen={imagenes.cabeceraInicio} onAtras={() => router.back()} />}
      >
        <Aparece>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
            <TituloSeccion titulo="Tus datos" subtitulo="Después podés crear cuentas para tus capataces" />
            <Campo etiqueta="Nombre completo" icono="person" placeholder="Ej.: Rodrigo Suárez" value={nombre} onChangeText={setNombre} error={errores.nombre} autoCapitalize="words" />
            <Campo
              etiqueta="Usuario"
              icono="at"
              placeholder="Ej.: rodrigo"
              value={usuario}
              onChangeText={setUsuario}
              error={errores.usuario}
              autoCapitalize="none"
              ayuda="Sin espacios ni tildes. Lo usás para entrar."
            />
            <Campo etiqueta="Contraseña" icono="lock-closed" placeholder="Mínimo 6 caracteres" secreto value={clave} onChangeText={setClave} error={errores.clave} />
            <Campo etiqueta="Repetir contraseña" icono="shield-checkmark" placeholder="Escribila de nuevo" secreto value={repetir} onChangeText={setRepetir} error={errores.repetir} onSubmitEditing={enviar} />
            {errores.general ? <Text style={estilos.error}>{errores.general}</Text> : null}
            <BotonDegradado texto="Crear cuenta y entrar" icono="person-add-outline" onPress={enviar} cargando={enviando} />
            <View style={estilos.nota}>
              <Text style={estilos.notaTexto}>La cuenta y los datos quedan solo en este teléfono. Hacé respaldos desde Ajustes.</Text>
            </View>
          </Hoja>
        </Aparece>
      </Pantalla>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  error: { color: '#DC2626', fontFamily: 'Nunito_700Bold' },
  nota: { alignItems: 'center' },
  notaTexto: { color: neutros.gris, fontSize: 12.5, textAlign: 'center' },
});
