# Architecture: Seller Desk (working name) — a desktop rebuild of Connecto's core features

Installed desktop app for the user's own Amazon and Noon stores. Everything
runs and is stored on the user's computer. The network is used for only two
things: reading public product pages for prices, and the AI writer (Anthropic
API, user's own key).

## Stack

| layer | choice | why |
| --- | --- | --- |
| shell | Electron 45 | installs on Windows, macOS and Linux from one codebase; its Chromium network stack fetches pages like a normal browser |
| build | electron-vite 6 + Vite 8 | one config for main, preload and renderer; fast dev reload |
| UI | React 19 + TypeScript | widely known, easy to hand over |
| styling | Tailwind 3.4 on design tokens (CSS variables), logical properties (`ms-`, `pe-`, `start-`) | right-to-left and left-to-right from the same classes |
| database | SQLite via `node:sqlite` (built into Electron's Node 24) | a real file, WAL journaling, no native module to compile per platform |
| data access | hand-written SQL in one repository module | 11 tables; an ORM would add more than it saves |
| HTML parsing | cheerio | robust selectors and JSON-LD reading in the main process |
| report files | papaparse (CSV/TSV), read-excel-file (XLSX) | Amazon reports are tab-separated text; Noon exports are CSV or XLSX |
| charts | Recharts | sales over time, price history |
| AI | @anthropic-ai/sdk in the main process | key never reaches the renderer |
| secrets | Electron `safeStorage` | OS keychain (Windows DPAPI, macOS Keychain, Linux libsecret) |
| tests | Vitest (core logic), Playwright `_electron` under Xvfb (flows) | |
| packaging | electron-builder: NSIS installer (Windows x64), AppImage (Linux), DMG (built on a Mac) | |

No accounts, no server, no payments, no email: one user on one computer.

## Process layout

```
main process (Node)                         renderer (React)
  db/        schema + repository  <--IPC-->   pages/  S03 S04 S05 S06 S07 S09 S14 S16 S17 S24
  prices/    fetcher, parsers, scheduler        ui/     primitives from replica-design
  imports/   CSV/XLSX readers, mappers          i18n/   ar + en dictionaries, dir switch
  ai/        listing writer                     lib/    money, dates, calculator (pure)
  alerts/    evaluate + notify
preload: contextBridge exposes window.api (typed, no Node in the renderer)
```

Renderer: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
strict CSP, no remote content loaded into windows.

## Schema

Tables: 11 (+ meta). See `src/main/db/001_init.sql` (the first migration). Access rules: single local user;
the data file lives in Electron's `userData` folder and is protected by OS file
permissions. All money is integer minor units with a currency column. All times
are UTC ISO strings; the UI shows Cairo/Riyadh/Dubai local time per store.

Hard constraints in the database, not the UI:
- `orders (store_id, external_order_id)` unique: re-importing a report updates rows, never duplicates them
- `listings (product_id, store_id)` unique: one listing per product per store
- `listings (store_id, external_id)` unique when set: one ASIN / Noon SKU maps to one product
- `watches.url` unique: a page is checked once however many times it is added
- `alerts.dedupe_key` unique: the same condition alerts once until it clears

## API (IPC, `window.api.<area>.<call>`)

| call | does | input | output | flow |
| --- | --- | --- | --- | --- |
| `app.info` | version, data folder, first-run flag | — | info | F01 |
| `settings.get / set` | language, default store, thresholds, schedule, model | key, value | value | F01 |
| `setup.complete` | create stores and fee profiles, optionally demo data | countries, marketplaces, demo | ok | F01 |
| `dashboard.summary` | totals, per-store cards, status counts, daily series, low stock | from, to, storeIds | summary | F02 |
| `products.list` | search by SKU/ASIN/name, filter by store, status, stock | q, storeId, status, stock, page | rows, total | F04 |
| `products.stats` | total, active, with issues, out of stock | storeId | counts | F04 |
| `products.get / save / remove` | product with its listings and watches | id / product | product | F04 |
| `orders.list / get` | filter by store, status, fulfilment, date | filters, page | rows, total / order | F08 |
| `imports.pick` | open a file, sniff columns, guess mapping, preview rows | storeId, kind | preview | F03 |
| `imports.run` | upsert orders or inventory from the file | path, storeId, kind, mapping | counts | F03 |
| `imports.recent` | last imports per store | — | rows | F03 |
| `prices.watches` | all watches with last result | productId? | rows | F07 |
| `prices.addWatch / removeWatch` | add own or competitor URL | url, productId, kind | watch | F07 |
| `prices.check` | check now (one or all), queued and rate-limited | watchId? | queued count | F07 |
| `prices.history` | price points for a watch | watchId, days | points | F07 |
| `fees.list / save` | fee profiles per store | storeId / profile | rows | F06 |
| `ai.status / setKey / clearKey / testKey` | API key state (never the key itself) | key | state | F05 |
| `ai.write` | listing in AR and/or EN for one marketplace | facts, marketplace, langs | drafts | F05 |
| `ai.translate` | translate a draft | draft, to | draft | F05 |
| `drafts.list / save` | saved AI drafts per product | productId | rows | F05 |
| `alerts.list / markRead / markAllRead` | low stock, undercuts, blocked pages | unreadOnly | rows | — |
| `data.backup / restore / loadDemo / reset` | copy the database file out and back | — | ok | — |

Events main → renderer: `prices:progress`, `prices:done`, `alerts:new`, `data:changed`.

Calculator math lives in the renderer as a pure function (`lib/profit.ts`),
reading fee profiles through `fees.list`.

Background jobs in the main process:
- **price checks**: off by default; every 6, 12 or 24 h when on. One queue,
  one request at a time per host, 15–25 s apart. A robot-check page or HTTP
  503/429 marks the watch `blocked` and pauses that host for 2 h, doubling to
  24 h. Never retries around a block, never solves captchas, never rotates
  identities.
- **alerts**: evaluated after any import, product save or price check;
  desktop notification for new ones.
- **database**: WAL checkpoint on quit.

## The parts that bite

- **Marketplace HTML**: layouts change and vary by country and A/B test. Parsers
  try structured data first (JSON-LD, embedded state), then known selectors,
  then meta tags, and say "no price found" instead of guessing. Fixtures from
  real pages in `tests/fixtures/` keep them honest.
- **Being blocked**: Amazon in particular serves robot-check pages to automated
  requests. The app reports it plainly and backs off. The official alternative
  (SP-API Product Pricing) is noted in Settings.
- **Number formats**: Arabic-Indic digits, `٬` and `٫` separators, `ج.م.`,
  `EGP`, `SAR`, `ر.س`, `AED`, `د.إ`; list price vs deal price on the same page.
- **Report columns** differ by marketplace and change over time: auto-detect by
  header names in English and Arabic, show a preview, let the user fix the mapping.
- **Time zones**: report dates come in mixed formats and zones; store UTC, show
  local per store. Egypt observes daylight saving again since 2023.
- **Idempotency**: imports upsert on unique keys; importing the same file twice
  changes nothing.
- **Bidirectional text**: English product titles inside the Arabic UI; user
  content renders with `dir="auto"`; numbers use Latin digits in both languages.
- **Secrets**: the API key is encrypted with `safeStorage`; if the OS has no
  keychain (some Linux desktops), the app says so and does not store it in plain text.
- **Windows build from Linux**: unsigned NSIS installer; SmartScreen will warn
  on first run until the app is code-signed.
- **Data safety**: everything is local, so backup/restore is a must-have, not a nicety.

## Build order

1. **Vertical slice** — shell, IPC, database, demo data, dashboard summary.
   Screens S05. Tables stores, products, listings, orders, order_items. Calls
   `setup.complete`, `dashboard.summary`.
2. **Must-haves**
   - Products and inventory: S06, S07 — `products.*`, listings
   - Orders: S09 — `orders.*`
   - Import: S24 — `imports.*`, imports table
   - First run and settings: S03, S04 — `settings.*`, `setup.complete`, `data.*`
   - Prices: S16 — `prices.*`, watches, price_points, scheduler
   - Calculator: S17 — `fees.*`, `lib/profit.ts`
   - AI writer: S14 — `ai.*`, `drafts.*`
   - Alerts: low stock, out of stock, undercut — `alerts.*`, notifications
3. **Should-haves** — sales chart, column-mapping preview, editable fee
   profiles, backup/restore, translate, character limits, order detail.
4. **Could-haves** — sales log, save a calculation to a product, Buy Box detail.
5. **Fixes from replica-entrepreneur** — not run: the app is for the user's own stores.

Clone screen IDs keep the recon's numbers where they map: S03 first run,
S04 settings, S05 dashboard, S06 products, S07 product editor, S09 orders,
S14 AI writer, S16 prices, S17 calculator; new: S24 import.
