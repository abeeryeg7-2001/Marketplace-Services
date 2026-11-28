# Test plan: Seller Desk

Build: see `git log`  Date: 2026-11-28  Env: Electron 45 under Xvfb, fresh data folder per test, demo data unless stated.
Automated cases run with `npm run e2e`. Every automated case also fails on any console error or uncaught page error,
and each main screen gets an axe scan (WCAG 2.1 A/AA, serious and critical findings fail).

Edge cases that do not apply to a single-user desktop app (second user's data, expired session, two tabs,
payments, mobile width) are listed once here and not repeated: there are no accounts, no payments, and the window
has a 1100 px minimum width.

| case | flow | type | steps | expected | auto | result |
| --- | --- | --- | --- | --- | --- | --- |
| F01-H1 | first run | happy | open app, keep Amazon Egypt + Noon Egypt and demo data, Get started | dashboard with both store cards, orders > 0 | e2e | |
| F01-E1 | first run | edge: language | switch to English on the setup screen | whole screen in English, `dir="ltr"` | e2e | |
| F01-N1 | first run | negative: no store | untick every store, Get started | "Choose at least one store", stays on setup | e2e | |
| F01-E2 | first run | edge: no demo | start without demo data | dashboard empty state with Import and Demo buttons | e2e | |
| F02-H1 | review performance | happy | change range to 90 days, pick one store chip | totals and cards change; only that store's card | e2e | |
| F02-E1 | review performance | edge: table view | switch the chart to Table | a table of days and values | e2e | |
| F02-E2 | review performance | edge: mixed currencies | add Amazon Saudi Arabia in Settings, open dashboard | "Totals mix currencies" note, orders chart | e2e | |
| F02-E3 | review performance | edge: keyboard only | Tab to the store chips, arrow keys, Enter | selection moves with arrows | e2e | |
| F03-H1 | import Amazon orders | happy | choose orders file (tab-separated) | columns matched, "4 new, 0 updated, 1 skipped" | e2e | |
| F03-E1 | import | edge: same file twice | import the same file again | "0 new, 4 updated", order count unchanged | e2e | |
| F03-E2 | import | edge: inventory creates products | import listings report with a new SKU | product created with that stock | e2e | |
| F03-N1 | import | negative: required column missing | unset Order number | Import button disabled, warning shown | e2e | |
| F03-E3 | import | edge: Arabic header names, Excel | import an .xlsx with Arabic headers | columns matched | unit (parse) | |
| F04-H1 | find and fix a product | happy | search by ASIN, open, change quantity, save | saved toast, list shows new quantity | e2e | |
| F04-N1 | product | negative: validation | new product with no name, duplicate SKU, Noon link on Amazon store | three field errors, nothing saved | e2e | |
| F04-E1 | product | edge: very long name, emoji, Arabic + English | 300-char mixed name with emoji | saves, list truncates with full title on hover | e2e | |
| F04-E2 | product | edge: quantity to 0 | set a listing to 0 | out-of-stock alert appears in Alerts | e2e | |
| F04-E3 | product | edge: delete | delete from the list, confirm | product gone, orders kept | e2e | |
| F04-E4 | product | edge: double click on Save | click Save twice quickly | one product, no duplicate-SKU error | e2e | |
| F05-H1 | write a listing | happy | facts in, Write listing | AR + EN drafts with counters | manual (needs the user's API key) | |
| F05-N1 | writer | negative: no key | open writer without a key | warning banner, Write disabled | e2e | |
| F05-N2 | writer | negative: malformed key | save "abc" as the key | "did not accept the API key" | e2e | |
| F05-E1 | writer | edge: refusal, cut-off, bad JSON, SDK errors | — | clear messages | unit (writer) | |
| F06-H1 | check profit | happy | choose product, Amazon Egypt | fees, profit, margin, break-even match hand maths | e2e + unit | |
| F06-N1 | calculator | negative: letters in price | type "abc" | field error, no result | e2e | |
| F06-E1 | calculator | edge: price below cost | price under break-even | loss banner, profit in red | e2e | |
| F07-H1 | track competitor prices | happy | add a competitor page, Check all now | price found, undercut alert | e2e (fixture page) | |
| F07-N1 | prices | negative: unsupported link | add amazon.com or a random site | "Only Amazon and Noon product pages" | e2e | |
| F07-N2 | prices | negative: same page twice | add the same link again | "already watched" | e2e | |
| F07-E1 | prices | edge: robot check | site answers 503 | status "Blocked by site", site paused banner, no further requests | e2e (fixture) + unit | |
| F07-E2 | prices | edge: real pages | Test the link on a real Amazon.eg and Noon page | price or a clear reason | manual (user's computer) | |
| F08-H1 | work through orders | happy | filter Cancelled, open an order with Enter, Esc closes | only cancelled rows; drawer shows items | e2e | |
| F08-E1 | orders | edge: no orders in range | Today with demo data at night / custom empty range | empty state | e2e | |
| X-H1 | backup and reset | happy | Back up to a file, Reset everything | file exists; dashboard empty state | e2e | |
| X-E1 | theme | edge: dark mode | toggle theme | `data-theme="dark"`, contrast checked by tokens | e2e | |
| X-E2 | time zones | edge | orders stored UTC, shown local; day buckets local | — | unit (dates, dashboard) | |
| X-E3 | screen reader labels | edge | axe scan on every screen | no serious/critical findings | e2e | |
