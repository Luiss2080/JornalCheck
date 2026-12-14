import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { borrarAjuste, guardarAjuste, leerAjuste } from './db/ajustes';
import { generarSal, hashClave } from './lib/hash';

type Resultado = { ok: true } | { ok: false; error: string };

type Sesion = {
  /** Cargando el estado guardado al abrir la app. */
  cargando: boolean;
  /** Nombre del usuario con sesión activa, o null. */
  usuario: string | null;
  /** Nombre registrado en este teléfono (null si todavía no se creó la cuenta local). */
  usuarioRegistrado: string | null;
  crearCuenta: (usuario: string, clave: string, recordar: boolean) => Promise<Resultado>;
  entrar: (usuario: string, clave: string, recordar: boolean) => Promise<Resultado>;
  salir: () => Promise<void>;
  cambiarClave: (actual: string, nueva: string) => Promise<Resultado>;
  /** Borra la cuenta y TODOS los datos del teléfono (única forma de recuperar el acceso sin servidor). */
  restablecerTodo: () => Promise<Resultado>;
};

const Contexto = createContext<Sesion | null>(null);

export function useSesion(): Sesion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return valor;
}

export const CLAVE_MIN = 4;

/**
 * Acceso local: la cuenta vive solo en este teléfono (SQLite). No hay servidor ni nube.
 * Sirve para que nadie más abra la planilla; los datos no se cifran.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [cargando, setCargando] = useState(true);
  const [usuario, setUsuario] = useState<string | null>(null);
  const [usuarioRegistrado, setUsuarioRegistrado] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const registrado = await leerAjuste(db, 'usuario');
      setUsuarioRegistrado(registrado);
      if (registrado && (await leerAjuste(db, 'recordar')) === '1') setUsuario(registrado);
      setCargando(false);
    })();
  }, [db]);

  const crearCuenta = useCallback<Sesion['crearCuenta']>(
    async (nombre, clave, recordar) => {
      const limpio = nombre.trim();
      if (!limpio) return { ok: false, error: 'Completá este campo' };
      if (clave.length < CLAVE_MIN) return { ok: false, error: `Usá al menos ${CLAVE_MIN} caracteres` };
      try {
        const sal = generarSal();
        await guardarAjuste(db, 'usuario', limpio);
        await guardarAjuste(db, 'sal', sal);
        await guardarAjuste(db, 'clave_hash', hashClave(clave, sal));
        await guardarAjuste(db, 'recordar', recordar ? '1' : '0');
        setUsuarioRegistrado(limpio);
        setUsuario(limpio);
        return { ok: true };
      } catch (e) {
        console.error(e);
        return { ok: false, error: 'No se pudo guardar. Intentá de nuevo' };
      }
    },
    [db],
  );

  const entrar = useCallback<Sesion['entrar']>(
    async (nombre, clave, recordar) => {
      try {
        const registrado = await leerAjuste(db, 'usuario');
        const sal = await leerAjuste(db, 'sal');
        const guardado = await leerAjuste(db, 'clave_hash');
        if (!registrado || !sal || !guardado) return { ok: false, error: 'Todavía no hay una cuenta en este teléfono' };
        const coincide = nombre.trim().toLowerCase() === registrado.toLowerCase() && hashClave(clave, sal) === guardado;
        if (!coincide) return { ok: false, error: 'Usuario o contraseña incorrectos' };
        await guardarAjuste(db, 'recordar', recordar ? '1' : '0');
        setUsuario(registrado);
        return { ok: true };
      } catch (e) {
        console.error(e);
        return { ok: false, error: 'No se pudo ingresar. Intentá de nuevo' };
      }
    },
    [db],
  );

  const salir = useCallback(async () => {
    await borrarAjuste(db, 'recordar');
    setUsuario(null);
  }, [db]);

  const cambiarClave = useCallback<Sesion['cambiarClave']>(
    async (actual, nueva) => {
      if (nueva.length < CLAVE_MIN) return { ok: false, error: `Usá al menos ${CLAVE_MIN} caracteres` };
      try {
        const sal = await leerAjuste(db, 'sal');
        const guardado = await leerAjuste(db, 'clave_hash');
        if (!sal || !guardado || hashClave(actual, sal) !== guardado) return { ok: false, error: 'La contraseña actual no es correcta' };
        const salNueva = generarSal();
        await guardarAjuste(db, 'sal', salNueva);
        await guardarAjuste(db, 'clave_hash', hashClave(nueva, salNueva));
        return { ok: true };
      } catch (e) {
        console.error(e);
        return { ok: false, error: 'No se pudo guardar. Intentá de nuevo' };
      }
    },
    [db],
  );

  const restablecerTodo = useCallback<Sesion['restablecerTodo']>(async () => {
    try {
      await db.withTransactionAsync(async () => {
        for (const tabla of ['planilla_detalle', 'planillas', 'adelantos', 'asistencias', 'trabajadores', 'obras', 'ajustes']) {
          await db.runAsync(`DELETE FROM ${tabla}`);
        }
      });
      setUsuario(null);
      setUsuarioRegistrado(null);
      return { ok: true };
    } catch (e) {
      console.error(e);
      return { ok: false, error: 'No se pudo borrar. Intentá de nuevo' };
    }
  }, [db]);

  const valor = useMemo(
    () => ({ cargando, usuario, usuarioRegistrado, crearCuenta, entrar, salir, cambiarClave, restablecerTodo }),
    [cargando, usuario, usuarioRegistrado, crearCuenta, entrar, salir, cambiarClave, restablecerTodo],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
