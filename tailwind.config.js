/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tema claro AgroDecisions: verde azulado como color principal.
        marca: {
          50: '#E3F1EE',
          100: '#CDE7E2',
          200: '#B5DCD5',
          500: '#14907F',
          600: '#0F766E',
          700: '#0B5D56',
          800: '#08443F'
        },
        tinta: '#14212B',
        fondo: '#F4F6F8',
        risk: {
          high: '#D94A2B',
          medium: '#E0A21A',
          low: '#1F9D74'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
