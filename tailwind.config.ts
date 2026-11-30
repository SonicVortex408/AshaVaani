import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#174D3A', dark: '#0F3628', light: '#1F6A4F' },
        sage: { DEFAULT: '#70A88A', light: '#DCEBE2' },
        ivory: '#F7F5EC',
        sand: { DEFAULT: '#E8DCC5', dark: '#D6C6A8' },
        alert: { DEFAULT: '#C94C4C', light: '#F8E3E1', dark: '#A23A3A' },
        amber: { DEFAULT: '#D99A2B', light: '#FBEFD6' },
        ink: { DEFAULT: '#1D2621', soft: '#55605A' },
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Devanagari"', '"Noto Sans Bengali"', '"Noto Sans Tamil"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { card: '18px' },
      boxShadow: { soft: '0 1px 2px rgba(23,77,58,0.06), 0 4px 16px rgba(23,77,58,0.06)' },
    },
  },
  plugins: [],
} satisfies Config;
