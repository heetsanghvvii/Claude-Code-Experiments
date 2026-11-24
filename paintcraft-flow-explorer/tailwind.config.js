/** @type {import('tailwindcss').Config} */
// Birla Opus palette, read from birlaopus.com CSS (24 Nov 2026):
// purple #624992 (brand, links, active nav), gold #F5C947 (main action, dark text),
// ink #212121, grey #646464, off-white #F9F7F7, lines #E7E4E4, green #02946A. Font: Poppins.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#624992',
        'brand-dark': '#4E3A76',
        plum: '#2E2148',
        gold: '#F5C947',
        'gold-dark': '#E9B92C',
        ink: '#212121',
        muted: '#646464',
        line: '#E7E4E4',
        paper: '#F9F7F7',
        lilac: '#F1ECF8',
        ok: '#02946A',
      },
      fontFamily: {
        sans: ['Poppins', 'Arial', 'system-ui', 'sans-serif'],
      },
      maxWidth: { page: '1240px' },
    },
  },
  plugins: [],
};
