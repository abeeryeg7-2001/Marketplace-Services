/** Tailwind theme mapped onto design tokens (CSS variables in tokens.css). Components use roles, never raw hex. */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    colors: {
      transparent: 'transparent', current: 'currentColor',
      bg: c('bg'), surface: c('surface'), 'surface-2': c('surface-2'),
      border: c('border'), 'border-input': c('border-input'), line: c('line'),
      text: c('text'), muted: c('text-muted'),
      primary: c('primary'), 'on-primary': c('on-primary'),
      accent: c('accent'), 'on-accent': c('on-accent'), 'accent-soft': c('accent-soft'),
      gold: c('gold'), highlight: c('highlight'), 'on-highlight': c('on-highlight'),
      slab: c('slab'), 'on-slab': c('on-slab'), 'on-slab-muted': c('on-slab-muted'),
      danger: c('danger'), 'on-danger': c('on-danger'), 'danger-soft': c('danger-soft'),
      success: c('success'), 'success-soft': c('success-soft'),
      warning: c('warning'), 'warning-soft': c('warning-soft'),
      'series-1': c('series-1'), 'series-2': c('series-2'), 'series-3': c('series-3'), 'series-4': c('series-4'), 'series-5': c('series-5'),
      black: '#000', white: '#fff'
    },
    fontFamily: { sans: 'var(--font-sans)', display: 'var(--font-display)', mono: 'var(--font-mono)' },
    fontSize: {
      xs: ['12px', '16px'], sm: ['13px', '18px'], base: ['14px', '22px'], md: ['16px', '24px'],
      lg: ['20px', '28px'], xl: ['28px', '34px'], display: ['36px', '42px'], hero: ['52px', '56px']
    },
    // Thuraya: soft, generous corners; pills for actions and chips
    borderRadius: { none: '0', sm: '8px', DEFAULT: '10px', md: '12px', lg: '20px', xl: '28px', full: '9999px' },
    boxShadow: { none: 'none', card: 'var(--shadow-card)', pop: 'var(--shadow-pop)', glow: 'var(--shadow-glow)' },
    borderWidth: { DEFAULT: '1px', 0: '0', hair: '1px', 2: '2px', 3: '3px', 4: '4px' },
    extend: {
      spacing: { sidebar: '264px', header: '64px' },
      maxWidth: { content: '1400px' },
      transitionDuration: { fast: '150ms', base: '250ms', slow: '600ms' },
      transitionTimingFunction: { out: 'cubic-bezier(.16,1,.3,1)' },
      keyframes: {
        shimmer: { '0%': { transform: 'translateX(-120%) skewX(-20deg)' }, '100%': { transform: 'translateX(220%) skewX(-20deg)' } },
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pulse-ring': { '0%': { boxShadow: '0 0 0 0 rgb(var(--c-highlight) / .55)' }, '100%': { boxShadow: '0 0 0 10px rgb(var(--c-highlight) / 0)' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(2%,-3%,0) scale(1.06)' } }
      },
      animation: {
        shimmer: 'shimmer 2.8s cubic-bezier(.16,1,.3,1) infinite',
        'fade-up': 'fade-up .6s cubic-bezier(.16,1,.3,1) both',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(.16,1,.3,1) infinite',
        drift: 'drift 22s ease-in-out infinite'
      }
    }
  },
  plugins: []
}
