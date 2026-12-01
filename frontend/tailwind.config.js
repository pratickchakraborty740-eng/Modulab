/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Themed tokens: RGB triplets defined in index.css for :root (light) and .dark.
        chassis: {
          50:  'rgb(var(--chassis-50) / <alpha-value>)', 100: 'rgb(var(--chassis-100) / <alpha-value>)',
          200: 'rgb(var(--chassis-200) / <alpha-value>)', 300: 'rgb(var(--chassis-300) / <alpha-value>)',
          400: 'rgb(var(--chassis-400) / <alpha-value>)', 500: 'rgb(var(--chassis-500) / <alpha-value>)',
        },
        ink: {
          900: 'rgb(var(--ink-900) / <alpha-value>)', 700: 'rgb(var(--ink-700) / <alpha-value>)',
          600: 'rgb(var(--ink-600) / <alpha-value>)', 500: 'rgb(var(--ink-500) / <alpha-value>)',
          400: 'rgb(var(--ink-400) / <alpha-value>)', 300: 'rgb(var(--ink-300) / <alpha-value>)',
        },
        // Measurement screen — dark phosphor display embedded in the chassis
        screen: {
          900: '#070A0C',
          800: '#0B1013',
          700: '#121A1E',
          600: '#1B262B',
          500: '#2A383F',
        },
        // Signal traces
        trace: {
          green: '#3FD98B',
          cyan:  '#45C8D4',
          amber: '#E0A03C',
          red:   '#DE5E4C',
          blue:  '#5A8CD8',
          violet:'#9B7FD4',
        },
        // Single brand accent used sparingly on the chassis
        mark: {
          DEFAULT: 'rgb(var(--mark) / <alpha-value>)',
          soft: 'rgb(var(--mark-soft) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        cond: ['"IBM Plex Sans Condensed"', '"IBM Plex Sans"', 'sans-serif'],
      },
      fontSize: {
        label: ['10px', { lineHeight: '1.2', letterSpacing: '0.12em' }],
      },
      boxShadow: {
        // Recessed screen, like glass set into a panel
        inset: 'inset 0 1px 3px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.04)',
        panel: '0 1px 2px rgba(21,24,28,0.06), 0 0 0 1px rgba(21,24,28,0.07)',
        raised: '0 1px 0 rgba(255,255,255,0.7) inset, 0 1px 3px rgba(21,24,28,0.12)',
      },
      backgroundImage: {
        'graticule': 'linear-gradient(to right, rgba(63,217,139,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(63,217,139,0.07) 1px, transparent 1px)',
        'engineering': 'linear-gradient(to right, rgb(var(--grid) / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--grid) / 0.05) 1px, transparent 1px)',
      },
      backgroundSize: {
        graticule: '32px 32px',
        engineering: '24px 24px',
      },
      keyframes: {
        sweep: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } },
        blink: { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.25' } },
      },
      animation: {
        sweep: 'sweep 2.4s linear infinite',
        blink: 'blink 1.6s steps(1,end) infinite',
      },
    },
  },
  plugins: [],
}
