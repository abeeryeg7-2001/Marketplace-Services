# Brand: Marsad · مرصد

Angle (no replica-entrepreneur run; this is for the user's own stores):
**one calm desk for your Amazon and Noon stores, on your own computer**.

## Name

Twenty candidates: Seller Desk, Store Board, Shelfwise, Tallymark, Stockline, Pricewatch, Marsad (observatory),
Mizan (scale), Raff (shelf), Dukkan (shop), Daftar (ledger), Wekala (trading house), Rasid (balance), Mekyal
(measure), Bayyaa (seller), Tajer (merchant), Tellora, Bazro, Tally, Watch.

Cut to five (nothing like "Connecto" in sound, look or meaning; works in Arabic and English; short):

| name | Arabic | why |
| --- | --- | --- |
| **Marsad** (chosen) | مرصد | an observatory: you watch prices, stock and orders from one place |
| Mizan | ميزان | a scale: weighing price against fees and cost |
| Dukkan | دكان | a shop: warm, local |
| Tally | — | counting stock and sales; no natural Arabic form |
| Raff | رف | a shelf: **cut**, a Saudi retail-tech company already uses Raff in the same space |

## Checks

Screening only, not legal clearance. Only needed if the app is ever sold or published.

| check | Marsad | Mizan | Dukkan | Tally |
| --- | --- | --- | --- | --- |
| the web: name + seller tools | run 2026-11-28: no seller tool called Marsad found | run 2026-11-28: none found | to run | to run |
| US trademark (classes 9, 42) | to run | to run | to run | to run |
| EU trademark (TMview) | to run | to run | to run | to run |
| Egypt / Saudi / UAE trademark offices | to run | to run | to run | to run |
| WIPO Global Brand Database | to run | to run | to run | to run |
| domain | to run | to run | to run | to run |
| App Store and Play | to run | to run | to run | to run |
| handles | to run | to run | to run | to run |

## Palette: Zellige

Chosen 2026-11-28 from four directions (Daftar, Qubba, Zellige, Tab'a) shown side by side on the real dashboard.
Glazed tile colours on an unglazed clay ground; nothing like the original's icy blue, navy and purple.

| role | original (measured) | Marsad light | Marsad dark |
| --- | --- | --- | --- |
| page background | icy blue `#edf2fe` | unglazed sand `#f6f1e4` | night clay `#131813` |
| edges and text (ink) | — | `#1a1714` | `#d9cfb6` edges, `#f3ecdc` text |
| primary (selected chip, main button) | navy `#001866` | ink `#1a1714` | cream `#f3ecdc` |
| sidebar slab | white | deep green `#1d563b` | `#0f2a1d` |
| highlight (active nav, current step, low stock) | — | saffron `#e0a12a` | `#e8b04a` |
| clay (orders tile, out of stock, danger) | red | terracotta `#a8401f` | `#f08a6b` |
| accent (focus, links, on-state) | bright blue `#2563eb` / `#0141ff` | green `#1d563b` | mint `#6cc79a` |
| AI actions | purple | no separate AI colour | |

Type: Kufam (headings, 800) and Alexandria (text, 400 to 800), both OFL, bundled with the app (no web fonts at run time).

Contrast: `contrast.py` 29 pairs per theme, 0 AA failures. Ink text on saffron is the one pairing not allowed in dark
mode, so saffron always carries `on-highlight`. Chart series are checked with the dataviz validator in both themes.
The original's colours are in `brand.json`; the sweep is clean.

## Logo brief

- Idea: the khatam, Zellige's eight-point star (two squares, one turned 45 degrees), with a round opening at its
  centre: the aperture of an observatory dome. Ornament and meaning in one shape.
- Mark type: symbol plus wordmark ("Marsad" / "مرصد" set in Kufam ExtraBold).
- In the app: saffron star, opening in the sidebar's green (`src/renderer/src/shell/Mark.tsx`). App icon: the same star
  with a 2px ink edge on a green tile framed by a thin saffron line (`build/icon.png`, 1024 px, no transparency).
- Must read at 16 px (favicon, taskbar): the star's eight points and the opening survive at that size; the frame may drop.
- Deliverables still to make: Windows `.ico` sizes 16-256, macOS `.icns`, social 1200x630 (electron-builder derives the
  first two from `build/icon.png`).
- Must not resemble the original's mark: theirs is a navy geometric knot; Marsad uses no knot or interlocking line work,
  no navy, no blue, no purple.

## Voice

Three words: **calm** (not sleepy), **exact** (not cold), **local** (Modern Standard Arabic an Egyptian reads easily, not dialect).

| do | don't |
| --- | --- |
| "3 left · alert at 5" | "Hurry! Stock is critically low!!" |
| "Amazon showed a robot check. Checks there are paused until 14:00." | "Error 503" |
| "Profit per unit" | "Your earnings potential" |
| "Check every claim before you publish." | "Our AI writes perfect listings" |
| name the exact field that is wrong | "Something went wrong" (only as a last resort) |

The ten most-seen strings, in this voice (Arabic and English in `src/renderer/src/i18n/`):
Get started · No orders yet / Import an orders report… · Running low · Price found / Blocked by site ·
Profit per unit · You lose money at this price · Product saved · Add a name in Arabic or English ·
Write listing · Back up. All written fresh; none follow the original's phrasing.
