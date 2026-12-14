import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CLAVE_MIN, useSesion } from '../src/auth';
import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Hero } from '../src/components/Hero';
import { Logo } from '../src/components/Logo';
import { Redes } from '../src/components/Redes';
import { ESLOGAN, colores, radios, sombra } from '../src/theme';
import { Text } from '../src/components/Texto';

const HERO = require('../assets/images/login-hero.png');
const ALTO_HERO = 262;
/** Halo claro para que el texto oscuro se lea sobre la ilustración. */
const halo = { textShadowColor: 'rgba(255,255,255,0.85)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } } as const;

export default function Login() {
  const insets = useSafeAreaInsets();
  const { cargando, usuario, usuarioRegistrado, crearCuenta, entrar, restablecerTodo } = useSesion();
  const [nombre, setNombre] = useState('');
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [recordar, setRecordar] = useState(true);
  const [errores, setErrores] = useState<{ nombre?: string; clave?: string; repetir?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }
  if (usuario) return <Redirect href="/" />;

  const esRegistro = !usuarioRegistrado;

  async function enviar() {
    const nuevos: typeof errores = {};
    if (!nombre.trim()) nuevos.nombre = 'Completá este campo';
    if (!clave) nuevos.clave = 'Completá este campo';
    else if (esRegistro && clave.length < CLAVE_MIN) nuevos.clave = `Usá al menos ${CLAVE_MIN} caracteres`;
    if (esRegistro && clave && repetir !== clave) nuevos.repetir = 'Las contraseñas no coinciden';
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;

    setEnviando(true);
    const resultado = esRegistro ? await crearCuenta(nombre, clave, recordar) : await entrar(nombre, clave, recordar);
    setEnviando(false);
    if (!resultado.ok) setErrores({ general: resultado.error });
  }

  function recuperarAcceso() {
    Alert.alert(
      'Recuperar acceso',
      'Tus datos viven solo en este teléfono y no hay un servidor que pueda restablecer tu contraseña. La única forma es borrar la cuenta y TODOS los datos (obras, trabajadores, asistencia, adelantos y planillas) y empezar de nuevo.\n\nSi todavía recordás la contraseña, cancelá.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar todo',
          style: 'destructive',
          onPress: async () => {
            const r = await restablecerTodo();
            if (!r.ok) Alert.alert(r.error);
          },
        },
      ],
    );
  }

  function conRedSocial(nombreRed: string) {
    Alert.alert(
      `Continuar con ${nombreRed}`,
      'JornalCheck funciona sin internet y guarda tus datos solo en este teléfono, así que por ahora el acceso es con usuario y contraseña.',
    );
  }

  return (
    <KeyboardAvoidingView style={estilos.raiz} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.scroll} bounces={false} showsVerticalScrollIndicator={false}>
        <View style={{ height: ALTO_HERO + insets.top, overflow: 'hidden' }}>
          <Hero fuente={HERO} proporcion={1080 / 900} />
          <View style={[estilos.marca, { top: insets.top + 14 }]}>
            <Logo tamano={76} />
            <Text style={estilos.nombre}>
              Jornal<Text style={estilos.nombreAcento}>Check</Text>
            </Text>
            <Text style={estilos.eslogan}>{ESLOGAN}</Text>
          </View>
        </View>

        <View style={[estilos.tarjeta, sombra]}>
          <View style={estilos.encabezado}>
            <View style={estilos.barraTitulo} />
            <View style={{ flex: 1 }}>
              <Text style={estilos.titulo}>{esRegistro ? 'Creá tu acceso' : 'Iniciar sesión'}</Text>
              <Text style={estilos.subtitulo}>
                {esRegistro ? 'Protegé tu planilla con una contraseña' : 'Accedé a tu cuenta para continuar'}
              </Text>
            </View>
          </View>

          <Campo
            etiqueta="Usuario"
            icono="person"
            value={nombre}
            onChangeText={setNombre}
            error={errores.nombre}
            textContentType="username"
            returnKeyType="next"
          />
          <Campo
            etiqueta="Contraseña"
            icono="lock-closed"
            secreto
            value={clave}
            onChangeText={setClave}
            error={errores.clave}
            textContentType={esRegistro ? 'newPassword' : 'password'}
            returnKeyType={esRegistro ? 'next' : 'done'}
            onSubmitEditing={esRegistro ? undefined : enviar}
          />
          {esRegistro ? (
            <Campo
              etiqueta="Repetir contraseña"
              icono="shield-checkmark"
              secreto
              value={repetir}
              onChangeText={setRepetir}
              error={errores.repetir}
              returnKeyType="done"
              onSubmitEditing={enviar}
            />
          ) : null}

          <View style={estilos.opciones}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="Recordarme"
              accessibilityState={{ checked: recordar }}
              onPress={() => setRecordar((v) => !v)}
              style={estilos.recordar}
            >
              <View style={[estilos.casilla, recordar && estilos.casillaActiva]}>
                {recordar ? <Ionicons name="checkmark" size={14} color={colores.blanco} /> : null}
              </View>
              <Text style={estilos.recordarTexto}>Recordarme</Text>
            </Pressable>
            {esRegistro ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel="Recuperar acceso" onPress={recuperarAcceso} hitSlop={8} style={estilos.recuperar}>
                <Text style={estilos.recuperarTexto}>RECUPERAR ACCESO</Text>
              </Pressable>
            )}
          </View>

          {errores.general ? (
            <View style={estilos.alerta} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={18} color={colores.peligro} />
              <Text style={estilos.alertaTexto}>{errores.general}</Text>
            </View>
          ) : null}

          <BotonDegradado titulo={esRegistro ? 'Crear y entrar' : 'Entrar'} icono="log-in-outline" onPress={enviar} cargando={enviando} />

          {esRegistro ? null : (
            <>
              <View style={estilos.divisor}>
                <View style={estilos.linea} />
                <Text style={estilos.divisorTexto}>O CONTINÚA CON</Text>
                <View style={estilos.linea} />
              </View>
              <View style={estilos.sociales}>
                <BotonSocial icono="logo-google" color="#ea4335" titulo="Google" onPress={() => conRedSocial('Google')} />
                <BotonSocial icono="logo-facebook" color="#1877f2" titulo="Facebook" onPress={() => conRedSocial('Facebook')} />
              </View>
            </>
          )}

          <Redes />
        </View>

        <View style={estilos.pie}>
          <Ionicons name="cloud-offline-outline" size={14} color={colores.textoSuave} />
          <Text style={estilos.pieTexto}>Funciona sin internet · Tus datos quedan en este teléfono</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function BotonSocial({ icono, color, titulo, onPress }: { icono: 'logo-google' | 'logo-facebook'; color: string; titulo: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Continuar con ${titulo}`} onPress={onPress} style={({ pressed }) => [estilos.social, pressed && { backgroundColor: colores.superficieSuave }]}>
      <Ionicons name={icono} size={20} color={color} />
      <Text style={estilos.socialTexto}>{titulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
  scroll: { flexGrow: 1, paddingBottom: 20 },
  marca: { position: 'absolute', left: 22, gap: 2, alignItems: 'flex-start' },
  nombre: { fontSize: 32, fontFamily: 'Nunito_800ExtraBold', color: colores.oscuro, letterSpacing: -0.5, marginTop: 6, ...halo },
  nombreAcento: { color: colores.secundario },
  eslogan: { color: colores.oscuro, fontSize: 13, fontFamily: 'Nunito_700Bold', ...halo },
  tarjeta: {
    marginHorizontal: 16,
    marginTop: -26,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: 18,
    gap: 12,
  },
  encabezado: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  barraTitulo: { width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: colores.primario },
  titulo: { fontSize: 22, fontFamily: 'Nunito_800ExtraBold', color: colores.texto },
  subtitulo: { fontSize: 13, color: colores.textoSuave },
  opciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
  recordar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  casilla: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: colores.primario, alignItems: 'center', justifyContent: 'center' },
  casillaActiva: { backgroundColor: colores.primario },
  recordarTexto: { color: colores.texto, fontSize: 13 },
  recuperar: { minHeight: 40, justifyContent: 'center' },
  recuperarTexto: { color: colores.secundario, fontSize: 12, fontFamily: 'Nunito_800ExtraBold' },
  alerta: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#fef2f2', borderRadius: 12, padding: 10 },
  alertaTexto: { color: colores.peligro, flex: 1, fontSize: 13 },
  divisor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linea: { flex: 1, height: 1, backgroundColor: colores.borde },
  divisorTexto: { fontSize: 11, fontFamily: 'Nunito_700Bold', color: colores.textoSuave, letterSpacing: 0.8 },
  sociales: { flexDirection: 'row', gap: 10 },
  social: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    borderRadius: radios.campo,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialTexto: { fontSize: 15, fontFamily: 'Nunito_700Bold', color: colores.texto },
  pie: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  pieTexto: { color: colores.textoSuave, fontSize: 12 },
});
