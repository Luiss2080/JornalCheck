import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, CuentasDemo, Hoja, ImagenAncha, Redes, TituloSeccion, useDialogos, type CuentaDemo } from '../src/components/ui';
import { CUENTAS_DEMO } from '../src/lib/demo';
import { ESLOGAN, colores } from '../src/theme';
import { imagenes, proporciones } from '../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../src/ui/tokens';

const CUENTAS: CuentaDemo[] = CUENTAS_DEMO.map((c) => ({ etiqueta: c.etiqueta, detalle: c.detalle, icono: c.icono, usuario: c.usuario, clave: c.clave }));

export default function Login() {
  const { top } = useSafeAreaInsets();
  const { entrar } = useSesion();
  const { avisar } = useDialogos();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [recordar, setRecordar] = useState(true);
  const [elegida, setElegida] = useState<string | null>(null);
  const [errores, setErrores] = useState<{ usuario?: string; clave?: string; general?: string }>({});
  const [enviando, setEnviando] = useState(false);

  function elegirCuenta(c: CuentaDemo) {
    setUsuario(c.usuario);
    setClave(c.clave);
    setElegida(c.usuario);
    setErrores({});
  }

  async function enviar() {
    const nuevos: typeof errores = {};
    if (!usuario.trim()) nuevos.usuario = 'Completa este campo';
    if (!clave) nuevos.clave = 'Completa este campo';
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    setEnviando(true);
    const r = await entrar(usuario, clave, recordar);
    setEnviando(false);
    if (!r.ok) setErrores(r.campo === 'usuario' || r.campo === 'clave' ? { [r.campo]: r.error } : { general: r.error });
  }

  function olvide() {
    void avisar({
      titulo: '¿Olvidaste tu contraseña?',
      icono: 'key-outline',
      mensaje:
        'JornalCheck guarda las cuentas solo en este teléfono, sin servidor.\n\n• Si eres capataz: pídele al contratista que te ponga una contraseña nueva desde Ajustes → Usuarios.\n• Si eres el contratista: crea una cuenta nueva y, si tienes un respaldo, restáuralo desde Ajustes → Respaldo.',
      textoAceptar: 'Entendido',
    });
  }

  return (
    <KeyboardAvoidingView style={estilos.raiz} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.scroll} bounces={false} showsVerticalScrollIndicator={false}>
        <View style={estilos.cabecera}>
          <ImagenAncha source={imagenes.cabeceraLogin} proporcion={proporciones.cabeceraLogin} />
          <View style={[estilos.marca, { top: top + espacios.xl }]}>
            <Image source={imagenes.logo} style={estilos.logo} accessibilityLabel="Logo de JornalCheck" />
            <Text style={estilos.nombre} accessibilityRole="header">
              Jornal<Text style={estilos.nombreAcento}>Check</Text>
            </Text>
            <Text style={estilos.eslogan}>{ESLOGAN}</Text>
          </View>
        </View>

        <Aparece style={estilos.contenedorHoja}>
          <Hoja relleno={espacios.xl} style={estilos.hoja}>
            <TituloSeccion titulo="Iniciar sesión" subtitulo="Entra para ver tu cuadrilla y tu planilla" />
            <Campo
              etiqueta="Usuario"
              icono="person"
              placeholder="Tu usuario"
              value={usuario}
              onChangeText={(t) => {
                setUsuario(t);
                setElegida(null);
              }}
              error={errores.usuario}
              autoCapitalize="none"
              textContentType="username"
              returnKeyType="next"
            />
            <Campo
              etiqueta="Contraseña"
              icono="lock-closed"
              placeholder="Tu contraseña"
              secreto
              value={clave}
              onChangeText={(t) => {
                setClave(t);
                setElegida(null);
              }}
              error={errores.clave}
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={enviar}
            />

            <View style={estilos.opciones}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Recordarme"
                accessibilityState={{ checked: recordar }}
                onPress={() => setRecordar((v) => !v)}
                style={estilos.recordar}
              >
                <View style={[estilos.casilla, recordar && estilos.casillaActiva]}>{recordar ? <Ionicons name="checkmark" size={14} color={colores.blanco} /> : null}</View>
                <Text style={estilos.recordarTexto}>Recordarme</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={olvide} hitSlop={8} style={estilos.enlace}>
                <Text style={estilos.enlaceTexto}>¿Olvidaste tu contraseña?</Text>
              </Pressable>
            </View>

            <CuentasDemo cuentas={CUENTAS} onElegir={elegirCuenta} elegida={elegida} />

            {errores.general ? (
              <View style={estilos.alerta} accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle" size={18} color={colores.peligro} />
                <Text style={estilos.alertaTexto}>{errores.general}</Text>
              </View>
            ) : null}

            <BotonDegradado texto="Iniciar sesión" icono="log-in-outline" onPress={enviar} cargando={enviando} />

            <View style={estilos.registro}>
              <Text style={estilos.registroTexto}>¿Primera vez como contratista?</Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/registro')} hitSlop={8}>
                <Text style={estilos.enlaceTexto}>Crear cuenta</Text>
              </Pressable>
            </View>
          </Hoja>
        </Aparece>

        <Redes />

        <View style={estilos.pie}>
          <Ionicons name="cloud-offline-outline" size={14} color={neutros.gris} />
          <Text style={estilos.pieTexto}>Funciona sin internet · Tus datos quedan en este teléfono</Text>
        </View>
        <ImagenAncha source={imagenes.pieLogin} proporcion={proporciones.pieLogin} style={estilos.pieImagen} accessibilityIgnoresInvertColors />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const halo = { textShadowColor: 'rgba(255,255,255,0.9)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } } as const;

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: neutros.fondoClaro },
  scroll: { flexGrow: 1 },
  cabecera: { overflow: 'hidden', maxHeight: 330 },
  marca: { position: 'absolute', left: espacios.xl, gap: 2 },
  logo: { width: 68, height: 68, borderRadius: 18, borderWidth: 3, borderColor: colores.blanco },
  nombre: { fontSize: 32, fontFamily: fuentes.extra, color: colores.oscuro, letterSpacing: -0.5, marginTop: 8, ...halo },
  nombreAcento: { color: colores.secundario },
  eslogan: { color: colores.oscuro, fontSize: 13.5, fontFamily: fuentes.negrita, maxWidth: 210, ...halo },
  // La hoja se monta sobre la cabecera (margen en una vista envolvente, con zIndex para web).
  contenedorHoja: { marginTop: -34, zIndex: 1, width: '100%', maxWidth: 592, alignSelf: 'center', paddingHorizontal: espacios.l },
  hoja: { gap: espacios.l },
  opciones: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: espacios.s },
  recordar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 },
  casilla: { width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: colores.primario, alignItems: 'center', justifyContent: 'center' },
  casillaActiva: { backgroundColor: colores.secundario, borderColor: colores.secundario },
  recordarTexto: { color: neutros.tinta, fontSize: 14, fontFamily: fuentes.media },
  enlace: { minHeight: 40, justifyContent: 'center' },
  enlaceTexto: { color: colores.secundario, fontSize: 14, fontFamily: fuentes.extra },
  alerta: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FEF2F2', borderRadius: radios.campo, padding: 12 },
  alertaTexto: { color: colores.peligro, flex: 1, fontSize: 13.5, fontFamily: fuentes.negrita },
  registro: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  registroTexto: { color: neutros.gris, fontSize: 14 },
  pie: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginTop: espacios.l, paddingHorizontal: espacios.l },
  pieTexto: { color: neutros.gris, fontSize: 12 },
  pieImagen: { marginTop: espacios.m, opacity: 0.95 },
});
