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

## Palette: Thuraya

Chosen 2026-11-28 after Zellige, when the brief became "modern, luxurious, futuristic, eye-catching": an observatory at
night. Built with 21st.dev: the THURAY Gold Void theme (void + luxury gold, by suliin) is the starting palette, and the
Constellation Field component (mengto) gave the pale gold and ice blue. Still nothing like the original's icy blue,
navy and purple: the dark is near-black, the voltage colour is gold, and there is no purple anywhere.

| role | original (measured) | Marsad light (ivory) | Marsad dark (night, the signature) |
| --- | --- | --- | --- |
| page background | icy blue `#edf2fe` | ivory `#f5f3ec` | void `#05060b` |
| panels | white | white glass | `#0c0f1a` glass |
| text | — | ink `#0e1222` | star-white `#f2f4fb` |
| primary (main button, selected tab) | navy `#001866` | ink with gold text `#f0d48a` | pale gold `#e6c879`, ink text |
| sidebar | white | ink `#0e1222` | `#0a0d17` |
| gold (rims, glows, focus, gold text) | — | `#7d5b0c` text / `#f0d48a` light | `#e6c879` |
| accent (links, info) | bright blue `#2563eb` / `#0141ff` | sapphire `#1d5fd6` | ice `#7fc4ff` |
| AI actions | purple | no separate AI colour | |

Type: Readex Pro for the interface (Arabic + Latin), Instrument Serif and Amiri for page titles. All OFL and bundled.

Contrast: `contrast.py` 32 pairs per theme, 0 AA failures (gold text uses the darker `gold` token on ivory). Chart
series pass the dataviz validator in both themes. The sweep is clean.

## Logo brief

- Idea: an observatory aperture (an open gold ring, like a dome's shutter) holding the one bright star it is pointed at,
  with a small companion star in the opening: Marsad (observatory) watching Thuraya (the Pleiades).
- Mark type: symbol plus wordmark ("Marsad" in Instrument Serif / "مرصد" in Amiri).
- In the app: gold mark with a soft bloom (`src/renderer/src/shell/Mark.tsx`). App icon: the mark on a night tile with a
  gold bloom and a few faint stars (`build/icon.png`, 1024 px, no transparency).
- Must read at 16 px: the ring and the four-point star survive; the companion star and the background stars may drop.
- Deliverables still to make: Windows `.ico` sizes 16-256, macOS `.icns`, social 1200x630 (electron-builder derives the
  first two from `build/icon.png`).
- Must not resemble the original's mark: theirs is a navy geometric knot; Marsad uses no knot or interlocking forms,
  no navy, no blue, no purple in the mark.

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
