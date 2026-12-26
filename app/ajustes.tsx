import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { HojaClave } from '../src/components/HojaClave';
import { Aparece, Avatar, BotonDegradado, Campo, EncabezadoApp, Hoja, Insignia, OpcionHoja, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos, Grilla } from '../src/components/ui';
import { guardarAjuste, leerAjuste } from '../src/db/ajustes';
import { factorExtra } from '../src/db/consultas';
import { CLAVE_MIN } from '../src/lib/roles';
import { validarFactor, validarNombre } from '../src/lib/validacion';
import { espacios } from '../src/ui/tokens';
import { useTema } from '../src/ui/tema';

export default function Ajustes() {
  const { c } = useTema();
  const db = useSQLiteContext();
  const { usuario, nombreRol, salir, puede } = useSesion();
  const { avisar, confirmar } = useDialogos();

  const [empresa, setEmpresa] = useState('');
  const [errorEmpresa, setErrorEmpresa] = useState<string | null>(null);
  const [factor, setFactor] = useState('1,5');
  const [errorFactor, setErrorFactor] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [hojaClave, setHojaClave] = useState(false);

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

  async function cerrarSesion() {
    const ok = await confirmar({ titulo: '¿Cerrar sesión?', mensaje: 'Tus datos quedan guardados en este teléfono.', icono: 'log-out-outline', textoAceptar: 'Cerrar sesión' });
    if (ok) await salir();
  }

  const encabezado = <EncabezadoApp titulo="Ajustes" subtitulo="Tu cuenta, la empresa y los datos" />;

  return (
    <Pantalla encabezado={encabezado} barra="ajustes">
      {/* En tablet las hojas se reparten en dos columnas. */}
      <Grilla alinear="inicio">
      <Aparece>
        <Hoja relleno={espacios.xl} style={{ gap: espacios.m }}>
          <Pulsa className="flex-row items-center gap-[16px]" accessibilityLabel="Editar perfil" onPress={() => router.push('/perfil')}>
            <Avatar nombre={usuario?.nombre ?? '?'} avatar={usuario?.avatar} tamano={64} borde={false} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text className="text-[18px] font-extra text-tinta dark:text-noche-tinta">{usuario?.nombre}</Text>
              <Text className="text-gris dark:text-noche-gris text-[13.5px] leading-[19px]">@{usuario?.usuario}</Text>
              <Insignia texto={nombreRol} tono="marca" icono={usuario?.rol === 'capataz' ? 'construct' : 'briefcase'} />
            </View>
            <Ionicons name="chevron-forward" size={20} color={c.gris} />
          </Pulsa>
          <Separador />
          <OpcionHoja icono="person-circle" texto="Mi perfil" detalle="Foto, nombre y seguridad" onPress={() => router.push('/perfil')} />
          <OpcionHoja icono="options" texto="Preferencias" detalle="Avisos, tema y tamaño del texto" onPress={() => router.push('/preferencias')} />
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
        <Hoja relleno={espacios.m}>
          <OpcionHoja icono="notifications" texto="Avisos" detalle="Semana por cerrar, adelantos y pendientes" onPress={() => router.push('/notificaciones')} />
          <Separador />
          <OpcionHoja icono="stats-chart" texto="Estadísticas" detalle="Asistencia, costos y horas extra" onPress={() => router.push('/estadisticas')} />
          <Separador />
          <OpcionHoja icono="time" texto="Historial" detalle="Todos los movimientos con filtros" onPress={() => router.push('/historial')} />
          <Separador />
          <OpcionHoja icono="star" texto="Favoritos" detalle="Trabajadores a un toque" onPress={() => router.push('/favoritos')} />
          <Separador />
          <OpcionHoja icono="help-buoy" texto="Centro de ayuda" detalle="Preguntas frecuentes y reportes" onPress={() => router.push('/ayuda')} />
          <Separador />
          <OpcionHoja icono="chatbubbles" texto="Reclamos y sugerencias" detalle="Reporta un problema o manda una idea" onPress={() => router.push('/reclamos')} />
          <Separador />
          <OpcionHoja icono="document-text" texto="Términos y privacidad" onPress={() => router.push('/legal')} />
        </Hoja>
      </Aparece>

      <Aparece indice={4}>
        <Hoja relleno={espacios.l} style={{ gap: 6 }}>
          <TituloSeccion titulo="Acerca de" />
          <Text className="text-gris dark:text-noche-gris text-[13.5px] leading-[19px]">JornalCheck {Constants.expoConfig?.version ?? ''} · Funciona sin internet. Los datos se guardan solo en este teléfono.</Text>
        </Hoja>
      </Aparece>

      </Grilla>

      <HojaClave visible={hojaClave} onCerrar={() => setHojaClave(false)} />
    </Pantalla>
  );
}
