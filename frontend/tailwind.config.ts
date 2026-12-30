import type { Config } from 'tailwindcss';

const color = (token: string) => `rgb(var(--color-${token}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: color('canvas'),
        surface: color('surface'),
        ink: color('ink'),
        muted: color('muted'),
        line: color('line'),
        control: color('control'),
        primary: {
          DEFAULT: color('primary'),
          dark: color('primary-dark'),
          soft: color('primary-soft'),
        },
        success: {
          DEFAULT: color('success'),
          soft: color('success-soft'),
        },
        warning: {
          DEFAULT: color('warning'),
          soft: color('warning-soft'),
        },
        danger: {
          DEFAULT: color('danger'),
          soft: color('danger-soft'),
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        serif: ['Roboto', 'sans-serif'],
        mono: ['Roboto', 'sans-serif'],
      },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)', lg: 'var(--radius-lg)', xl: 'var(--radius-xl)' },
      boxShadow: { sm: 'var(--shadow-sm)', xl: 'var(--shadow-overlay)' },
    },
  },
  plugins: [],
} satisfies Config;
