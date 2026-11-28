# Components

Measured from S05 and S06 (structure only). Every value is a token. Layout is
written with logical properties (`start`/`end`, `ms-`/`me-`, `ps-`/`pe-`) so the
same component is correct in Arabic (RTL) and English (LTR). Icons: Lucide
(ISC). Directional icons (chevrons, arrows) mirror in RTL. No marketplace logos:
marketplaces are named in text with a fixed colour dot.

```
AppShell
  layout    sidebar 248px at inline-start, content max 1360px, page padding 24px
  tokens    bg bg, sidebar surface + border at inline-end
  a11y      <nav aria-label>, <main>, skip link to main content
  used on   all

SidebarNav
  variants  section heading, item, item with count badge
  states    default, hover (surface-2), active (bg primary, text on-primary), focus-visible
  tokens    radius md, font base/500, gap 4px, item height 40px
  a11y      links with aria-current="page"; keyboard order follows visual order
  used on   all

PageHeader
  parts     title (xl/700), subtitle (base, muted), actions slot at inline-end
  used on   all

Button
  variants  primary (primary/on-primary), accent (accent/on-accent), outline (surface, border), ghost, danger
  sizes     sm 32px, md 40px
  states    default, hover, active, focus-visible (2px ring accent, 2px offset), disabled (50% opacity), loading (spinner, label kept)
  tokens    radius md, font base/600, padding-inline 16px (sm 12px)
  a11y      real <button>; loading sets aria-busy and keeps the label
  used on   all

IconButton
  sizes     32px, 40px
  a11y      aria-label required; tooltip via title
  used on   S06, S16

Card
  tokens    bg surface, border border, radius lg, shadow card, padding 20px
  used on   all

StatTile
  parts     label (sm, muted), value (display/700, proportional digits), hint (xs, muted), optional icon chip
  states    filled, zero ("0", not empty), loading (keeps previous value, no skeleton flash)
  used on   S05, S06

StoreCard (one per marketplace + country)
  parts     marketplace name + country + dot, 4 metrics (orders, sales, AOV, active products), status pills row
  states    filled, zero, disabled store (muted, "turned off" note)
  used on   S05

StatusPill
  variants  success (shipped, delivered, active, ok), warning (pending, low stock, no price), danger (cancelled, returned, issue, blocked, out of stock), neutral (inactive)
  tokens    bg *-soft, text *, radius full, font xs/600, padding 2px 10px
  a11y      text label always present; colour is never the only signal
  used on   S05, S06, S09, S16

FilterChips (single select)
  states    default (surface, border), selected (accent-soft, text accent, border accent), focus-visible
  a11y      role="radiogroup" with role="radio" chips, arrow keys move
  used on   S05, S09

Tabs
  states    default, active (text text, 2px underline accent at block-end), focus-visible
  a11y      role="tablist"/"tab"/"tabpanel", arrow keys
  used on   S05, S07, S04

DateRangeSelect
  presets   today, 7 days, 30 days, 90 days, this month, last month, custom
  a11y      native <select> + two date inputs for custom
  used on   S05, S09

SearchBar
  parts     search icon, input, clear button, optional filter controls at inline-end
  states    empty, typing, no results (EmptyState below)
  a11y      <input type="search"> with label
  used on   S06, S09, S16

Field / Input / Textarea / Select
  parts     label (sm/600), control, hint (xs muted) or error (xs danger, icon)
  states    default (border-input), hover, focus (ring accent), invalid (border danger + message), disabled, read-only
  tokens    height 40px, radius md, bg surface
  a11y      <label for>, aria-describedby for hint/error, aria-invalid
  used on   S03, S04, S07, S14, S17

Toggle (switch)
  a11y      role="switch" aria-checked
  used on   S04, S07

DataTable
  parts     header row (surface-2, xs/600 muted), rows (border-bottom), numeric columns aligned to inline-end with tabular digits
  states    loading (keeps rows, dims), empty (EmptyState), sortable headers (aria-sort), row hover, row selected
  a11y      real <table>, <th scope>, caption (visually hidden)
  used on   S06, S09, S16, S24

Dialog
  tokens    surface, radius lg, shadow pop, width 560px (lg 760px), backdrop rgba(0,0,0,.4)
  a11y      native <dialog> with showModal (focus trap + Esc), labelled by title, focus returns to opener
  used on   S06, S16, S04

Drawer
  opens from inline-end, width 480px
  a11y      same as Dialog
  used on   S09 order detail, alerts

Toast
  variants  success, error, info
  a11y      role="status" (polite) / role="alert" for errors; auto-dismiss 5s, pause on hover
  used on   all

EmptyState
  parts     icon, title (md/600), one line (base, muted), one action
  used on   all lists

Banner (inline)
  variants  info (accent-soft), warning (warning-soft), danger (danger-soft)
  used on   S04, S14, S16, S24

FileDrop
  states    idle, drag-over (accent border), reading, preview ready, error
  a11y      a real button opens the system file dialog; drop is a shortcut
  used on   S24

ChartCard
  parts     title, legend (>= 2 series), chart, "Table" toggle showing the same numbers
  marks     2px lines, 8px markers on hover, solid recessive grid, one y-axis, crosshair tooltip listing every series
  colour    series-1..5 by entity, fixed (Amazon = series-1, Noon = series-2; own price = series-1, competitors 2..5)
  used on   S05, S16

CharCounter
  parts     "n / limit" under a field; warning at 90%, danger over limit
  a11y      aria-live polite
  used on   S14

ProgressBar
  used on   S16 (price checks), S24 (import)
```
