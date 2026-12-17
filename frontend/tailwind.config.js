/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      screens: {
        'xs': '480px',
      },
      colors: {
        // ─── Theme-Responsive Semantic Tokens (CSS RGB vars) ──────────────
        canvas: {
          DEFAULT: 'rgb(var(--ss-canvas) / <alpha-value>)',
          subtle: 'rgb(var(--ss-canvas-subtle) / <alpha-value>)',
          pure: 'rgb(var(--ss-surface) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'rgb(var(--ss-surface) / <alpha-value>)',
          subtle: 'rgb(var(--ss-surface-subtle) / <alpha-value>)',
          muted: 'rgb(var(--ss-canvas) / <alpha-value>)',
          tint: 'rgb(var(--ss-surface-tint) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--ss-border) / <alpha-value>)',
          subtle: 'rgb(var(--ss-border) / <alpha-value>)',
          strong: 'rgb(var(--ss-border-strong) / <alpha-value>)',
          emerald: 'rgb(var(--ss-border-emerald) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ss-ink) / <alpha-value>)',
          primary: 'rgb(var(--ss-ink) / <alpha-value>)',
          muted: 'rgb(var(--ss-ink-muted) / <alpha-value>)',
          subtle: 'rgb(var(--ss-ink-subtle) / <alpha-value>)',
        },

        // ─── Light & Green Accent Palette ─────────────────────────────────
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
          DEFAULT: '#059669',
        },
        mint: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          DEFAULT: '#ECFDF5',
        },
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          600: '#0D9488',
          700: '#0F766E',
          DEFAULT: '#0D9488',
        },
        amber: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          600: '#D97706',
          700: '#B45309',
          DEFAULT: 'rgb(var(--ss-amber) / <alpha-value>)',
        },
        red: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          600: '#DC2626',
          700: '#B91C1C',
          DEFAULT: 'rgb(var(--ss-red) / <alpha-value>)',
        },

        // ─── Theme-Responsive & Compatibility Aliases ─────────────────────
        surface2: 'rgb(var(--ss-surface-subtle) / <alpha-value>)',
        surface3: 'rgb(var(--ss-surface3) / <alpha-value>)',
        text: 'rgb(var(--ss-ink) / <alpha-value>)',
        muted: 'rgb(var(--ss-ink-muted) / <alpha-value>)',
        cyan: 'rgb(var(--ss-cyan) / <alpha-value>)',
        green: 'rgb(var(--ss-green) / <alpha-value>)',
        purple: 'rgb(var(--ss-purple) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'card': 'var(--ss-shadow-card)',
        'card-hover': 'var(--ss-shadow-card-hover)',
        'elevated': 'var(--ss-shadow-elevated)',
        'emerald-sm': '0 2px 10px -2px rgba(5, 150, 105, 0.22)',
        'emerald-md': '0 8px 24px -6px rgba(5, 150, 105, 0.24)',
        'glow-cyan': '0 0 25px rgba(95, 200, 200, 0.25)',
        'glow-amber': '0 0 25px rgba(232, 163, 61, 0.25)',
        'glass': '0 8px 30px rgba(15, 23, 42, 0.08)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float-slow': 'float 6s ease-in-out infinite',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
