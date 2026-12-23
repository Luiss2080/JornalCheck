/**
 * Tokens de diseño de JornalCheck (fórmula CrucePass) para NativeWind.
 * Son los mismos valores de src/theme.ts y src/ui/tokens.ts: cambiar un color es tocar los dos archivos.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  // Tema oscuro por clase: lo elige la persona en Preferencias (Claro / Oscuro / Sistema) con colorScheme.set().
  darkMode: 'class',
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
        // Paleta oscura (variantes dark:). Los mismos valores están en src/ui/tema.ts para estilos en línea.
        noche: {
          fondo: '#0B1220',
          superficie: '#172033',
          suave: '#22304A',
          tinta: '#F1F5F9',
          gris: '#A3B1C6',
          linea: '#2E3B52',
          crema: '#3A2A12',
          marca: '#FBBF24',
          peligro: '#F87171',
          'peligro-claro': '#3B1717',
        },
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
