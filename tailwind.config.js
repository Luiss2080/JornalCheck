/**
 * Tokens de diseño de JornalCheck (fórmula CrucePass) para NativeWind.
 * Son los mismos valores de src/theme.ts y src/ui/tokens.ts: cambiar un color es tocar los dos archivos.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  darkMode: 'class', // la app no tiene modo oscuro; así NativeWind no sigue el tema del sistema
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Marca: naranja quemado → ámbar
        primario: '#F59E0B',
        secundario: '#B45309',
        claro: '#FDE68A',
        crema: '#FEF3C7',
        // Superficies y texto
        fondo: { DEFAULT: '#F8FAFC', claro: '#F1F4F7' },
        suave: '#F1F5F9',
        tinta: '#0F172A',
        gris: '#64748B',
        linea: '#E2E8F0',
        // Estados
        exito: '#16A34A',
        peligro: { DEFAULT: '#DC2626', claro: '#FEF2F2' },
      },
      fontFamily: {
        nunito: ['Nunito_400Regular'],
        media: ['Nunito_600SemiBold'],
        negrita: ['Nunito_700Bold'],
        extra: ['Nunito_800ExtraBold'],
      },
      borderRadius: {
        tarjeta: '24px',
        boton: '18px',
        campo: '16px',
        icono: '14px',
        pildora: '999px',
      },
      boxShadow: {
        // Sombra de hojas y tarjetas de CrucePass: 0 4 16 tinta al 7 %.
        hoja: '0 4px 16px rgba(15, 23, 42, 0.07)',
        flotante: '0 6px 16px rgba(15, 23, 42, 0.25)',
      },
      spacing: { xs: '4px', s: '8px', m: '12px', l: '16px', xl: '20px', xxl: '24px' },
    },
  },
  plugins: [],
};
