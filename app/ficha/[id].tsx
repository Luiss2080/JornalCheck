import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useSesion } from '../../src/auth';
import { VerFirma } from '../../src/components/Firma';
import { Text } from '../../src/components/Texto';
import { Aparece, Aviso, BotonRedondo, Cargando, EncabezadoApp, FilaDato, Hoja, Insignia, Pantalla, Separador, TituloSeccion, useDialogos } from '../../src/components/ui';
import { alternarFavorito, esFavorito } from '../../src/db/extras';
import { asistenciasDeTrabajador, calcularPlanilla, listarAdelantos, obtenerFicha, type Adelanto, type MarcaGuardada, type TrabajadorFicha } from '../../src/db/consultas';
import { enlaceMapa, textoUbicacion } from '../../src/lib/asistencia';
import { fechaCorta, rangoSemana } from '../../src/lib/fechas';
import { formatearMonto } from '../../src/lib/format';
import { formatearDias, type LineaPlanilla } from '../../src/lib/pago';
import { colores } from '../../src/theme';
import { ESTADOS, nombreOficio } from '../../src/ui/estados';
import { imagenes, imagenOficio } from '../../src/ui/imagenes';
import { espacios, fuentes, neutros, radios } from '../../src/ui/tokens';

type Marca = MarcaGuardada & { obra: string | null };

