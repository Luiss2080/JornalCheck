import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  bienvenidaVista,
  cambiarClaveUsuario,
  editarPerfil as editarPerfilDb,
  guardarPreferencias,
  guardarTemaEquipo,
  leerTemaEquipo,
  leerPreferencias,
  marcarBienvenida,
  PREFERENCIAS_BASE,
  type Preferencias,
  crearUsuario,
  guardarSesion,
  leerSesion,
  MENSAJE_USUARIO_EXISTE,
  obtenerUsuario,
  entrarConLimite,
  verificarCredenciales,
  type Usuario,
} from './db/cuentas';
import { programarRecordatorios } from './lib/notificaciones';
import { planRecordatorios } from './lib/recordatorios';
import { aplicarTema, type ModoTema } from './ui/tema';
import { NOMBRE_ROL, puede, validarClave, validarUsuario, type Accion } from './lib/roles';

export type Resultado = { ok: true } | { ok: false; error: string; campo?: 'usuario' | 'clave' | 'nombre' | 'actual' | 'nueva' };

type Sesion = {
  /** Cargando la sesión recordada al abrir la app. */
  cargando: boolean;
  usuario: Usuario | null;
  /** Base de cuentas (usuarios); las pantallas usan useSQLiteContext para los datos de la empresa. */
  cuentas: SQLiteDatabase;
  entrar: (usuario: string, clave: string, recordar: boolean) => Promise<Resultado>;
  /** Registra un contratista nuevo con su propia empresa (base de datos vacía) y entra. */
  registrar: (datos: { nombre: string; usuario: string; clave: string }) => Promise<Resultado>;
  salir: () => Promise<void>;
  cambiarClave: (actual: string, nueva: string) => Promise<Resultado>;
  /** Permiso del rol actual. */
  puede: (accion: Accion) => boolean;
  /** «Contratista» o «Capataz». */
  nombreRol: string;
  /** Preferencias del usuario (avisos apagados, tamaño de texto). */
  preferencias: Preferencias;
  cambiarPreferencias: (p: Preferencias) => Promise<void>;
  editarPerfil: (datos: { nombre: string; avatar: string | null }) => Promise<Resultado>;
  /** La bienvenida de 3 pasos ya se vio en esta instalación. */
  bienvenida: boolean;
  terminarBienvenida: () => Promise<void>;
};

const Contexto = createContext<Sesion | null>(null);

export function useSesion(): Sesion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return valor;
}

