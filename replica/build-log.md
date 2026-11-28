# Build log

| screen | date | state | missing | harder than expected |
| --- | --- | --- | --- | --- |
| shell | 2026-11-28 | done | — | TypeScript 7 dropped `baseUrl`; Vite 8 needed for the React plugin |
| S03 first run | 2026-11-28 | done | — | — |
| S05 dashboard | 2026-11-28 | done | — | mixed currencies: totals per store and an orders chart instead of adding EGP to SAR |
| S06 products | 2026-11-28 | done | — | bidi: SKU/ASIN line needed one isolated LTR run; filter widths |
| S07 product editor | 2026-11-28 | done | — | keeping the own-price watch in step with the listing link |
| S09 orders | 2026-11-28 | done | — | Amazon reports put one item per row; orders are grouped by number |
| S24 import | 2026-11-28 | done | real Amazon/Noon export files not seen | column names differ by report: auto-match plus a manual mapping step |
| S16 price watch | 2026-11-28 | done | live-page verification | Amazon (503) and Noon (timeout) refused the build server; parsers tested on synthetic pages; history dialog crashed on close (fixed) |
| S17 calculator | 2026-11-28 | done | saving a calculation to a product | break-even with percentage fees needs a search, not a formula |
| S14 listing writer | 2026-11-28 | done | a live call with a real key | structured JSON output, refusal fallback, error mapping |
| S04 settings | 2026-11-28 | done | — | Linux keychain detection for the API key |
