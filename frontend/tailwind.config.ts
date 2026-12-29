import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F9FC',
        surface: '#FFFFFF',
        ink: '#172B45',
        muted: '#61738A',
        line: '#DCE3EC',
        primary: {
          DEFAULT: '#173F6F',
          dark: '#102D52',
          soft: '#DCEBFA',
        },
        success: {
          DEFAULT: '#1F5C4B',
          soft: '#EAF3EF',
        },
        warning: {
          DEFAULT: '#7A4B12',
          soft: '#FBF3E7',
        },
        danger: {
          DEFAULT: '#8A2B23',
          soft: '#FBEDEC',
        },
      },
      fontFamily: {
        sans: ['Roboto', 'sans-serif'],
        serif: ['Roboto', 'sans-serif'],
        mono: ['Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