/**
 * Acceso local: las cuentas viven solo en este teléfono (SQLite, contraseña con hash y sal).
 * Cada contratista tiene su empresa (su propia base de datos); sus capataces trabajan en la misma.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [cargando, setCargando] = useState(true);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [preferencias, setPreferencias] = useState<Preferencias>(PREFERENCIAS_BASE);
  const [bienvenida, setBienvenida] = useState(true);
  // Tema del teléfono (el último elegido) y de quién son las preferencias cargadas.
  const [temaEquipo, setTemaEquipo] = useState<ModoTema>(PREFERENCIAS_BASE.tema);
  const [preferenciasDe, setPreferenciasDe] = useState<number | null>(null);

  useEffect(() => {
    if (!usuario) return;
    leerPreferencias(db, usuario.id)
      .then((p) => {
        setPreferencias(p);
        setPreferenciasDe(usuario.id);
      })
      .catch(console.error);
  }, [db, usuario]);

  // Mientras se leen las preferencias del usuario se mantiene el tema del teléfono (sin parpadeo).
  const tema = usuario && preferenciasDe === usuario.id ? preferencias.tema : temaEquipo;
  useEffect(() => {
    aplicarTema(tema);
  }, [tema]);

  // Recordatorios del teléfono: se reprograman al cambiar de cuenta o de preferencias; sin sesión, ninguno.
  const listos = !!usuario && preferenciasDe === usuario.id;
  const plan = JSON.stringify(
    listos ? planRecordatorios({ encendidos: preferencias.recordatorios, contratista: puede(usuario.rol, 'ver_planilla'), avisosApagados: preferencias.avisosApagados }) : [],
  );
  useEffect(() => {
    if (cargando) return;
    programarRecordatorios(JSON.parse(plan)).catch(console.error);
  }, [plan, cargando]);

  useEffect(() => {
    (async () => {
      try {
        setBienvenida(await bienvenidaVista(db));
        setTemaEquipo(await leerTemaEquipo(db));
        const id = await leerSesion(db);
        const guardado = id != null ? await obtenerUsuario(db, id) : null;
        if (guardado?.activo) setUsuario(guardado);
      } catch (e) {
        console.error(e);
      } finally {
        setCargando(false);
      }
    })();
  }, [db]);

  const entrar = useCallback<Sesion['entrar']>(
    async (nombre, clave, recordar) => {
      if (!nombre.trim()) return { ok: false, error: 'Completa este campo', campo: 'usuario' };
      if (!clave) return { ok: false, error: 'Completa este campo', campo: 'clave' };
      try {
        const r = await entrarConLimite(db, nombre, clave);
        if (!r.ok) return r;
        await guardarSesion(db, recordar ? r.usuario.id : null);
        setUsuario(r.usuario);
        return { ok: true };
      } catch (e) {
        console.error(e);
        return { ok: false, error: 'No se pudo ingresar. Intenta de nuevo' };
      }
    },
    [db],
  );

  const registrar = useCallback<Sesion['registrar']>(
    async ({ nombre, usuario: nombreUsuario, clave }) => {
      if (!nombre.trim()) return { ok: false, error: 'Completa este campo', campo: 'nombre' };
      const errorUsuario = validarUsuario(nombreUsuario);
      if (errorUsuario) return { ok: false, error: errorUsuario, campo: 'usuario' };
      const errorClave = validarClave(clave);
      if (errorClave) return { ok: false, error: errorClave, campo: 'clave' };
      try {
        const empresa = `e${Date.now().toString(36)}`;
        const id = await crearUsuario(db, { usuario: nombreUsuario, nombre, rol: 'contratista', empresa, clave });
        await guardarSesion(db, id);
        setUsuario(await obtenerUsuario(db, id));
        return { ok: true };
      } catch (e) {
        if (e instanceof Error && e.message === MENSAJE_USUARIO_EXISTE) return { ok: false, error: e.message, campo: 'usuario' };
        console.error(e);
        return { ok: false, error: 'No se pudo guardar. Intenta de nuevo' };
      }
    },
    [db],
  );

  const salir = useCallback(async () => {
    await guardarSesion(db, null);
    setUsuario(null);
  }, [db]);

  const cambiarClave = useCallback<Sesion['cambiarClave']>(
    async (actual, nueva) => {
      if (!usuario) return { ok: false, error: 'No hay sesión' };
      if (!actual) return { ok: false, error: 'Escribe tu contraseña actual', campo: 'actual' };
      const errorClave = validarClave(nueva);
      if (errorClave) return { ok: false, error: errorClave, campo: 'nueva' };
      try {
        const r = await verificarCredenciales(db, usuario.usuario, actual);
        if (!r.ok) return { ok: false, error: 'La contraseña actual no es correcta', campo: 'actual' };
        await cambiarClaveUsuario(db, usuario.id, nueva);
        return { ok: true };
      } catch (e) {
        console.error(e);
        return { ok: false, error: 'No se pudo guardar. Intenta de nuevo' };
      }
    },
    [db, usuario],
  );

  const cambiarPreferencias = useCallback(
    async (p: Preferencias) => {
      setPreferencias(p);
      if (p.tema !== temaEquipo) {
        setTemaEquipo(p.tema);
        await guardarTemaEquipo(db, p.tema);
      }
      if (usuario) await guardarPreferencias(db, usuario.id, p);
    },
    [db, usuario, temaEquipo],
  );

  const editarPerfil = useCallback<Sesion['editarPerfil']>(
    async (datos) => {
      if (!usuario) return { ok: false, error: 'No hay sesión' };
      try {
        await editarPerfilDb(db, usuario.id, datos);
        setUsuario(await obtenerUsuario(db, usuario.id));
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar', campo: 'nombre' };
      }
    },
    [db, usuario],
  );

  const terminarBienvenida = useCallback(async () => {
    await marcarBienvenida(db);
    setBienvenida(true);
  }, [db]);

  const valor = useMemo<Sesion>(
    () => ({
      cargando,
      usuario,
      cuentas: db,
      entrar,
      registrar,
      salir,
      cambiarClave,
      puede: (accion) => puede(usuario?.rol, accion),
      nombreRol: usuario ? NOMBRE_ROL[usuario.rol] : '',
      preferencias: usuario ? preferencias : PREFERENCIAS_BASE,
      cambiarPreferencias,
      editarPerfil,
      bienvenida,
      terminarBienvenida,
    }),
    [cargando, usuario, db, entrar, registrar, salir, cambiarClave, preferencias, cambiarPreferencias, editarPerfil, bienvenida, terminarBienvenida],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
