import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { Aparece, BotonDegradado, Campo, EncabezadoApp, Hoja, HojaApp, Insignia, OpcionHoja, Pantalla, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { guardarAjuste, leerAjuste } from '../src/db/ajustes';
import { factorExtra } from '../src/db/consultas';
import { CLAVE_MIN } from '../src/lib/roles';
import { validarFactor, validarNombre } from '../src/lib/validacion';
import { colores } from '../src/theme';
import { espacios, fuentes, neutros } from '../src/ui/tokens';

export default function Ajustes() {
  const db = useSQLiteContext();
  const { usuario, nombreRol, salir, cambiarClave, puede } = useSesion();
  const { avisar, confirmar } = useDialogos();

  const [empresa, setEmpresa] = useState('');
  const [errorEmpresa, setErrorEmpresa] = useState<string | null>(null);
  const [factor, setFactor] = useState('1,5');
  const [errorFactor, setErrorFactor] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [hojaClave, setHojaClave] = useState(false);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erroresClave, setErroresClave] = useState<{ actual?: string; nueva?: string; repetir?: string }>({});
  const [guardandoClave, setGuardandoClave] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setFactor(String(await factorExtra(db)).replace('.', ','));
        setEmpresa((await leerAjuste(db, 'empresa_nombre')) ?? '');
      })();
    }, [db]),
  );

  async function guardarEmpresa() {
    const eE = validarNombre(empresa, { minimo: 3, maximo: 60 });
    const eF = validarFactor(factor);
    setErrorEmpresa(eE);
    setErrorFactor(eF);
    if (eE || eF) return;
    setGuardando(true);
    try {
      await guardarAjuste(db, 'empresa_nombre', empresa.trim());
      await guardarAjuste(db, 'factor_extra', String(Number(factor.trim().replace(',', '.'))));
      void avisar({ titulo: 'Guardado correctamente', mensaje: 'El factor nuevo se usa en las semanas abiertas; las cerradas conservan el suyo.', tipo: 'exito' });
    } finally {
      setGuardando(false);
    }
  }

  async function guardarClave() {
    const e: typeof erroresClave = {};
    if (!actual) e.actual = 'Completá este campo';
    if (nueva.length < CLAVE_MIN) e.nueva = `Usá al menos ${CLAVE_MIN} caracteres`;
    if (repetir !== nueva) e.repetir = 'Las contraseñas no coinciden';
    setErroresClave(e);
    if (Object.keys(e).length) return;
    setGuardandoClave(true);
    const r = await cambiarClave(actual, nueva);
    setGuardandoClave(false);
    if (!r.ok) {
      setErroresClave({ [r.campo === 'nueva' ? 'nueva' : 'actual']: r.error });
      return;
    }
    setHojaClave(false);
    setActual('');
    setNueva('');
    setRepetir('');
    void avisar({ titulo: 'Contraseña cambiada', mensaje: 'La próxima vez entrá con la contraseña nueva.', tipo: 'exito' });
  }

  async function cerrarSesion() {
    const ok = await confirmar({ titulo: '¿Cerrar sesión?', mensaje: 'Tus datos quedan guardados en este teléfono.', icono: 'log-out-outline', textoAceptar: 'Cerrar sesión' });
    if (ok) await salir();
  }

  const encabezado = <EncabezadoApp titulo="Ajustes" subtitulo="Tu cuenta, la empresa y los datos" onAtras={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;

  return (
    <Pantalla encabezado={encabezado}>
      <Aparece>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
          <View style={estilos.perfil}>
            <View style={estilos.avatar}>
              <Text style={estilos.avatarTexto}>{usuario?.nombre.charAt(0) ?? '?'}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={estilos.nombre}>{usuario?.nombre}</Text>
              <Text style={estilos.gris}>@{usuario?.usuario}</Text>
              <Insignia texto={nombreRol} tono="marca" icono={usuario?.rol === 'capataz' ? 'construct' : 'briefcase'} />
            </View>
          </View>
          <Separador />
          <OpcionHoja icono="key" texto="Cambiar contraseña" detalle={`Mínimo ${CLAVE_MIN} caracteres`} onPress={() => setHojaClave(true)} />
          <OpcionHoja icono="log-out" texto="Cerrar sesión" peligro onPress={cerrarSesion} />
        </Hoja>
      </Aparece>

      {puede('configurar') ? (
        <Aparece indice={1}>
          <Hoja relleno={espacios.xl} style={{ gap: espacios.l }}>
            <TituloSeccion titulo="Empresa y pago" subtitulo="Aparece en el PDF de la planilla" />
            <Campo etiqueta="Nombre de la empresa" icono="briefcase" placeholder="Ej.: Constructora Suárez" value={empresa} onChangeText={setEmpresa} error={errorEmpresa} />
            <Campo
              etiqueta="Factor de horas extra"
              icono="time"
              placeholder="1,5"
              value={factor}
              onChangeText={setFactor}
              error={errorFactor}
              keyboardType="decimal-pad"
              sufijo="×"
              ayuda="Cada hora extra paga el valor de la hora por este factor (1,5 = 50 % más)."
            />
            <BotonDegradado texto="Guardar" icono="checkmark" onPress={guardarEmpresa} cargando={guardando} />
          </Hoja>
        </Aparece>
      ) : null}

      {puede('usuarios') || puede('gestionar_obras') ? (
        <Aparece indice={2}>
          <Hoja relleno={espacios.m}>
            <OpcionHoja icono="business" texto="Obras" detalle="Lugares donde se marca" onPress={() => router.push('/obras')} />
            <Separador />
            <OpcionHoja icono="people-circle" texto="Cuadrillas" detalle="Grupos para marcar juntos" onPress={() => router.push('/cuadrillas')} />
            <Separador />
            <OpcionHoja icono="person-add" texto="Capataces" detalle="Cuentas que marcan asistencia" onPress={() => router.push('/usuarios')} />
            <Separador />
            <OpcionHoja icono="cloud-download" texto="Respaldo de datos" detalle="Guardar o restaurar un archivo" onPress={() => router.push('/respaldo')} />
          </Hoja>
        </Aparece>
      ) : null}

      <Aparece indice={3}>
        <Hoja relleno={espacios.l} style={{ gap: 6 }}>
          <TituloSeccion titulo="Acerca de" />
          <Text style={estilos.gris}>JornalCheck {Constants.expoConfig?.version ?? ''} · Funciona sin internet. Los datos se guardan solo en este teléfono.</Text>
        </Hoja>
      </Aparece>

      <HojaApp visible={hojaClave} titulo="Cambiar contraseña" subtitulo={`Mínimo ${CLAVE_MIN} caracteres`} onCerrar={() => setHojaClave(false)}>
        <View style={{ gap: espacios.l, paddingTop: espacios.m }}>
          <Campo etiqueta="Contraseña actual" icono="lock-closed" placeholder="Tu contraseña" value={actual} onChangeText={setActual} error={erroresClave.actual} secreto />
          <Campo etiqueta="Contraseña nueva" icono="key" placeholder="Nueva contraseña" value={nueva} onChangeText={setNueva} error={erroresClave.nueva} secreto />
          <Campo etiqueta="Repetí la contraseña nueva" icono="key" placeholder="Repetir" value={repetir} onChangeText={setRepetir} error={erroresClave.repetir} secreto />
          <BotonDegradado texto="Cambiar contraseña" icono="checkmark" onPress={guardarClave} cargando={guardandoClave} />
        </View>
      </HojaApp>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  perfil: { flexDirection: 'row', alignItems: 'center', gap: espacios.l },
  avatar: { width: 64, height: 64, borderRadius: 22, backgroundColor: colores.primario, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { color: colores.blanco, fontSize: 26, fontFamily: fuentes.extra },
  nombre: { fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta },
  gris: { color: neutros.gris, fontSize: 13.5, lineHeight: 19 },
});
