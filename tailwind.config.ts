import type { Config } from 'tailwindcss';

/**
 * Tailwind configuration for AmpleCare AI.
 * Dark mode is class-based so we can toggle via a user preference toggle
 * rather than blindly following the OS setting.
 */
const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcdaff',
          300: '#8dc2ff',
          400: '#56a0ff',
          500: '#2f7dff',
          600: '#1860f5',
          700: '#134ce0',
          800: '#163fb4',
          900: '#183a8e',
        },
        bg: {
          DEFAULT: '#08090A',
          elev:    '#101013',
          card:    '#13141A',
          hover:   '#1A1B22',
        },
        line: {
          DEFAULT: '#1E1F23',
          strong:  '#2A2B30',
          bright:  '#34353C',
        },
        fg: {
          DEFAULT: '#FAFAFA',
          muted:   '#A1A1A8',
          dim:     '#6F6F78',
          faint:   '#4A4A52',
        },
        /**
         * Warm off-white for the LIGHT surfaces — the auth form panel and the
         * onboarding wizard. Both render `text-slate-900`, so they need a pale
         * ground; `bg-bone` was being used before this existed, which silently
         * produced no background at all and let the near-black `<body>` show
         * through behind near-black text.
         *
         * Slightly warm rather than pure #FFF so it reads as paper next to the
         * white cards that sit on top of it.
         */
        bone: {
          DEFAULT: '#FAF9F6',
          deep:    '#F3F1EC',
        },
        emerald: {
          50:  '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
        },
      },
    },
  },
  plugins: [],
};

export default config;
