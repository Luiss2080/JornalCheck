import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '../src/components/Texto';
import { Aparece, Aviso, Cargando, Deslizable, EncabezadoApp, Hoja, Insignia, OpcionHoja, Grilla, Pantalla, useDialogos } from '../src/components/ui';
import { alternarFavorito, listarFavoritos, type Favorito } from '../src/db/extras';
import { formatearMonto } from '../src/lib/format';
import { colores } from '../src/theme';
import { imagenes, imagenOficio } from '../src/ui/imagenes';
import { espacios, neutros } from '../src/ui/tokens';

export default function Favoritos() {
  const db = useSQLiteContext();
  const { toast, opciones } = useDialogos();
  const [lista, setLista] = useState<Favorito[] | null>(null);

  const cargar = useCallback(async () => setLista(await listarFavoritos(db)), [db]);
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  async function quitar(f: Favorito) {
    await alternarFavorito(db, f.id);
    await cargar();
    toast({
      texto: `${f.nombre} salió de favoritos`,
      icono: 'star-outline',
      accion: 'Deshacer',
      onAccion: async () => {
        await alternarFavorito(db, f.id);
        await cargar();
      },
    });
  }

  function acciones(f: Favorito) {
    opciones(f.nombre, [
      { icono: 'person', texto: 'Ver ficha', onPress: () => router.push(`/ficha/${f.id}`) },
      { icono: 'create', texto: 'Registrar adelanto', onPress: () => router.push({ pathname: '/adelanto', params: { trabajador: String(f.id) } }) },
      { icono: 'star-outline', texto: 'Quitar de favoritos', peligro: true, onPress: () => void quitar(f) },
    ]);
  }

  const encabezado = <EncabezadoApp titulo="Favoritos" subtitulo="Tu gente de confianza a un toque" onAtras={() => router.back()} />;

  return (
    <Pantalla encabezado={encabezado}>
      {!lista ? (
        <Cargando filas={3} />
      ) : lista.length === 0 ? (
        <Aparece>
          <Aviso
            titulo="Todavía no tienes favoritos"
            mensaje="Abre la ficha de un trabajador y toca la estrella para tenerlo a mano aquí y en el inicio."
            imagen={imagenes.vacios.favoritos}
            accion="Ver personal"
            iconoAccion="people"
            onAccion={() => router.push('/trabajadores')}
          />
        </Aparece>
      ) : (
        <>
          <Grilla maximo={3}>
            {lista.map((f, i) => (
            <Aparece key={f.id} indice={i}>
              <Deslizable acciones={[{ texto: 'Quitar', icono: 'star-outline', color: colores.peligro, onPress: () => void quitar(f) }]}>
                <Hoja relleno={espacios.s} style={{ paddingHorizontal: espacios.m }}>
                  <OpcionHoja
                    icono="person"
                    imagen={imagenOficio(f.oficio)}
                    texto={f.nombre}
                    detalle={`${f.cuadrilla ?? 'Sin cuadrilla'} · ${formatearMonto(f.jornal_diario)} por día`}
                    derecha={f.activo ? <Insignia texto="Favorito" icono="star" /> : <Insignia texto="De baja" tono="neutro" />}
                    onPress={() => acciones(f)}
                  />
                </Hoja>
              </Deslizable>
            </Aparece>
            ))}
          </Grilla>
          <View>
            <Text style={estilos.ayuda}>Desliza a la izquierda para quitar uno, o tócalo para ver las acciones.</Text>
          </View>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  ayuda: { fontSize: 12.5, color: neutros.gris, textAlign: 'center' },
});
