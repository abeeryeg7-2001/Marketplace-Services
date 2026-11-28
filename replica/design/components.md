# Components: Thuraya

Direction **Thuraya (ثريا, the Pleiades)**: an observatory at night. A navy-black void, glass panels, pale gold
as the single voltage colour, ice blue as the cool accent, and a live constellation behind everything.
Built with 21st.dev: the palette starts from the THURAY Gold Void theme, the card rim light is the
Glowing Effect component, and the background is ported from the Constellation Field component.

Type: Readex Pro (variable, Arabic + Latin) for the interface; Instrument Serif (Latin) and Amiri (Arabic) for page
titles only. Figures are always in Readex Pro, never the serif. All OFL, bundled, nothing fetched at run time.

Every value is a token (`tokens.json` ivory, `tokens.dark.json` night; generated into `styles/tokens.css`).
Layout uses logical properties so one component is right in Arabic (RTL) and English (LTR). Icons: Lucide.

House rules:
- Corners are soft: 8 / 12 / 20 / 28 px; actions and chips are pills.
- Containers are glass (`.glass`: surface at 78% + 18px blur + hairline border + deep shadow). Borders on
  containers are decorative hairlines; inputs keep a 3:1 edge (`border-input`).
- Gold is light, not paint: rims, glows, the active plate, focus. Numbers and words stay in text colours.
- Motion is slow and springy (`cubic-bezier(.16,1,.3,1)`), and all of it stops under reduced motion:
  the constellation holds one frame, rims don't follow the pointer, counters show their final value.
- Focus: 2px gold outline, 2px offset, everywhere.

```
AppShell
  layout    floating glass sidebar 264px (12px from the window edge, 28px corners), content max 1400px, padding 32px
  sky       body: two radial glows (gold at the far top corner, blue at the near bottom), film grain at 2.5-4.5%;
            shell: two slowly drifting blurred lights + ConstellationField (fixed, behind everything, 55% opacity)
  a11y      <nav aria-label>, <main>, skip link; every decorative layer is aria-hidden and pointer-events: none
  used on   all

SidebarNav
  parts     mark + wordmark (serif 30px) + "Amazon · Noon" caps, group labels (small caps, Latin only), items with icons,
            alerts with a gold count pill, settings, language pill, theme button
  states    idle (on-slab-muted), hover (6% wash), active (gold plate at 14% + gold hairline ring + 3px glowing bar at
            the reading start + gold icon); the plate slides between items (motion layoutId spring)
  a11y      links with aria-current="page"
  used on   all

PageHeader
  parts     title (hero 52px serif: Instrument Serif / Amiri), subtitle (md, muted), actions at inline-end; fades up on entry
  used on   all

Button
  variants  primary (metal: gold on night, ink with gold text on ivory; top sheen, gold glow, a band of light crosses on
            hover), accent (ice/sapphire), outline (glass pill, gold edge on hover), ghost, danger
  sizes     sm 36px, md 44px; pills
  states    default, hover, focus-visible, disabled (50%), loading (spinner, label kept)
  used on   all

Card
  tokens    .glass, radius 20px, padding 20px; `glow` adds the 21st.dev Glowing Effect rim (gold/champagne/ice/bronze)
  used on   all

CardTitle
  parts     title (md/600) with optional gold icon; `slab` tone adds a pulsing gold beacon for the panel that needs attention
  used on   S05, S14, S17, S24

StatTile
  parts     label (sm, muted), icon medallion (tone ring), figure (Readex Pro 600; shrinks with the tile, never clipped),
            delta chip (arrow + signed %, green when good, red when bad, grey when flat), hint, optional sparkline
  hero      the one figure a page leads with: 56px gold gradient text, lit top edge, tall sparkline, spans two rows
  tones     gold, sky, emerald, violet, rose, neutral: they colour the medallion only
  count     NumberTicker animates up to the value; the exact value is always in the DOM (screen readers, tests)
  used on   S05 (bento: hero sales 6 cols x 2 rows; orders, average order, units, products 3 cols each), S06

StoreCard
  parts     lit marketplace dot, name, currency pill, sales (xl) then orders / average / active products,
            the order mix as one thin segmented bar (2px gaps, rounded ends) and a legend with every status and count
  colours   shipped success, delivered success at 55%, pending warning, cancelled danger, returned danger at 55%
  a11y      a <dl> of figures; the bar is aria-hidden, the legend carries names and numbers
  used on   S05

StatusPill
  tokens    *-soft background, tone text, 1px inset ring at 25%, pill, xs/600; optional icon
  used on   S05, S06, S09, S16

FilterChips (single select)
  states    idle (glass pill, muted), hover (gold edge), selected (gold wash 15%, gold edge, glow)
  a11y      role="radiogroup"/"radio", arrow keys (mirrored in RTL)

Tabs
  form      a pill track; the selected tab's metal pill slides to it (motion layoutId spring)
  a11y      role="tablist"/"tab"/"tabpanel", arrow keys

Field / Input / Textarea / Select / SearchBar
  tokens    glass well (surface 70% + blur), 12px corners (search is a pill with a gold icon), height 44px
  states    hover (brighter edge), focus (gold edge + 4px gold halo at 18%), invalid (danger edge + message), disabled, read-only

Toggle
  pill track; on: gold track with glow and an ink knob; off: surface-2 track with a muted knob

DataTable
  parts     header (xs/600 muted), hairline rows (line token), 13px text
  states    hover (gold wash 6%), focus (gold wash 8% + 3px gold bar at the reading start), loading (dims)

Dialog / Drawer / Toast
  glass at 90% + strong blur, 28px corners, lit top edge, deep shadow; the drawer floats 12px from the window edge;
  backdrop is night at 60% with a 6px blur; toasts fade up

EmptyState
  icon in a gold medallion with a slow pulsing ring, title (lg/600), one line, one action

ColumnChartCard / LineChartCard
  marks     columns with 6px rounded tops and a top-to-bottom fade of the series colour; 2px lines; hairline grid;
            one y-axis with round ticks; values on the newest columns where they fit
  chrome    glass card with glow, pill Chart/Table switch, legend dots that glow in their series colour
  colour    series-1..5 fixed per store: night gold, ice blue, emerald, violet, coral (ivory: deep gold, sapphire,
            teal, violet, terracotta); validated with the dataviz palette checker in both themes

ConstellationField (21st.dev mengto/constellation-field, ported)
  canvas    ~1 star per 16,000 px², lines under 150px fade with distance, stars drift and lean toward the pointer,
            halo + core pulse; colour from the gold token; stops when hidden; one still frame under reduced motion

Mark
  an observatory aperture: an open gold ring (lit from the top) around a four-point star, with a small companion star
  in the opening; soft gold bloom. In-app: src/renderer/src/shell/Mark.tsx. App icon: build/icon.png
```

Adding more 21st.dev components: `components.json` maps shadcn's aliases onto this app (`@/components/ui`,
`@/lib/utils` with a class merger that knows our type scale), so `npx shadcn add "https://21st.dev/r/<author>/<name>"`
installs into the right place. Restyle what arrives with the tokens above before using it.
