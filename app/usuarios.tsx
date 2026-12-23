import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import { Aparece, Aviso, BotonDegradado, BotonRedondo, Campo, Cargando, EncabezadoApp, Hoja, HojaApp, Insignia, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { cambiarActivoUsuario, cambiarClaveUsuario, crearUsuario, listarUsuarios, MENSAJE_USUARIO_EXISTE, type Usuario } from '../src/db/cuentas';
import { NOMBRE_ROL, validarClave, validarUsuario } from '../src/lib/roles';
import { validarNombre } from '../src/lib/validacion';
import { imagenes } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';

type Formulario = { nombre: string; usuario: string; clave: string };

/** El contratista crea las cuentas de sus capataces (misma empresa), las desactiva y les cambia la clave. */
export default function Usuarios() {
  const { cuentas, usuario: yo } = useSesion();
  const { confirmar, avisar } = useDialogos();
  const [lista, setLista] = useState<Usuario[] | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const [errores, setErrores] = useState<Partial<Formulario>>({});
  const [elegido, setElegido] = useState<Usuario | null>(null);
  const [claveNueva, setClaveNueva] = useState('');
  const [errorClave, setErrorClave] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    if (yo) setLista(await listarUsuarios(cuentas, yo.empresa));
  }, [cuentas, yo]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function crear() {
    if (!form || !yo) return;
    const e: Partial<Formulario> = {};
    const eN = validarNombre(form.nombre, { minimo: 3 });
    const eU = validarUsuario(form.usuario.trim().toLowerCase());
    const eC = validarClave(form.clave);
    if (eN) e.nombre = eN;
    if (eU) e.usuario = eU;
    if (eC) e.clave = eC;
    setErrores(e);
    if (Object.keys(e).length) return;
    setGuardando(true);
    try {
      await crearUsuario(cuentas, { nombre: form.nombre.trim(), usuario: form.usuario.trim().toLowerCase(), clave: form.clave, rol: 'capataz', empresa: yo.empresa });
      setForm(null);
      await cargar();
      void avisar({ titulo: 'Capataz creado', mensaje: `Ya puede entrar con el usuario «${form.usuario.trim().toLowerCase()}» en este teléfono.`, tipo: 'exito' });
    } catch (err) {
      if (err instanceof Error && err.message === MENSAJE_USUARIO_EXISTE) setErrores({ usuario: MENSAJE_USUARIO_EXISTE });
      else void avisar({ titulo: 'No se pudo crear', mensaje: 'Intentá de nuevo.', tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }

  async function alternar(u: Usuario) {
    const desactivar = !!u.activo;
    const ok = await confirmar({
      titulo: desactivar ? `¿Desactivar a ${u.nombre}?` : `¿Activar a ${u.nombre}?`,
      mensaje: desactivar ? 'No podrá entrar a la app. Sus marcas y adelantos se conservan.' : 'Podrá volver a entrar con su contraseña.',
      icono: desactivar ? 'person-remove-outline' : 'person-add-outline',
      textoAceptar: desactivar ? 'Desactivar' : 'Activar',
      peligro: desactivar,
    });
    if (!ok) return;
    await cambiarActivoUsuario(cuentas, u.id, !desactivar);
    setElegido(null);
    await cargar();
  }

  async function nuevaClave() {
    if (!elegido) return;
    const e = validarClave(claveNueva);
    setErrorClave(e);
    if (e) return;
    await cambiarClaveUsuario(cuentas, elegido.id, claveNueva);
    setElegido(null);
    setClaveNueva('');
    void avisar({ titulo: 'Contraseña cambiada', mensaje: 'Pasale la contraseña nueva en persona.', tipo: 'exito' });
  }

  const abrirNuevo = () => {
    setErrores({});
    setForm({ nombre: '', usuario: '', clave: '' });
  };
  const encabezado = (
    <EncabezadoApp
      titulo="Capataces"
      subtitulo="Cuentas que marcan la asistencia"
      onAtras={() => (router.canGoBack() ? router.back() : router.replace('/ajustes'))}
      acciones={<BotonRedondo icono="person-add" etiqueta="Nuevo capataz" onPress={abrirNuevo} />}
    />
  );
  const otros = (lista ?? []).filter((u) => u.id !== yo?.id);

  return (
    <Pantalla encabezado={encabezado}>
      {!lista ? (
        <Cargando />
      ) : (
        <>
          <Aparece>
            <Hoja relleno={espacios.m}>
              {lista.map((u, i) => (
                <View key={u.id}>
                  {i > 0 ? <Separador /> : null}
                  <OpcionHoja
                    icono={u.rol === 'capataz' ? 'construct' : 'briefcase'}
                    texto={u.id === yo?.id ? `${u.nombre} (vos)` : u.nombre}
                    detalle={`@${u.usuario} · ${NOMBRE_ROL[u.rol]}`}
                    derecha={u.activo ? <Insignia texto="Activo" tono="exito" /> : <Insignia texto="Inactivo" tono="neutro" />}
                    onPress={
                      u.id === yo?.id
                        ? undefined
                        : () => {
                            setErrorClave(null);
                            setClaveNueva('');
                            setElegido(u);
                          }
                    }
                  />
                </View>
              ))}
            </Hoja>
          </Aparece>
          {otros.length === 0 ? (
            <Aviso titulo="Todavía no hay capataces" mensaje="Creá una cuenta para cada capataz: marcan asistencia y registran adelantos, pero no ven la planilla ni los ajustes." imagen={imagenes.vacios.usuarios} accion="Crear capataz" iconoAccion="person-add" onAccion={abrirNuevo} />
          ) : (
            <Aparece indice={1} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Qué puede hacer un capataz" subtitulo="Marcar asistencia, registrar adelantos firmados y ver el personal" />
              <BotonDegradado texto="Crear otro capataz" icono="person-add" variante="contorno" onPress={abrirNuevo} />
            </Aparece>
          )}
        </>
      )}

      <HojaApp visible={!!form} titulo="Nuevo capataz" subtitulo="Entra en este mismo teléfono" onCerrar={() => setForm(null)}>
        {form ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Campo etiqueta="Nombre completo" icono="person" placeholder="Ej.: Marcos Choque" value={form.nombre} onChangeText={(t) => setForm({ ...form, nombre: t })} error={errores.nombre} autoCapitalize="words" />
            <Campo etiqueta="Usuario" icono="at" placeholder="Ej.: marcos" value={form.usuario} onChangeText={(t) => setForm({ ...form, usuario: t })} error={errores.usuario} autoCapitalize="none" autoCorrect={false} />
            <Campo etiqueta="Contraseña" icono="lock-closed" placeholder="Mínimo 6 caracteres" value={form.clave} onChangeText={(t) => setForm({ ...form, clave: t })} error={errores.clave} secreto />
            <BotonDegradado texto="Crear capataz" icono="checkmark" onPress={crear} cargando={guardando} />
          </View>
        ) : null}
      </HojaApp>

      <HojaApp visible={!!elegido} titulo={elegido?.nombre ?? ''} subtitulo={elegido ? `@${elegido.usuario}` : undefined} onCerrar={() => setElegido(null)}>
        {elegido ? (
          <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
            <Campo etiqueta="Contraseña nueva" icono="key" placeholder="Mínimo 6 caracteres" value={claveNueva} onChangeText={setClaveNueva} error={errorClave} secreto />
            <BotonDegradado texto="Cambiar contraseña" icono="key" onPress={nuevaClave} />
            <BotonDegradado texto={elegido.activo ? 'Desactivar cuenta' : 'Activar cuenta'} icono={elegido.activo ? 'person-remove-outline' : 'person-add-outline'} variante={elegido.activo ? 'peligro' : 'contorno'} onPress={() => void alternar(elegido)} />
          </View>
        ) : null}
      </HojaApp>
    </Pantalla>
  );
}
