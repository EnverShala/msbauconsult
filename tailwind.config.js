/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './assets/js/main.js'],
  theme: {
    extend: {
      colors: {
        greige: {
          50: '#f8f7f5',
          100: '#efece6',
          200: '#dfdcd3',
          300: '#c8c3b5',
          400: '#ab9f8c',
          500: '#8e826f',
          600: '#685c4c',
          700: '#5a5043',
          800: '#3d362d',
          900: '#231f1a',
          950: '#151310',
        },
        sand: {
          100: '#f4f1ea',
          200: '#e6ded0',
          300: '#d5c7b3',
          400: '#bfae95',
        },
        champagne: {
          DEFAULT: '#d4af37',
          light: '#e6ca65',
          soft: '#c5b388',
        },
        anthracite: {
          light: '#2a2d32',
          DEFAULT: '#1a1c20',
          dark: '#121316',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
