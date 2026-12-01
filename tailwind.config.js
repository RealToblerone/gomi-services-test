/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Watchlo (TV) Theme - Warm Obsidian & Criterion Spine
        'watchlo': {
          background: '#0d0c0a',
          'surface-1': '#14120f',
          'surface-2': '#1c1915',
          'surface-3': '#26211c',
          foreground: '#f2ece1',
          'muted-foreground': '#b5ab9c',
          'accent-gold': '#e09f3e',
          'accent-vermilion': '#c84b31',
          'border-hairline': '#2b2620',
        },
        // Pawtify (Music) Theme - AMOLED Black & Emerald
        'pawtify': {
          background: '#000000',
          'surface-dim': '#0c0c0c',
          surface: '#121212',
          'surface-variant': '#1e1e1e',
          'surface-elevated': '#181818',
          'surface-hover': '#1e1e1e',
          foreground: '#ffffff',
          'muted-foreground': '#a0afa4',
          'primary': '#1db954',
          'primary-hover': '#1ed760',
          'on-primary': '#000000',
          'border': '#2c2c2c',
        },
        // Semantic aliases that switch based on active section
        background: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-hover': 'var(--surface-hover)',
        'surface-elevated': 'var(--surface-elevated)',
        foreground: 'var(--fg)',
        'muted-foreground': 'var(--muted)',
        primary: 'var(--primary)',
        'primary-hover': 'var(--primary-hover)',
        'on-primary': 'var(--on-primary)',
        accent: 'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        border: 'var(--border)',
        'border-hairline': 'var(--border-hairline)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        sleeve: '0 14px 34px -10px rgba(0, 0, 0, 0.55)',
        'sleeve-light': '0 12px 28px -10px rgba(20, 18, 16, 0.16)',
        'pawtify-card': '0 4px 24px rgba(0, 0, 0, 0.4), 0 1px 3px rgba(0, 0, 0, 0.3)',
      },
      animation: {
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fadeIn 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
