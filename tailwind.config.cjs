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
      highlight: c('highlight'), 'on-highlight': c('on-highlight'),
      slab: c('slab'), 'on-slab': c('on-slab'), 'on-slab-muted': c('on-slab-muted'), line: c('line'),
      danger: c('danger'), 'on-danger': c('on-danger'), 'danger-soft': c('danger-soft'),
      success: c('success'), 'success-soft': c('success-soft'),
      warning: c('warning'), 'warning-soft': c('warning-soft'),
      'series-1': c('series-1'), 'series-2': c('series-2'), 'series-3': c('series-3'), 'series-4': c('series-4'), 'series-5': c('series-5'),
      black: '#000', white: '#fff'
    },
    fontFamily: { sans: 'var(--font-sans)', display: 'var(--font-display)', mono: 'var(--font-mono)' },
    fontSize: {
      xs: ['12px', '16px'], sm: ['13px', '18px'], base: ['14px', '20px'], md: ['16px', '24px'],
      lg: ['20px', '28px'], xl: ['30px', '38px'], display: ['34px', '40px'], hero: ['44px', '52px']
    },
    // Zellige: square tiles everywhere; `full` stays for the few true circles
    borderRadius: { none: '0', sm: '0', md: '0', lg: '0', full: '9999px' },
    boxShadow: { none: 'none', card: 'var(--shadow-card)', pop: 'var(--shadow-pop)' },
    // Zellige: every edge is a 2px ink line by default; `hair` is for dense table rows
    borderWidth: { DEFAULT: '2px', 0: '0', hair: '1px', 2: '2px', 3: '3px', 4: '4px', 6: '6px' },
    extend: {
      spacing: { sidebar: '248px', header: '64px' },
      maxWidth: { content: '1360px' },
      transitionDuration: { fast: '120ms', base: '200ms' },
      transitionTimingFunction: { out: 'cubic-bezier(.2,.8,.2,1)' }
    }
  },
  plugins: []
}
