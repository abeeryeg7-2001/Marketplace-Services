/** Tailwind theme mapped onto design tokens (CSS variables in tokens.css). Components use roles, never raw hex. */
const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    colors: {
      transparent: 'transparent', current: 'currentColor',
      bg: c('bg'), surface: c('surface'), 'surface-2': c('surface-2'),
      border: c('border'), 'border-input': c('border-input'),
      text: c('text'), muted: c('text-muted'),
      primary: c('primary'), 'on-primary': c('on-primary'),
      accent: c('accent'), 'on-accent': c('on-accent'), 'accent-soft': c('accent-soft'),
      danger: c('danger'), 'on-danger': c('on-danger'), 'danger-soft': c('danger-soft'),
      success: c('success'), 'success-soft': c('success-soft'),
      warning: c('warning'), 'warning-soft': c('warning-soft'),
      'series-1': c('series-1'), 'series-2': c('series-2'), 'series-3': c('series-3'), 'series-4': c('series-4'), 'series-5': c('series-5'),
      black: '#000', white: '#fff'
    },
    fontFamily: { sans: 'var(--font-sans)', mono: 'var(--font-mono)' },
    fontSize: {
      xs: ['12px', '16px'], sm: ['13px', '18px'], base: ['14px', '20px'], md: ['16px', '24px'],
      lg: ['20px', '28px'], xl: ['24px', '32px'], display: ['30px', '36px']
    },
    borderRadius: { none: '0', sm: '6px', md: '10px', lg: '14px', full: '9999px' },
    boxShadow: { none: 'none', card: 'var(--shadow-card)', pop: 'var(--shadow-pop)' },
    extend: {
      spacing: { sidebar: '248px', header: '64px' },
      maxWidth: { content: '1360px' },
      transitionDuration: { fast: '120ms', base: '200ms' },
      transitionTimingFunction: { out: 'cubic-bezier(.2,.8,.2,1)' }
    }
  },
  plugins: []
}
