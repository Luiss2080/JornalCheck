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
import { espacios } from '../src/ui/tokens';
import { useTema } from '../src/ui/tema';

const CUENTAS: CuentaDemo[] = CUENTAS_DEMO.map((c) => ({ etiqueta: c.etiqueta, detalle: c.detalle, icono: c.icono, usuario: c.usuario, clave: c.clave }));

export default function Login() {
  const { c } = useTema();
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
    <KeyboardAvoidingView className="flex-1 bg-fondo-claro dark:bg-noche-fondo" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="grow" bounces={false} showsVerticalScrollIndicator={false}>
        <View className="overflow-hidden max-h-[330px]">
          <ImagenAncha source={imagenes.cabeceraLogin} proporcion={proporciones.cabeceraLogin} />
          <View className="absolute left-[20px] gap-[2px]" style={{ top: top + espacios.xl }}>
            <Image source={imagenes.logo} style={estilos.logo} accessibilityLabel="Logo de JornalCheck" />
            <Text className="text-[32px] font-extra text-tinta -tracking-[0.5px] mt-[8px]" style={estilos.nombre} accessibilityRole="header">
              Jornal<Text className="text-secundario">Check</Text>
            </Text>
            {/* Sobre la foto clara del acceso el texto va oscuro también en tema oscuro. */}
            <Text className="text-tinta text-[13.5px] font-negrita max-w-[210px]" style={estilos.eslogan}>{ESLOGAN}</Text>
          </View>
        </View>

        <Aparece className="-mt-[34px] z-[1] w-full max-w-[592px] self-center px-[16px]">
          <Hoja relleno={espacios.xl} className="gap-[16px]">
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

            <View className="flex-row items-center justify-between flex-wrap gap-[8px]">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Recordarme"
                accessibilityState={{ checked: recordar }}
                onPress={() => setRecordar((v) => !v)}
                className="flex-row items-center gap-[8px] min-h-[40px]"
              >
                <View className={`w-[22px] h-[22px] rounded-[7px] border-[2px] items-center justify-center ${recordar ? 'bg-secundario border-secundario' : 'border-primario'}`}>{recordar ? <Ionicons name="checkmark" size={14} color={colores.blanco} /> : null}</View>
                <Text className="text-tinta dark:text-noche-tinta text-[14px] font-media">Recordarme</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={olvide} hitSlop={8} className="min-h-[40px] justify-center">
                <Text className="text-secundario dark:text-noche-marca text-[14px] font-extra">¿Olvidaste tu contraseña?</Text>
              </Pressable>
            </View>

            <CuentasDemo cuentas={CUENTAS} onElegir={elegirCuenta} elegida={elegida} />

            {errores.general ? (
              <View className="flex-row gap-[8px] items-center bg-peligro-claro dark:bg-noche-peligro-claro rounded-campo p-[12px]" accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle" size={18} color={colores.peligro} />
                <Text className="text-peligro dark:text-noche-peligro flex-1 text-[13.5px] font-negrita">{errores.general}</Text>
              </View>
            ) : null}

            <BotonDegradado texto="Iniciar sesión" icono="log-in-outline" onPress={enviar} cargando={enviando} />

            <View className="flex-row justify-center items-center gap-[6px] flex-wrap">
              <Text className="text-gris dark:text-noche-gris text-[14px]">¿Primera vez como contratista?</Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/registro')} hitSlop={8}>
                <Text className="text-secundario dark:text-noche-marca text-[14px] font-extra">Crear cuenta</Text>
              </Pressable>
            </View>
          </Hoja>
        </Aparece>

        <Redes />

        <View className="flex-row gap-[6px] items-center justify-center mt-[16px] px-[16px]">
          <Ionicons name="cloud-offline-outline" size={14} color={c.gris} />
          <Text className="text-gris dark:text-noche-gris text-[12px]">Funciona sin internet · Tus datos quedan en este teléfono</Text>
        </View>
        <ImagenAncha source={imagenes.pieLogin} proporcion={proporciones.pieLogin} style={estilos.pieImagen} accessibilityIgnoresInvertColors />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const halo = { textShadowColor: 'rgba(255,255,255,0.9)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } } as const;

const estilos = StyleSheet.create({
  logo: { width: 68, height: 68, borderRadius: 18, borderWidth: 3, borderColor: colores.blanco },
  nombre: { ...halo },
  eslogan: { ...halo },
  pieImagen: { marginTop: espacios.m, opacity: 0.95 },
});