/** Ficha del trabajador: datos, saldo de la semana, marcas con foto y ubicación, y adelantos firmados. */
export default function Ficha() {
  const db = useSQLiteContext();
  const { puede } = useSesion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ficha, setFicha] = useState<TrabajadorFicha | null | undefined>(undefined);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [adelantos, setAdelantos] = useState<Adelanto[]>([]);
  const [semana, setSemana] = useState<LineaPlanilla | null>(null);
  const [fotoGrande, setFotoGrande] = useState<string | null>(null);
  const [favorito, setFavorito] = useState(false);
  const { toast } = useDialogos();

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const n = Number(id);
        const { desde, hasta } = rangoSemana();
        const [f, m, a, p] = await Promise.all([obtenerFicha(db, n), asistenciasDeTrabajador(db, n, 14), listarAdelantos(db, 20, n), calcularPlanilla(db, desde, hasta)]);
        setFicha(f);
        setMarcas(m);
        setAdelantos(a);
        setSemana(p.find((x) => x.trabajador_id === n) ?? null);
        setFavorito(await esFavorito(db, n));
      })();
    }, [db, id]),
  );

  async function alternar() {
    if (!ficha) return;
    const ahora = await alternarFavorito(db, ficha.id);
    setFavorito(ahora);
    toast({
      texto: ahora ? `${ficha.nombre} está en tus favoritos` : `${ficha.nombre} salió de favoritos`,
      icono: ahora ? 'star' : 'star-outline',
      accion: 'Deshacer',
      onAccion: async () => setFavorito(await alternarFavorito(db, ficha.id)),
    });
  }

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/trabajadores'));
  const encabezado = (
    <EncabezadoApp
      titulo={ficha?.nombre ?? 'Trabajador'}
      subtitulo={ficha ? `${nombreOficio(ficha.oficio)} · ${ficha.cuadrilla ?? 'Sin cuadrilla'}` : undefined}
      onAtras={volver}
      acciones={
        ficha ? (
          <>
            <BotonRedondo icono={favorito ? 'star' : 'star-outline'} etiqueta={favorito ? 'Quitar de favoritos' : 'Agregar a favoritos'} onPress={() => void alternar()} />
            {puede('gestionar_personal') ? <BotonRedondo icono="create-outline" etiqueta="Editar" onPress={() => router.push({ pathname: '/trabajador', params: { id: String(ficha.id) } })} /> : null}
          </>
        ) : undefined
      }
    />
  );

  if (ficha === undefined) {
    return (
      <Pantalla encabezado={encabezado}>
        <Cargando />
      </Pantalla>
    );
  }
  if (!ficha) {
    return (
      <Pantalla encabezado={encabezado}>
        <Aviso titulo="No encontramos a este trabajador" mensaje="Puede que se haya borrado." imagen={imagenes.vacios.busqueda} accion="Volver" onAccion={volver} />
      </Pantalla>
    );
  }

  return (
    <Pantalla encabezado={encabezado}>
      <Aparece>
        <Hoja relleno={espacios.xl} curva style={{ gap: espacios.m }}>
          <View style={estilos.cabeza}>
            <View style={estilos.avatar}>
              <Image source={imagenOficio(ficha.oficio)} style={estilos.avatarImagen} accessibilityIgnoresInvertColors />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={estilos.etiqueta}>A pagar esta semana</Text>
              <Text style={estilos.grande}>{formatearMonto(semana?.neto ?? 0)}</Text>
              {ficha.activo ? <Insignia texto="Activo" tono="exito" icono="checkmark-circle" /> : <Insignia texto="De baja" tono="neutro" />}
            </View>
          </View>
          <View style={estilos.resumen}>
            <Dato valor={formatearDias(semana?.dias ?? 0)} etiqueta="días" />
            <Dato valor={String(semana?.horasExtra ?? 0)} etiqueta="h extra" />
            <Dato valor={formatearMonto(semana?.adelantos ?? 0)} etiqueta="adelantos" />
          </View>
        </Hoja>
      </Aparece>

      <Aparece indice={1}>
        <Hoja relleno={espacios.l}>
          <TituloSeccion titulo="Datos" />
          <FilaDato etiqueta="Jornal diario" valor={formatearMonto(ficha.jornal_diario)} />
          <FilaDato etiqueta="Oficio" valor={nombreOficio(ficha.oficio)} />
          <FilaDato etiqueta="Cuadrilla" valor={ficha.cuadrilla ?? 'Sin cuadrilla'} />
          <FilaDato etiqueta="Carnet" valor={ficha.documento ?? '—'} />
          <FilaDato etiqueta="Teléfono" valor={ficha.telefono ?? '—'} separador={false} />
          {ficha.telefono ? (
            <Pressable accessibilityRole="button" onPress={() => void Linking.openURL(`tel:${ficha.telefono}`)} style={estilos.llamar}>
              <Ionicons name="call" size={18} color={colores.secundario} />
              <Text style={estilos.enlace}>Llamar</Text>
            </Pressable>
          ) : null}
        </Hoja>
      </Aparece>

      <Aparece indice={2} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Últimas marcas" subtitulo="Con foto, hora y ubicación" />
        {marcas.length === 0 ? (
          <Aviso titulo="Sin marcas todavía" mensaje="Cuando se marque su asistencia, aparecerá aquí con la foto y la ubicación." imagen={imagenes.vacios.fotos} />
        ) : (
          <Hoja relleno={espacios.m}>
            {marcas.map((m, i) => (
              <View key={m.id}>
                {i > 0 ? <Separador /> : null}
                <View style={estilos.marca}>
                  {m.foto_uri ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Ver foto" onPress={() => setFotoGrande(fotoGrande === m.foto_uri ? null : m.foto_uri)}>
                      <Image source={{ uri: m.foto_uri }} style={estilos.miniatura} />
                    </Pressable>
                  ) : (
                    <View style={[estilos.miniatura, estilos.sinFoto]}>
                      <Ionicons name="camera-outline" size={20} color={neutros.gris} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={estilos.marcaTitulo}>
                      {fechaCorta(m.fecha)}
                      {m.hora ? ` · ${m.hora}` : ''}
                    </Text>
                    <Text style={estilos.marcaTexto} numberOfLines={1}>
                      {m.obra ?? 'Sin obra'}
                      {m.horas > 8 ? ` · ${m.horas} h` : ''}
                      {m.corregida ? ' · corregida' : ''}
                    </Text>
                    {m.lat != null && m.lon != null ? (
                      <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(enlaceMapa(m.lat!, m.lon!))} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="location" size={14} color={colores.secundario} />
                        <Text style={[estilos.ubicacion, { flexShrink: 1 }]} numberOfLines={1}>
                          {textoUbicacion(m.lat, m.lon, m.precision_m)}
                        </Text>
                      </Pressable>
                    ) : (
                      <Text style={estilos.sinUbicacion}>Sin ubicación</Text>
                    )}
                  </View>
                  <Insignia texto={ESTADOS[m.estado]?.texto ?? m.estado} tono={ESTADOS[m.estado]?.tono ?? 'neutro'} />
                </View>
                {fotoGrande && fotoGrande === m.foto_uri ? <Image source={{ uri: m.foto_uri }} style={estilos.fotoGrande} resizeMode="cover" accessibilityLabel="Foto de la marca" /> : null}
              </View>
            ))}
          </Hoja>
        )}
      </Aparece>

      <Aparece indice={3} style={{ gap: espacios.m }}>
        <TituloSeccion titulo="Adelantos y descuentos" accion={puede('registrar_adelanto') && ficha.activo ? 'Nuevo' : undefined} onAccion={() => router.push({ pathname: '/adelanto', params: { trabajador: String(ficha.id) } })} />
        {adelantos.length === 0 ? (
          <Aviso titulo="Sin adelantos" mensaje="Los adelantos firmados se descuentan en la planilla del sábado." imagen={imagenes.vacios.adelantos} />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espacios.m, paddingVertical: 4 }}>
            {adelantos.map((a) => (
              <Hoja key={a.id} relleno={espacios.m} style={estilos.adelanto}>
                <View style={estilos.adelantoCabeza}>
                  <Text style={estilos.monto}>{formatearMonto(a.monto)}</Text>
                  <Insignia texto={a.tipo === 'descuento' ? 'Descuento' : 'Adelanto'} tono={a.tipo === 'descuento' ? 'peligro' : 'marca'} />
                </View>
                <Text style={estilos.marcaTexto}>
                  {fechaCorta(a.fecha)}
                  {a.nota ? ` · ${a.nota}` : ''}
                </Text>
                {a.tipo === 'adelanto' ? <VerFirma firma={a.firma} alto={70} /> : null}
              </Hoja>
            ))}
          </ScrollView>
        )}
      </Aparece>
    </Pantalla>
  );
}

