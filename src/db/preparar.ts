import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { crearUsuario, buscarUsuario, contarUsuarios } from './cuentas';
import { sembrarDemo } from './demo';
import { claveBase, DB_NAME, enSerie, migrarBaseDeDatos, migrarCuentas } from './index';
import { CUENTAS_DEMO } from '../lib/demo';
import { MODO_DEMO } from '../modoDemo';

/**
 * Prepara la base de cuentas al abrir la app: migra, importa el acceso de versiones anteriores
 * (un solo usuario guardado en la base de datos) y, en modo demostración, crea las cuentas de demostración.
 */
export function prepararCuentas(db: SQLiteDatabase): Promise<void> {
  return enSerie(`preparar:${claveBase(db)}`, async () => {
    await migrarCuentas(db);
    if ((await contarUsuarios(db)) === 0) await importarAccesoAnterior(db);
    if (MODO_DEMO) {
      for (const c of CUENTAS_DEMO) {
        if (!(await buscarUsuario(db, c.usuario))) await crearUsuario(db, c);
      }
    }
  });
}

/** Versiones anteriores guardaban un único usuario en `ajustes` de jornalcheck.db: pasa a ser contratista. */
async function importarAccesoAnterior(db: SQLiteDatabase): Promise<void> {
  let anterior: SQLiteDatabase | null = null;
  try {
    anterior = await openDatabaseAsync(DB_NAME);
    const leer = async (clave: string) => (await anterior!.getFirstAsync<{ valor: string }>('SELECT valor FROM ajustes WHERE clave = ?', clave))?.valor ?? null;
    const [usuario, sal, hash] = [await leer('usuario'), await leer('sal'), await leer('clave_hash')];
    if (usuario && sal && hash) {
      await crearUsuario(db, { usuario: usuario.replace(/\s+/g, '.').toLowerCase(), nombre: usuario, rol: 'contratista', empresa: 'principal', clave: '' }, { sal, clave_hash: hash });
    }
  } catch {
    // Instalación nueva: no hay base anterior o no tiene la tabla de ajustes.
  } finally {
    await anterior?.closeAsync().catch(() => undefined);
  }
}

/** Prepara la base de datos de una empresa: migra y, si es la de demostración, la siembra. */
export function prepararEmpresa(db: SQLiteDatabase, empresa: string): Promise<void> {
  // En serie: dos aperturas a la vez no migran ni siembran dos veces.
  return enSerie(`preparar:${claveBase(db)}`, async () => {
    await migrarBaseDeDatos(db);
    if (empresa === 'demo') await sembrarDemo(db);
  });
}
