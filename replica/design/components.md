# Components: Zellige

Direction **Zellige (زليج)**: glazed tilework and painted street signs. Square tiles, 2px ink edges,
solid glazed colour blocks (saffron, clay, deep green, sand), the eight-point star (khatam) as the only
ornament. Headings in Kufam, text in Alexandria; both cover Arabic and Latin and are OFL.

Every value is a token (`tokens.json`, `tokens.dark.json`, generated into `styles/tokens.css`). Layout uses
logical properties (`start`/`end`, `ms-`/`me-`, `ps-`/`pe-`, `border-s`) so one component is right in Arabic
(RTL) and English (LTR). Icons: Lucide (ISC); directional icons mirror in RTL. No marketplace logos:
marketplaces are named in text beside a small inked colour swatch.

House rules:
- Corners are square everywhere (`radius` 0). The only round shape is the opening in the mark.
- Edges are 2px (`border` default). `border` (ink) frames tiles; `line` (soft grout) rules dense table rows.
- No soft shadows. Floating layers (dialog, toast, chart readout) cast a hard 6px offset shadow in ink.
- Colour groups and decorates; a word or number always carries the meaning.
- Focus: 3px outline, accent on the page, saffron on the green sidebar.

```
AppShell
  layout    sidebar 248px at inline-start, content max 1360px, page padding 40px / 32px top
  tokens    page bg; sidebar is the green slab (slab / on-slab) with an outlined double star cut off at its end corner
  a11y      <nav aria-label>, <main>, skip link to main content
  used on   all

SidebarNav
  parts     mark + wordmark (Kufam 30px/800), group label (xs, on-slab-muted), items, alerts with count tile, settings, language + theme
  states    idle (on-slab text, outlined diamond marker), hover (on-slab at 10%), active (highlight tile, on-highlight text, 2px ink edge, filled diamond)
  tokens    item min-height 44px, no icons on page links (the diamond is the marker)
  a11y      links with aria-current="page"; count tile has an aria-label
  used on   all

PageHeader
  parts     title (hero 44px, Kufam 800), subtitle (md, muted), actions at inline-end, bottom-aligned
  used on   all

Button
  variants  primary (ink tile), accent (green tile, ink edge), outline (surface tile, ink edge), ghost (edge appears on hover), danger (clay tile)
  sizes     sm 36px, md 44px
  states    default, hover, focus-visible (3px outline, 2px offset), disabled (50%), loading (spinner, label kept)
  tokens    2px edge, font base/600, padding-inline 16px (sm 12px)
  a11y      real <button>; loading sets aria-busy and keeps the label
  used on   all

IconButton
  sizes     36px, 44px (square)
  a11y      aria-label required; tooltip via title
  used on   S05, S06, S16

Card
  tokens    surface, 2px ink edge, padding 20px
  used on   all

CardTitle (band)
  parts     full-width band across the top of a Card: title (lg, Kufam) + action at inline-end
  variants  sand (surface-2, default), slab (green, for the one panel that needs attention, e.g. Running low)
  note      an action inside a slab band uses the outline button so it reads as a cream tile on green
  used on   S05, S14, S17, S24

StatTile (glazed block)
  variants  saffron (highlight), clay (danger), green (slab), sand (surface-2); text uses the matching on-* token
  parts     label (600), value (34px/800, proportional digits, shrinks with the tile down to 22px, never clipped), hint (sm), filled star at the end corner (25%, decorative)
  states    filled, zero ("0"), loading (keeps previous value, dimmed)
  dashboard sales saffron, orders clay, average order green, active products sand
  products  total sand, active green, needs attention saffron, out of stock clay
  used on   S05, S06

StoreCard (one per marketplace + country)
  parts     sand band (swatch, name in Kufam, currency), 2 x 2 figures ruled in ink, status strip
  status    five cells, every status always shown, each under a 6px cap: shipped/delivered success, pending highlight, cancelled/returned danger
  a11y      figures are a <dl> (term/value pairs directly inside); strip is a labelled list; words carry the status
  used on   S05

StatusPill (tag)
  variants  success, warning, danger, neutral, accent
  tokens    bg *-soft, text and 2px edge in the tone colour, square, font xs/700
  a11y      text label always present; icon optional; colour is never the only signal
  used on   S06, S09, S16

FilterChips (single select)
  states    default (surface tile, ink edge), selected (ink tile, on-primary text), focus-visible
  tokens    min-height 44px
  a11y      role="radiogroup" with role="radio" chips, arrow keys move (mirrored in RTL)
  used on   S05, S17, S24

Tabs
  states    idle (muted, edge on hover), active (surface tile standing on the rule, 6px saffron cap, 600)
  a11y      role="tablist"/"tab"/"tabpanel", arrow keys
  used on   S07, S04

DateRangeSelect
  presets   today, 7 days, 30 days, 90 days, this month, last month, custom
  a11y      native <select> + two date inputs for custom
  used on   S05, S09

SearchBar
  parts     search icon, input, clear button
  a11y      <input type="search"> with label
  used on   S06, S09, S16

Field / Input / Textarea / Select
  parts     label (sm/600), control, hint (xs muted) or error (xs danger)
  states    default (2px border-input), hover (bg), focus (edge turns accent and thickens to 3px), invalid (danger edge + message), disabled, read-only (surface-2)
  tokens    height 44px, square
  a11y      <label for>, aria-describedby for hint/error, aria-invalid
  used on   S03, S04, S07, S14, S17

Toggle (switch)
  parts     square track with ink edge, square knob with ink edge (on: accent track, on-accent knob)
  a11y      role="switch" aria-checked
  used on   S04, S07

DataTable
  parts     header (surface-2, xs/700, 2px ink rule below), rows ruled with 1px line (grout), numeric columns at inline-end with tabular digits
  states    loading (dims), empty (EmptyState), row hover (surface-2), row focus (4px accent bar at inline-start)
  a11y      real <table>, <th scope>, caption (visually hidden)
  used on   S06, S09, S16, S24

Dialog
  tokens    surface, 2px ink edge, hard pop shadow, title band (surface-2), width 560px (lg 760px), ink backdrop at 55%
  a11y      native <dialog> with showModal (focus trap + Esc), labelled by title, focus returns to opener
  used on   S06, S16, S04

Drawer
  opens from inline-end, width 480px, 4px ink edge on its open side
  a11y      same as Dialog
  used on   S09 order detail, alerts (unread: filled diamond in the alert's tone)

Toast
  variants  success, error, info; square, ink edge, hard shadow
  a11y      role="status" / role="alert" for errors; auto-dismiss 5s, pause on hover
  used on   all

EmptyState
  parts     icon set in a saffron diamond tile, title (lg, Kufam), one line (base, muted), one action
  used on   all lists

Banner (inline)
  variants  info (accent-soft, green edge), warning (warning-soft, saffron edge), danger (danger-soft, clay edge)
  tokens    2px ink frame with a 6px coloured edge at inline-start
  used on   S04, S14, S16, S24

ImportStepper
  states    done (ink-on-green number), current (saffron tile, ink number tile), next (muted, grout edge)
  used on   S24

ColumnChartCard (dashboard)
  form      columns per period grouped by store: at most 8 periods; a range is split into equal periods where it divides
            (30 days -> 6 x 5 days, 90 -> 6 x 15), otherwise the oldest period is the short one
  parts     title band with "one column per N days · currency", legend (inked squares), chart, Chart/Table switch
  marks     square columns up to 44px, 2px gap inside a group, no outline; 3px ink baseline; 1px grout grid; one y-axis with
            round ticks (1, 2, 2.5, 5 x 10^n, never below one whole unit), compact figures (18.5K / 18.5 ألف)
  labels    the newest period's columns carry their value on the cap (two significant digits), only where the measured text fits
  hover     per-period readout listing every store, value first; the period is highlighted in sand
  rtl       the plot runs left to right in both languages; Arabic labels are isolated as RTL runs
  used on   S05

LineChartCard (price history)
  marks     2px lines, 5px end markers with a surface ring on hover, end labels for <= 4 series with room measured to the name
  used on   S16

Colour by entity (charts and swatches)
  series-1..5 fixed per store by its position among all stores (Amazon = series-1, Noon = series-2); filters never repaint
  validated with the dataviz palette checker in both themes: green, ochre, blue, olive, plum

CharCounter
  parts     "n / limit" under a field; warning at 90%, danger over limit
  a11y      aria-live polite
  used on   S14

ProgressBar
  tokens    16px tall, ink edge, accent fill, square
  used on   S16 (price checks), S24 (import)

Mark
  the khatam (two squares, one turned 45 degrees) in highlight, with a round opening in slab: the observatory's aperture
  file      src/renderer/src/shell/Mark.tsx; geometry in src/renderer/src/ui/star.ts
```
