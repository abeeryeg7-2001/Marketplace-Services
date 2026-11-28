# Recon map: Connecto (web app, Arabic-first)

Scope: the seller dashboard core — products, inventory, orders, sales overview —
for **Amazon and Noon only**, plus three tools: profit and fee calculator, AI
listing writer, low-stock alerts. Added at the user's request: live price checks
read from public product pages (own listings and competitors).
Platform of the clone: **installed desktop app** (Windows first; macOS/Linux from
the same code). Data stays on the user's computer. No accounts, no billing.
For: the user's own stores (Egypt first; Saudi Arabia and UAE as options).
Date: 2026-11-28

## Sources

All public pages, read once each at human pace. No account was used.
The terms (read 2026-11-28) have no clause against building a competing product;
they ask users to act lawfully and not access other people's accounts.

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | marketing home | https://connecto-me.com/ | positioning, tool list, FAQ, "2000+ sellers" |
| 2 | platform page | https://connecto-me.com/service/platform/ | every tool with a one-line job, 5-step "how it works" |
| 3 | pricing | https://connecto-me.com/pricing/ | $25 / $50 a month plans, credit points per tool, 3-day trial with 20 points |
| 4 | Amazon sellers page | https://connecto-me.com/amazon-sellers/ | product, inventory, orders, pricing/Buy Box, finance areas; connect steps |
| 5 | supported marketplaces | https://connecto-me.com/supported-marketplaces/ | Amazon, Noon, Jumia, Trendyol, Namshi, Kenz; EG, SA, AE, TR |
| 6 | terms | https://connecto-me.com/terms/ | checked for competing-use / scraping clauses: none |
| 7 | screenshot: dashboard | marketing image on page 1 | saved as `screens/S05-dashboard.png` |
| 8 | screenshot: Amazon products | marketing image on page 4 | saved as `screens/S06-products.png` |
| 9 | screenshot: Studio flow | marketing image on page 2 | saved as `screens/S12-studio.png` |

Not available: the logged-in app (needs an account), changelog, public API docs,
store listings. Screens below the dashboard and products list are inferred from
the marketing copy and marked so.

## Core loop

A seller links their marketplace stores and sees sales, orders, stock and
products for all of them in one dashboard, then uses tools to price, write and
fix listings.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Marketing site | connecto-me.com | sell the product | hero, tool grid, FAQ | — (out of scope) |
| S02 | Sign up / log in | platform…/signup, /login | email account | form | inferred |
| S03 | Choose country | after sign up | set market & currency | radio cards | inferred from "choose your country" |
| S04 | Marketplace settings | settings → marketplaces | connect Amazon via Seller Central consent, pick market | marketplace cards, connect button | inferred |
| S05 | Dashboard | sidebar → overview | performance across stores | page title + subtitle, date range picker ("last 7 days"), "upload Noon files" button, refresh; tabs: overview, sales, inventory, seller performance, payments; marketplace filter chips (All + one per marketplace); summary card (total sales, orders, avg order value, products); one card per marketplace (orders, sales, product count, AOV, status pills shipped/pending/cancelled) | filled (screenshot) |
| S06 | Products (Amazon) | sidebar → Amazon | find and fix listings | 4 stat cards (total, active, with issues, out of stock), ASIN restriction checker, search by SKU or ASIN + filter + refresh, product rows (thumb, title, ASIN, SKU, price, qty, status pill active / has errors, issue count, actions: AI rewrite, add image, view, edit, delete, expand) | filled (screenshot) |
| S07 | Create / update product | products → new / edit | prepare data, images, price, qty, fulfilment; submit feed | form, feed result | inferred |
| S08 | Inventory | dashboard tab / Amazon | qty per SKU, FBA stock | table | inferred |
| S09 | Orders | Amazon → orders | review and sort by status, date, fulfilment | table, filters, order detail | inferred |
| S10 | Pricing & Buy Box | Amazon → pricing | own price vs competing offers, Buy Box | table | inferred |
| S11 | Finance & reports | Amazon → reports | Amazon financial data, report requests | list | inferred |
| S12 | Studio | AI tools | images → AR/EN details (translate, copy) → pick marketplace → publish | 4-step cards | marketing image |
| S13 | Image generator (Alpha) | AI tools | product photos | — | inferred |
| S14 | Content writer (Leo) | AI tools | SEO title, description, bullets, keywords | — | inferred |
| S15 | Assistant (Emma) | AI tools | Q&A chat for sellers | chat | inferred |
| S16 | Competitor prices (Bakam) | tools | track competitor prices and changes | — | inferred |
| S17 | Profit calculator (Ehsebly) | sidebar → price calculator | fees, shipping, net profit before listing | form, result | inferred |
| S18 | Sales opportunities | tools | product ideas | — | inferred |
| S19 | QR / barcode generator | tools | codes for products | — | inferred |
| S20 | Tax checker | tools | tax calculations | — | inferred |
| S21 | Plan & credits | account | points per tool, upgrade | — | inferred |
| S22 | Services (book expert, training, sell with us, suppliers) | tools | human services | — | inferred |
| S23 | Sales log | sidebar | list of sales | table | inferred |

