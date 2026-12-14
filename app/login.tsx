import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CLAVE_MIN, useSesion } from '../src/auth';
import { BotonDegradado } from '../src/components/BotonDegradado';
import { Campo } from '../src/components/Campo';
import { Logo } from '../src/components/Logo';
import { ESLOGAN, NOMBRE, colores, radios, sombra } from '../src/theme';

const HERO = require('../assets/images/login-hero.png');

export default function Login() {
  const insets = useSafeAreaInsets();
  const { cargando, usuario, usuarioRegistrado, crearCuenta, entrar } = useSesion();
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

  return (
    <KeyboardAvoidingView style={estilos.raiz} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.scroll} bounces={false}>
        <View style={estilos.cabecera}>
          <Image source={HERO} style={estilos.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={[estilos.marca, { top: insets.top + 20 }]}>
            <Logo tamano={84} />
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

          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel="Recordarme"
            accessibilityState={{ checked: recordar }}
            onPress={() => setRecordar((v) => !v)}
            style={estilos.recordar}
          >
            <View style={[estilos.casilla, recordar && estilos.casillaActiva]}>
              {recordar ? <Ionicons name="checkmark" size={16} color={colores.blanco} /> : null}
            </View>
            <Text style={estilos.recordarTexto}>Recordarme en este teléfono</Text>
          </Pressable>

          {errores.general ? (
            <View style={estilos.alerta} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={18} color={colores.peligro} />
              <Text style={estilos.alertaTexto}>{errores.general}</Text>
            </View>
          ) : null}

          <BotonDegradado
            titulo={esRegistro ? 'Crear y entrar' : 'Entrar'}
            icono="log-in-outline"
            onPress={enviar}
            cargando={enviando}
          />

          <View style={estilos.aviso}>
            <Ionicons name="cloud-offline-outline" size={16} color={colores.textoSuave} />
            <Text style={estilos.avisoTexto}>Sin internet, sin cuentas en la nube. Tus datos quedan en este teléfono.</Text>
          </View>
        </View>

        <Text style={estilos.pie}>{NOMBRE} · Versión 0.1.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: colores.fondo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
  scroll: { flexGrow: 1, paddingBottom: 24 },
  cabecera: { width: '100%', aspectRatio: 1.2 },
  hero: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  marca: { position: 'absolute', left: 24, gap: 6, alignItems: 'flex-start' },
  nombre: { fontSize: 34, fontWeight: '800', color: colores.oscuro, letterSpacing: -0.5 },
  nombreAcento: { color: colores.secundario },
  eslogan: { color: colores.oscuro, fontSize: 14, fontWeight: '600' },
  tarjeta: {
    marginHorizontal: 20,
    marginTop: -36,
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    padding: 20,
    gap: 14,
  },
  encabezado: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 4 },
  barraTitulo: { width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: colores.primario },
  titulo: { fontSize: 22, fontWeight: '800', color: colores.texto },
  subtitulo: { fontSize: 14, color: colores.textoSuave },
  recordar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  casilla: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  casillaActiva: { backgroundColor: colores.primario },
  recordarTexto: { color: colores.texto, fontSize: 14 },
  alerta: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 12,
  },
  alertaTexto: { color: colores.peligro, flex: 1, fontSize: 14 },
  aviso: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  avisoTexto: { flex: 1, color: colores.textoSuave, fontSize: 12, textAlign: 'center' },
  pie: { textAlign: 'center', color: colores.textoSuave, fontSize: 12, marginTop: 20 },
});
