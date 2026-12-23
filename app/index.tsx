import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useSesion } from '../src/auth';
import { Text } from '../src/components/Texto';
import { AccesoRapido, Aparece, Avatar, Aviso, BotonRedondo, Cargando, Contador, EncabezadoApp, Esqueleto, GraficoBarras, Grilla, Hoja, IconoMarca, Insignia, OpcionHoja, ListaHojas, Pantalla, Pulsa, Separador, TituloSeccion, useDialogos } from '../src/components/ui';
import { leerAjuste } from '../src/db/ajustes';
import { calcularPlanilla, planillaCerrada } from '../src/db/consultas';
import { contarNoLeidos, generarAvisos, listarFavoritos, tiposVisibles, type Favorito } from '../src/db/extras';
import { fechaCorta, rangoSemana, saludo, sumarDias } from '../src/lib/fechas';
import { formatearMonto, hoyISO } from '../src/lib/format';
import { formatearDias } from '../src/lib/pago';
import { colores } from '../src/theme';
import { ESTADOS } from '../src/ui/estados';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { espacios } from '../src/ui/tokens';
import { useTema } from '../src/ui/tema';

type Pendiente = { id: number; nombre: string; obra: string | null; miembros: number; marcados: number };
type Ultima = { id: number; nombre: string; fecha: string; hora: string | null; estado: string; foto_uri: string | null; sin_ubicacion: number };
type Resumen = {
  empresa: string;
  trabajadores: number;
  presentes: number;
  marcadosHoy: number;
  adelantos: number;
  dias: number;
  aPagar: number;
  cerrada: boolean;
  porDia: number[];
  pendientes: Pendiente[];
  ultimas: Ultima[];
  avisos: number;
  favoritos: Favorito[];
};

const INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function Inicio() {
  const db = useSQLiteContext();
  const { usuario, salir, puede, nombreRol, preferencias } = useSesion();
  const { confirmar } = useDialogos();
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [error, setError] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  const yo = usuario?.id;
  const cargar = useCallback(async () => {
    setError(false);
    try {
      const { desde, hasta } = rangoSemana();
      const hoy = hoyISO();
      const numero = async (sql: string, ...params: string[]) => (await db.getFirstAsync<{ n: number }>(sql, ...params))?.n ?? 0;
      const [empresa, trabajadores, presentes, marcadosHoy, adelantos, dias, cerrada, filasDia, pendientes, ultimas] = await Promise.all([
        leerAjuste(db, 'empresa_nombre'),
        numero('SELECT COUNT(*) AS n FROM trabajadores WHERE activo = 1'),
        numero("SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ? AND estado IN ('presente','medio_dia')", hoy),
        numero('SELECT COUNT(*) AS n FROM asistencias WHERE fecha = ?', hoy),
        numero('SELECT COALESCE(SUM(monto), 0) AS n FROM adelantos WHERE fecha BETWEEN ? AND ?', desde, hasta),
        numero("SELECT COALESCE(SUM(CASE estado WHEN 'presente' THEN 1 WHEN 'medio_dia' THEN 0.5 ELSE 0 END), 0) AS n FROM asistencias WHERE fecha BETWEEN ? AND ?", desde, hasta),
        planillaCerrada(db, desde),
        db.getAllAsync<{ fecha: string; n: number }>(
          "SELECT fecha, COUNT(*) AS n FROM asistencias WHERE fecha BETWEEN ? AND ? AND estado IN ('presente','medio_dia') GROUP BY fecha",
          desde,
          hasta,
        ),
        db.getAllAsync<Pendiente>(
          `SELECT c.id, c.nombre, o.nombre AS obra,
             (SELECT COUNT(*) FROM trabajadores t WHERE t.cuadrilla_id = c.id AND t.activo = 1) AS miembros,
             (SELECT COUNT(*) FROM asistencias a JOIN trabajadores t ON t.id = a.trabajador_id WHERE t.cuadrilla_id = c.id AND t.activo = 1 AND a.fecha = ?) AS marcados
           FROM cuadrillas c LEFT JOIN obras o ON o.id = c.obra_id ORDER BY c.nombre COLLATE NOCASE`,
          hoy,
        ),
        db.getAllAsync<Ultima>(
          `SELECT a.id, t.nombre, a.fecha, a.hora, a.estado, a.foto_uri, a.sin_ubicacion FROM asistencias a
           JOIN trabajadores t ON t.id = a.trabajador_id ORDER BY a.fecha DESC, a.hora DESC, a.id DESC LIMIT 4`,
        ),
      ]);
      const tipos = tiposVisibles(preferencias.avisosApagados, puede('ver_planilla'));
      await generarAvisos(db, { contratista: puede('ver_planilla') });
      const [avisos, favoritos] = await Promise.all([contarNoLeidos(db, tipos, yo), listarFavoritos(db)]);
      const aPagar = cerrada ? cerrada.planilla.total : (await calcularPlanilla(db, desde, hasta)).reduce((s, f) => s + f.neto, 0);
      const porDia = INICIALES.map((_, i) => filasDia.find((f) => f.fecha === sumarDias(desde, i))?.n ?? 0);
      setDatos({
        empresa: empresa ?? 'Mi empresa',
        trabajadores,
        presentes,
        marcadosHoy,
        adelantos,
        dias,
        aPagar: Math.round(aPagar * 100) / 100,
        cerrada: !!cerrada,
        porDia,
        pendientes: pendientes.filter((p) => p.miembros > 0),
        ultimas,
        avisos,
        favoritos: favoritos.filter((f) => f.activo).slice(0, 8),
      });
    } catch (e) {
      console.error(e);
      setError(true);
    }
  }, [db, preferencias.avisosApagados, puede, yo]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  if (!usuario) return null;
  const semana = rangoSemana();
  const contratista = puede('ver_planilla');

  async function confirmarSalida() {
    if (await confirmar({ titulo: 'Cerrar sesión', mensaje: '¿Quieres salir de JornalCheck? Tus datos quedan guardados en el teléfono.', icono: 'log-out-outline', textoAceptar: 'Salir' })) void salir();
  }

  const encabezado = (
    <EncabezadoApp
      titulo={usuario.nombre.split(' ')[0]}
      subtitulo={`${saludo()} · ${nombreRol}`}
      solape={36}
      altoMinimo={150}
      izquierda={
        <Pulsa accessibilityLabel="Mi perfil" onPress={() => router.push('/perfil')}>
          <Avatar nombre={usuario.nombre} avatar={usuario.avatar} tamano={60} />
        </Pulsa>
      }
      acciones={
        <>
          <BotonRedondo icono="notifications-outline" etiqueta="Avisos" contador={datos?.avisos} onPress={() => router.push('/notificaciones')} />
          <BotonRedondo icono="log-out-outline" etiqueta="Cerrar sesión" onPress={confirmarSalida} />
        </>
      }
    />
  );

  return (
    <Pantalla
      encabezado={encabezado}
      solape={36}
      barra="inicio"
      refreshControl={
        <RefreshControl
          refreshing={refrescando}
          onRefresh={async () => {
            setRefrescando(true);
            await cargar();
            setRefrescando(false);
          }}
          tintColor={colores.secundario}
        />
      }
    >
      {error ? (
        <Aviso titulo="No se pudo cargar" mensaje="Revisa el espacio del teléfono e intenta de nuevo." icono="alert-circle-outline" accion="Reintentar" iconoAccion="refresh" onAccion={() => void cargar()} />
      ) : !datos ? (
        <>
          <Cargando>
            <View style={{ flexDirection: 'row', gap: espacios.m, alignItems: 'center' }}>
              <Esqueleto ancho={56} alto={56} radio={16} />
              <View style={{ flex: 1, gap: 6 }}>
                <Esqueleto ancho="70%" alto={16} />
                <Esqueleto ancho="40%" />
              </View>
            </View>
            <Esqueleto ancho="55%" alto={40} radio={12} />
            <Esqueleto alto={44} radio={22} />
          </Cargando>
          <View className="flex-row gap-[12px]">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} ancho="31%" alto={96} radio={20} />
            ))}
          </View>
          <Cargando filas={3} />
        </>
      ) : (
        <>
          {/* Resumen principal, como el saldo de CrucePass */}
          <Aparece>
            <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
              <View className="flex-row items-center gap-[12px]">
                <Image source={imagenes.logo} style={estilos.logo} accessibilityIgnoresInvertColors />
                <View style={{ flex: 1 }}>
                  <Text className="text-[19px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
                    {datos.empresa}
                  </Text>
                  <Text className="text-[14px] text-gris dark:text-noche-gris">{contratista ? (datos.cerrada ? 'Planilla cerrada esta semana' : 'A pagar esta semana') : 'Asistencia de hoy'}</Text>
                </View>
              </View>
              {contratista ? (
                <Contador valor={datos.aPagar} formato={formatearMonto} decimales={2} className="text-[42px] font-extra text-tinta dark:text-noche-tinta -tracking-[1px]" adjustsFontSizeToFit numberOfLines={1} />
              ) : (
                <Text className="text-[42px] font-extra text-tinta dark:text-noche-tinta -tracking-[1px]" adjustsFontSizeToFit numberOfLines={1}>
                  <Contador valor={datos.marcadosHoy} className="text-[42px] font-extra text-tinta dark:text-noche-tinta -tracking-[1px]" /> de {datos.trabajadores}
                </Text>
              )}
              <View className="flex-row gap-[8px]">
                <DatoChip icono="people" etiqueta="Presentes hoy" valor={`${datos.presentes} de ${datos.trabajadores}`} />
                <DatoChip icono="calendar" etiqueta="Semana" valor={`${fechaCorta(semana.desde).slice(0, 5)} al ${fechaCorta(semana.hasta).slice(0, 5)}`} />
              </View>
            </Hoja>
          </Aparece>

          {/* Accesos rápidos */}
          <Aparece indice={1} className="flex-row gap-[12px]">
            {contratista ? (
              <>
                <AccesoRapido icono="business" titulo="Obras" detalle="y cuadrillas" onPress={() => router.push('/obras')} />
                <AccesoRapido icono="people" titulo="Cuadrillas" detalle="por grupo" onPress={() => router.push('/cuadrillas')} />
                <AccesoRapido icono="create" titulo="Adelantos" detalle="con firma" onPress={() => router.push('/adelantos')} />
              </>
            ) : (
              <>
                <AccesoRapido icono="camera" titulo="Marcar" detalle="con foto" onPress={() => router.push('/asistencia')} />
                <AccesoRapido icono="create" titulo="Adelanto" detalle="con firma" onPress={() => router.push('/adelanto')} />
                <AccesoRapido icono="people" titulo="Personal" detalle={`${datos.trabajadores} activos`} onPress={() => router.push('/trabajadores')} />
              </>
            )}
          </Aparece>

          <Aparece indice={2} className="flex-row justify-between bg-white dark:bg-noche-superficie rounded-tarjeta py-[12px] px-[8px]" style={estilos.atajos}>
            <Atajo icono="stats-chart" texto="Estadísticas" onPress={() => router.push('/estadisticas')} />
            <Atajo icono="time" texto="Historial" onPress={() => router.push('/historial')} />
            <Atajo icono="star" texto="Favoritos" onPress={() => router.push('/favoritos')} />
            <Atajo icono="help-buoy" texto="Ayuda" onPress={() => router.push('/ayuda')} />
          </Aparece>

          {datos.favoritos.length > 0 ? (
            <Aparece indice={2} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Favoritos" subtitulo="Toca para ver la ficha" accion="Ver todos" onAccion={() => router.push('/favoritos')} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espacios.m, paddingVertical: 4, paddingHorizontal: 2 }}>
                {datos.favoritos.map((f) => (
                  <Pulsa key={f.id} accessibilityLabel={`${f.nombre}, ver ficha`} onPress={() => router.push(`/ficha/${f.id}`)} className="w-[84px] items-center gap-[6px] bg-white dark:bg-noche-superficie rounded-[20px] py-[12px]" style={estilos.favorito}>
                    <View className="w-[52px] h-[52px] rounded-[26px] bg-crema dark:bg-noche-crema items-center justify-center overflow-hidden">
                      <Image source={imagenOficio(f.oficio)} style={{ width: 44, height: 44 }} accessibilityIgnoresInvertColors />
                    </View>
                    <Text className="text-[13px] font-extra text-tinta dark:text-noche-tinta max-w-[76px]" numberOfLines={1}>
                      {f.nombre.split(' ')[0]}
                    </Text>
                  </Pulsa>
                ))}
              </ScrollView>
            </Aparece>
          ) : null}

          {/* Cuadrillas pendientes de hoy */}
          {datos.pendientes.length > 0 ? (
            <Aparece indice={2} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Asistencia de hoy" subtitulo="Toca una cuadrilla para marcarla" accion="Marcar" onAccion={() => router.push('/asistencia')} />
              <Hoja relleno={espacios.m}>
                {datos.pendientes.map((p, i) => {
                  const completa = p.marcados >= p.miembros;
                  return (
                    <View key={p.id}>
                      {i > 0 ? <Separador /> : null}
                      <OpcionHoja
                        icono={completa ? 'checkmark-done' : 'people'}
                        texto={p.nombre}
                        detalle={`${p.obra ?? 'Sin obra'} · ${p.marcados} de ${p.miembros} marcados`}
                        derecha={<Insignia texto={completa ? 'Lista' : 'Pendiente'} tono={completa ? 'exito' : 'marca'} />}
                        onPress={() => router.push({ pathname: '/asistencia', params: { cuadrilla: String(p.id) } })}
                      />
                    </View>
                  );
                })}
              </Hoja>
            </Aparece>
          ) : null}

          <Grilla>
          {/* Tu actividad */}
          <Aparece indice={3} style={{ gap: espacios.m }}>
            <View className="flex-row items-center gap-[12px]">
              <IconoMarca icono="pulse" tamano={46} />
              <View style={{ flex: 1 }}>
                <Text className="text-[20px] font-extra text-tinta dark:text-noche-tinta">Tu actividad</Text>
                <Text className="text-[13.5px] text-gris dark:text-noche-gris">Cómo va tu cuadrilla esta semana</Text>
              </View>
            </View>
            <Hoja relleno={espacios.l} curva>
              <View className="flex-row gap-[12px]">
                <Estadistica icono="calendar" valor={formatearDias(datos.dias)} etiqueta="jornales" />
                <Estadistica icono="today" valor={String(datos.presentes)} etiqueta="presentes hoy" oscuro />
              </View>
              <View className="h-[1px] bg-linea dark:bg-noche-linea my-[12px]" />
              <View className="flex-row gap-[12px]">
                <Estadistica icono="people" valor={String(datos.trabajadores)} etiqueta="trabajadores" oscuro />
                <Estadistica icono="cash" valor={formatearMonto(datos.adelantos)} etiqueta="adelantado" />
              </View>
            </Hoja>
          </Aparece>

          {/* Gráfico de la semana */}
          <Aparece indice={4}>
            <Hoja relleno={espacios.l} style={{ gap: espacios.m }}>
              <TituloSeccion titulo="Presentes por día" subtitulo="Lunes a domingo" accion={contratista ? 'Planilla' : undefined} onAccion={() => router.push('/planilla')} />
              <GraficoBarras alto={80} datos={datos.porDia.map((n, i) => ({ etiqueta: INICIALES[i], valor: n, resaltada: i === (new Date().getDay() + 6) % 7 }))} />
            </Hoja>
          </Aparece>

          </Grilla>

          {/* Últimas marcas */}
          <Aparece indice={5} style={{ gap: espacios.m }}>
            <TituloSeccion titulo="Últimas marcas" accion="Personal" onAccion={() => router.push('/trabajadores')} />
            {datos.ultimas.length === 0 ? (
              <Aviso
                titulo="Todavía no hay marcas"
                mensaje={datos.trabajadores === 0 ? 'Empieza registrando a tu cuadrilla.' : 'Marca la asistencia de hoy con foto y ubicación.'}
                imagen={imagenes.vacios.asistencia}
                accion={datos.trabajadores === 0 && contratista ? 'Agregar trabajador' : 'Marcar asistencia'}
                onAccion={() => router.push(datos.trabajadores === 0 && contratista ? '/trabajador' : '/asistencia')}
              />
            ) : (
              <ListaHojas>
                {datos.ultimas.map((u, i) => (
                  <View key={u.id}>
                    <OpcionHoja
                      icono={u.foto_uri ? 'camera' : 'person'}
                      imagen={u.foto_uri ? { uri: u.foto_uri } : undefined}
                      texto={u.nombre}
                      detalle={`${fechaCorta(u.fecha)}${u.hora ? ` · ${u.hora}` : ''}${u.sin_ubicacion ? ' · sin ubicación' : ''}`}
                      derecha={<Insignia texto={ESTADOS[u.estado]?.texto ?? u.estado} tono={ESTADOS[u.estado]?.tono ?? 'neutro'} />}
                    />
                  </View>
                ))}
              </ListaHojas>
            )}
          </Aparece>
        </>
      )}
    </Pantalla>
  );
}

