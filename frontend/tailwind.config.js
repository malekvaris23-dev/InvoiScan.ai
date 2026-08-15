/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          bg: '#0D0F12',
          panel: '#10131A',
          card: '#161920',
          raised: '#1B1F29',
        },
        primary: { DEFAULT: '#A855F7', bright: '#C084FC' },
        accent: { DEFAULT: '#06B6D4', bright: '#22D3EE' },
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
        text: { DEFAULT: '#F8FAFC', muted: '#94A3B8' },
        muted: '#94A3B8',
      },
      fontFamily: {
        sans: ['Inter', 'Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        xs: '10px',
        sm: '14px',
        md: '18px',
        lg: '24px',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,.35)',
        glow: '0 0 24px rgba(168,85,247,.28)',
        'glow-cyan': '0 0 24px rgba(6,182,212,.28)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg,#A855F7 0%,#06B6D4 100%)',
      },
      keyframes: {
        aurora: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)', opacity: '.55' },
          '33%': { transform: 'translate3d(6%,-4%,0) scale(1.12)', opacity: '.75' },
          '66%': { transform: 'translate3d(-5%,5%,0) scale(.95)', opacity: '.6' },
        },
        breathe: {
          '0%,100%': { opacity: '.65', boxShadow: '0 0 0 0 rgba(34,211,238,.35)' },
          '50%': { opacity: '1', boxShadow: '0 0 32px 6px rgba(34,211,238,.45)' },
        },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        'border-flow': {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        aurora: 'aurora 18s ease-in-out infinite',
        breathe: 'breathe 3.2s ease-in-out infinite',
        shimmer: 'shimmer 2.2s linear infinite',
        float: 'float 6s ease-in-out infinite',
        'border-flow': 'border-flow 6s ease-in-out infinite',
        'spin-slow': 'spinSlow 14s linear infinite',
      },
    },
  },
  plugins: [],
}
