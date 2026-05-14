import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        herb: {
          50: '#f3f8f1',
          100: '#e3efdd',
          500: '#5a8a4a',
          600: '#4a7a3c',
          700: '#3b6230',
          900: '#1d3217',
        },
        ink: {
          900: '#1a1a1a',
          700: '#3a3a3a',
          500: '#6a6a6a',
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'ui-sans-serif', 'system-ui'],
        serif: ['"Source Serif Pro"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms'), require('@tailwindcss/typography')],
};

export default config;
