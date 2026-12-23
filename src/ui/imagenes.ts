/**
 * Catálogo central de imágenes. Las pantallas piden las imágenes por nombre desde aquí,
 * así un cambio de archivo se hace en un solo lugar. Organización en assets/images/:
 * marca/ (ícono, splash, PDF), cabeceras/, vacios/, oficios/ (catálogo), ilustraciones/ y decor/.
 */
export const imagenes = {
  logo: require('../../assets/images/icon.png'),
  cabeceraLogin: require('../../assets/images/login-hero.png'),
  cabeceraInicio: require('../../assets/images/home-hero.png'),
  curva: require('../../assets/images/decor/card-curve.png'),
  vacios: {
    obras: require('../../assets/images/vacios/vacio-obras.png'),
    trabajadores: require('../../assets/images/vacios/vacio-trabajadores.png'),
    asistencia: require('../../assets/images/vacios/vacio-asistencia.png'),
    adelantos: require('../../assets/images/vacios/vacio-adelantos.png'),
    planilla: require('../../assets/images/vacios/vacio-planilla.png'),
  },
} as const;

/** Proporciones (ancho ÷ alto) de las cabeceras. */
export const proporciones = { cabeceraLogin: 1080 / 900, cabeceraInicio: 1080 / 620 } as const;
