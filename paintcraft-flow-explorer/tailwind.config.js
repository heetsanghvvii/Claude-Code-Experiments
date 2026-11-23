/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#14365C',
        teal: '#0F8B8D',
        ink: '#1B2430',
        muted: '#5A6473',
        line: '#E3E7ED',
        paper: '#F7F8FA',
        gap: '#C0392B',
        amberx: '#9A5B00',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      maxWidth: { page: '1280px' },
    },
  },
  plugins: [],
};
