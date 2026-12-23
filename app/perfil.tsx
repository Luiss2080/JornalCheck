import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Camara } from '../src/components/Camara';
import { HojaClave } from '../src/components/HojaClave';
import { Text } from '../src/components/Texto';
import { Aparece, Avatar, BotonDegradado, Campo, EncabezadoApp, Hoja, Insignia, leerAvatar, OpcionHoja, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { COLORES_AVATAR } from '../src/db/cuentas';
import { guardarFoto } from '../src/lib/archivos';
import { colores } from '../src/theme';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

export default function Perfil() {
  const { usuario, nombreRol, editarPerfil, salir } = useSesion();
  const { toast, confirmar, opciones } = useDialogos();
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [avatar, setAvatar] = useState<string | null>(usuario?.avatar ?? null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [camara, setCamara] = useState(false);
  const [hojaClave, setHojaClave] = useState(false);
  if (!usuario) return null;

  const { color, foto } = leerAvatar(avatar);
  const cambios = nombre.trim() !== usuario.nombre || avatar !== (usuario.avatar ?? null);

  async function guardar() {
    setGuardando(true);
    const r = await editarPerfil({ nombre, avatar });
    setGuardando(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    toast({ texto: 'Perfil actualizado', icono: 'checkmark-circle' });
  }

  function opcionesFoto() {
    opciones('Foto de perfil', [
      { icono: 'camera', texto: foto ? 'Tomar otra foto' : 'Tomar una foto', onPress: () => setCamara(true) },
      ...(foto ? [{ icono: 'trash' as const, texto: 'Quitar la foto', peligro: true, onPress: () => setAvatar(`color:${color}`) }] : []),
    ]);
  }

  async function salirDeTodo() {
    if (await confirmar({ titulo: '¿Cerrar sesión?', mensaje: 'Tus datos quedan guardados en este teléfono.', icono: 'log-out-outline', textoAceptar: 'Cerrar sesión' })) await salir();
  }

  const encabezado = (
    <EncabezadoApp titulo="Mi perfil" subtitulo={`@${usuario.usuario} · ${nombreRol}`} onAtras={() => router.back()} solape={60} altoMinimo={110} />
  );

  return (
    <Pantalla encabezado={encabezado} solape={60}>
      <Aparece>
        <Hoja relleno={espacios.xl} curva style={{ alignItems: 'center', gap: espacios.m }}>
          <Pulsa accessibilityLabel="Cambiar foto de perfil" onPress={opcionesFoto} style={estilos.avatarCaja}>
            <Avatar nombre={nombre || usuario.nombre} avatar={avatar} tamano={104} borde={false} />
            <View style={estilos.camara}>
              <Ionicons name="camera" size={18} color={colores.blanco} />
            </View>
          </Pulsa>
          <Text style={estilos.nombre}>{nombre.trim() || usuario.nombre}</Text>
          <View style={{ alignItems: 'center' }}>
            <Insignia texto={nombreRol} icono={usuario.rol === 'capataz' ? 'construct' : 'briefcase'} />
          </View>
        </Hoja>
      </Aparece>

      <Aparece indice={1}>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
          <TituloSeccion titulo="Tus datos" subtitulo="Así te ven en la planilla y en los adelantos" />
          <Campo
            etiqueta="Nombre y apellido"
            icono="person"
            placeholder="Ej.: Rodrigo Suárez"
            value={nombre}
            onChangeText={(t) => {
              setNombre(t);
              if (error) setError(null);
            }}
            error={error}
            maxLength={60}
          />
          <View style={{ gap: espacios.s }}>
            <Text style={estilos.etiqueta}>Color del avatar</Text>
            <View style={estilos.colores} accessibilityRole="radiogroup">
              {COLORES_AVATAR.map((c) => {
                const elegido = !foto && c === color;
                return (
                  <Pulsa key={c} accessibilityRole="radio" accessibilityLabel={`Color ${c}`} accessibilityState={{ selected: elegido }} onPress={() => setAvatar(`color:${c}`)} style={[estilos.color, { backgroundColor: c }, elegido && estilos.colorElegido]}>
                    {elegido ? <Ionicons name="checkmark" size={18} color={colores.blanco} /> : <View />}
                  </Pulsa>
                );
              })}
            </View>
          </View>
          <BotonDegradado texto="Guardar cambios" icono="checkmark" onPress={guardar} cargando={guardando} deshabilitado={!cambios} />
        </Hoja>
      </Aparece>

      <Aparece indice={2}>
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="key" texto="Cambiar contraseña" detalle="Pide la contraseña actual" onPress={() => setHojaClave(true)} />
          <Separador />
          <OpcionHoja icono="options" texto="Preferencias" detalle="Avisos y tamaño del texto" onPress={() => router.push('/preferencias')} />
          <Separador />
          <OpcionHoja icono="shield-checkmark" texto="Términos y privacidad" onPress={() => router.push('/legal')} />
          <Separador />
          <OpcionHoja icono="log-out" texto="Cerrar sesión" peligro onPress={() => void salirDeTodo()} />
        </Hoja>
      </Aparece>

      <HojaClave visible={hojaClave} onCerrar={() => setHojaClave(false)} />
      <Camara
        visible={camara}
        onCerrar={() => setCamara(false)}
        onSinFoto={() => setCamara(false)}
        onFoto={async (uri) => {
          setCamara(false);
          setAvatar(await guardarFoto(uri));
        }}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  avatarCaja: { alignSelf: 'center' },
  camara: { position: 'absolute', right: 0, bottom: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: colores.secundario, borderWidth: 3, borderColor: colores.blanco, alignItems: 'center', justifyContent: 'center' },
  nombre: { fontSize: 22, fontFamily: fuentes.extra, color: neutros.tinta, textAlign: 'center' },
  etiqueta: { fontSize: 14, fontFamily: fuentes.negrita, color: neutros.tinta },
  colores: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.m },
  color: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  colorElegido: { borderWidth: 3, borderColor: colores.claro },
});