function Dato({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  return (
    <View style={estilos.dato}>
      <Text style={estilos.datoValor} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={estilos.datoEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  cabeza: { flexDirection: 'row', alignItems: 'center', gap: espacios.l },
  avatar: { width: 84, height: 84, borderRadius: 24, backgroundColor: colores.crema, alignItems: 'center', justifyContent: 'center' },
  avatarImagen: { width: 74, height: 74 },
  etiqueta: { color: neutros.gris, fontSize: 13.5 },
  grande: { fontSize: 30, fontFamily: fuentes.extra, color: neutros.tinta },
  resumen: { flexDirection: 'row', gap: espacios.s },
  dato: { flex: 1, backgroundColor: neutros.fondoClaro, borderRadius: radios.boton, paddingVertical: 10, alignItems: 'center' },
  datoValor: { fontSize: 16, fontFamily: fuentes.extra, color: neutros.tinta },
  datoEtiqueta: { fontSize: 12, color: neutros.gris },
  llamar: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 40 },
  enlace: { color: colores.secundario, fontFamily: fuentes.extra },
  marca: { flexDirection: 'row', alignItems: 'center', gap: espacios.m, paddingVertical: espacios.s },
  miniatura: { width: 52, height: 52, borderRadius: 14, backgroundColor: neutros.fondoClaro },
  sinFoto: { alignItems: 'center', justifyContent: 'center' },
  marcaTitulo: { fontFamily: fuentes.extra, color: neutros.tinta },
  marcaTexto: { color: neutros.gris, fontSize: 12.5 },
  ubicacion: { color: colores.secundario, fontSize: 12, fontFamily: fuentes.negrita },
  sinUbicacion: { color: colores.peligro, fontSize: 12, fontFamily: fuentes.negrita },
  fotoGrande: { width: '100%', height: 220, borderRadius: radios.boton, marginBottom: espacios.s },
  adelanto: { width: 230, gap: 6 },
  adelantoCabeza: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monto: { fontSize: 18, fontFamily: fuentes.extra, color: neutros.tinta },
});