function DatoChip({ icono, etiqueta, valor }: { icono: keyof typeof Ionicons.glyphMap; etiqueta: string; valor: string }) {
  const { c } = useTema();
  return (
    <View className="flex-1 flex-row items-center gap-[8px] bg-fondo-claro dark:bg-noche-fondo rounded-pildora py-[10px] px-[14px]" accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Ionicons name={icono} size={20} color={c.marca} />
      <View style={{ flexShrink: 1 }}>
        <Text className="text-[12px] text-gris dark:text-noche-gris" numberOfLines={1}>
          {etiqueta}
        </Text>
        <Text className="text-[14.5px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1}>
          {valor}
        </Text>
      </View>
    </View>
  );
}

function Estadistica({ icono, valor, etiqueta, oscuro }: { icono: keyof typeof Ionicons.glyphMap; valor: string; etiqueta: string; oscuro?: boolean }) {
  return (
    <View className="flex-1 flex-row items-center gap-[12px]" accessible accessibilityLabel={`${valor} ${etiqueta}`}>
      <IconoMarca icono={icono} tamano={44} variante={oscuro ? 'oscuro' : 'marca'} />
      <View style={{ flexShrink: 1 }}>
        <Text className="text-[20px] font-extra text-tinta dark:text-noche-tinta" numberOfLines={1} adjustsFontSizeToFit>
          {valor}
        </Text>
        <Text className="text-[13px] text-gris dark:text-noche-gris" numberOfLines={1}>
          {etiqueta}
        </Text>
      </View>
    </View>
  );
}

function Atajo({ icono, texto, onPress }: { icono: keyof typeof Ionicons.glyphMap; texto: string; onPress: () => void }) {
  return (
    <Pulsa accessibilityLabel={texto} onPress={onPress} className="flex-1 items-center gap-[6px]">
      <IconoMarca icono={icono} tamano={42} variante="suave" />
      <Text className="text-[12.5px] font-negrita text-tinta dark:text-noche-tinta" numberOfLines={1}>
        {texto}
      </Text>
    </Pulsa>
  );
}

const estilos = StyleSheet.create({
  atajos: { shadowColor: '#0F172A', shadowOpacity: 0.07, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  favorito: { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  logo: { width: 56, height: 56, borderRadius: 16 },
});
