/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hind Siliguri"', '"Inter"', 'system-ui', 'sans-serif'],
        bengali: ['"Hind Siliguri"', 'sans-serif'],
        latin: ['"Inter"', 'sans-serif'],
      },
      colors: {
        academic: {
          emerald: '#065f46',
          'emerald-light': '#10b981',
          amber: '#d97706',
          'amber-light': '#f59e0b',
          slate: '#0f172a',
        },
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 23, 42, 0.06)',
        card: '0 8px 30px -4px rgba(6, 95, 70, 0.08)',
      },
    },
  },
  plugins: [],
};