Sidebar seen on S05: home, overview, Marketplaces (one expandable entry each),
AI tools (image creator, content creator), Product & pricing (price calculator,
sales log), language switch (عربي / English), log out.

## Flows

```
F01 Seller sets up and links a store
    S02 sign up -> S03 choose country -> S04 marketplace settings -> Seller Central consent -> S05 dashboard
    happy path clicks: ~8 (plus Amazon consent)
    edge: consent denied, wrong market, no data yet (empty dashboard)

F02 Seller reviews performance
    S05 -> pick date range -> pick marketplace chip -> switch tab
    happy path clicks: 3
    edge: no orders in range, a marketplace with zero sales (card shows 0s)

F03 Seller imports Noon files
    S05 "upload Noon files" -> choose file -> processed -> S05 updated
    happy path clicks: 3
    edge: wrong file, duplicate upload, unknown columns

F04 Seller finds and fixes a product
    S06 -> search SKU/ASIN -> see status/issues -> S07 edit price/qty -> save
    happy path clicks: 4
    edge: no results, product with issues, out of stock

F05 Seller writes a listing with AI
    S12/S14 -> enter product facts -> generate AR + EN -> copy or translate -> (publish)
    happy path clicks: 4
    edge: missing facts, over character limits, no credits

F06 Seller checks profit before listing
    S17 -> price, cost, marketplace fees, shipping -> net profit, margin
    happy path clicks: 1 + inputs
    edge: negative margin, zero price

F07 Seller tracks competitor prices
    S16 -> add competitor product -> see current price and changes over time
    edge: page unavailable, price missing, out of stock

F08 Seller works through orders
    S09 -> filter status / date / fulfilment -> order detail
    edge: cancelled, returned, no orders
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Sidebar nav | section heading, item, expandable item | default, active, hover | all |
| Page header | title + subtitle + actions | — | all |
| Button | primary (dark), accent, outline, ghost, icon | default, hover, disabled, loading | all |
| Stat card | number + label (+ icon) | filled, zero | S05, S06 |
| Marketplace card | logo, 4 metrics, status pills | filled, zero | S05 |
| Status pill | success (shipped/active), warning (pending), danger (cancelled/errors) | — | S05, S06, S09 |
| Filter chips | all + per marketplace | selected | S05 |
| Tabs | icon + label | active | S05 |
| Date range picker | presets | open, closed | S05 |
| Search bar | input + search button + filter + refresh | empty, typing | S06 |
| Product row | thumb, title, IDs, price, qty, status, actions | normal, with issues | S06 |
| Upload button / file drop | — | idle, processing, done, error | S05 |
| Language switch | AR / EN | — | sidebar |

## Inferred data model

```
Store        marketplace (amazon|noon|…), country (EG|SA|AE|TR), status, connected_at
             evidence: S04 copy "choose your country", "open marketplace settings, choose Amazon"
             confidence: high

Product      sku, asin (Amazon), title, images, status (active|has errors|inactive),
             issues (list), price, quantity, fulfilment (FBA|FBM / FBN)
             evidence: S06 rows, Amazon page "search by SKU or ASIN, status, issues, restrictions"
             confidence: high

Order        marketplace, order_id, date, status (shipped|pending|cancelled|returned),
             fulfilment channel, total, items, buyer (when allowed)
             evidence: S05 pills, Amazon page "sort by status, date, fulfilment method"
             confidence: high

Inventory    sku, quantity, FBA quantity          evidence: Amazon page   confidence: high
Offer/price  asin, own price, competing offers, buy box   evidence: Amazon page   confidence: medium
CompetitorTrack  product, competitor, price history       evidence: Bakam copy   confidence: guess
Credits      plan, points, per-tool costs                 evidence: pricing   confidence: high
```

Relationships: Store 1-n Product, Store 1-n Order, Order 1-n OrderItem,
Product 1-n CompetitorTrack.

For the clone: one master Product (own SKU, names AR/EN, cost) with one Listing
per marketplace+country (ASIN or Noon SKU, URL, price, qty, status), because the
user sells the same goods on both marketplaces.

## Feature matrix

See `features.csv`. Must: 25, should: 10, could: 3, skip: 15.

## Out of scope (cannot or should not be cloned)

- Their human services: account management, booking experts, training, "sell with us"
- Their supplier network and sales-opportunity data
- Credits, plans and billing (the clone is for the user's own stores)
- Live API sync and direct publishing: needs Amazon SP-API developer
  registration and Noon partner access with the user's own credentials
- Trendyol, Jumia, Namshi, Kenz: the user scoped v1 to Amazon and Noon
- Image generator, chat assistant, QR/barcode, tax checker: not chosen for v1

## Size

Screens 9 (clone), flows 7, entities 7. Hard parts: right-to-left layout in two
languages, reading prices from marketplace HTML that changes and may block
automated requests, importing report files whose columns differ by marketplace,
a desktop installer for Windows built from Linux. Size: **M**.
