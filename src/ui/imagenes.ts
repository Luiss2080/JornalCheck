/**
 * Catálogo central de imágenes. Las pantallas piden las imágenes por nombre desde aquí,
 * así un cambio de archivo se hace en un solo lugar. Organización en assets/images/:
 * marca/ (ícono, splash, PDF), cabeceras/, vacios/, oficios/ (catálogo), ilustraciones/, bienvenida/ y decor/.
 */
import type { ImageSourcePropType } from 'react-native';

export const imagenes = {
  logo: require('../../assets/images/marca/icon.png'),
  marcaPdf: require('../../assets/images/marca/planilla-marca.png'),
  cabeceraLogin: require('../../assets/images/cabeceras/cabecera-login.png'),
  pieLogin: require('../../assets/images/cabeceras/pie-login.png'),
  cabeceraInicio: require('../../assets/images/cabeceras/cabecera-inicio.png'),
  curva: require('../../assets/images/decor/card-curve.png'),
  vacios: {
    obras: require('../../assets/images/vacios/vacio-obras.png'),
    trabajadores: require('../../assets/images/vacios/vacio-trabajadores.png'),
    asistencia: require('../../assets/images/vacios/vacio-asistencia.png'),
    adelantos: require('../../assets/images/vacios/vacio-adelantos.png'),
    planilla: require('../../assets/images/vacios/vacio-planilla.png'),
    cuadrillas: require('../../assets/images/vacios/vacio-cuadrillas.png'),
    busqueda: require('../../assets/images/vacios/vacio-busqueda.png'),
    fotos: require('../../assets/images/vacios/vacio-fotos.png'),
    usuarios: require('../../assets/images/vacios/vacio-usuarios.png'),
    avisos: require('../../assets/images/vacios/vacio-avisos.png'),
    favoritos: require('../../assets/images/vacios/vacio-favoritos.png'),
    ayuda: require('../../assets/images/vacios/vacio-ayuda.png'),
  },
  bienvenida: {
    asistencia: require('../../assets/images/bienvenida/bienvenida-asistencia.png'),
    adelantos: require('../../assets/images/bienvenida/bienvenida-adelantos.png'),
    planilla: require('../../assets/images/bienvenida/bienvenida-planilla.png'),
  },
  ilustraciones: {
    marcadoCamara: require('../../assets/images/ilustraciones/marcado-camara.png'),
    firmaAdelanto: require('../../assets/images/ilustraciones/firma-adelanto.png'),
    respaldo: require('../../assets/images/ilustraciones/respaldo.png'),
    planillaCerrada: require('../../assets/images/ilustraciones/planilla-cerrada.png'),
  },
} as const;

/** Catálogo de oficios: una ilustración por oficio. */
const OFICIOS: Record<string, ImageSourcePropType> = {
  albanil: require('../../assets/images/oficios/albanil.png'),
  ayudante: require('../../assets/images/oficios/ayudante.png'),
  armador: require('../../assets/images/oficios/armador.png'),
  carpintero: require('../../assets/images/oficios/carpintero.png'),
  electricista: require('../../assets/images/oficios/electricista.png'),
  plomero: require('../../assets/images/oficios/plomero.png'),
  pintor: require('../../assets/images/oficios/pintor.png'),
  operador: require('../../assets/images/oficios/operador.png'),
};

export const imagenOficio = (oficio: string): ImageSourcePropType => OFICIOS[oficio] ?? OFICIOS.ayudante;

/** Proporciones (ancho ÷ alto) de las cabeceras. */
export const proporciones = { cabeceraLogin: 1536 / 977, cabeceraInicio: 1536 / 685, pieLogin: 1536 / 466 } as const;
