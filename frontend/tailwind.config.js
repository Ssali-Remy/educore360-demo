/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0F172A', light: '#1E293B' },
        amber: { DEFAULT: '#F59E0B', light: '#FCD34D', dark: '#D97706' },
        success: '#10B981',
        danger: '#EF4444',
        background: '#F8FAFC',
        primary: '#1E293B',
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
    },
  },
  plugins: [],
}

