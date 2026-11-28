## Parity: 88.2 / 100

features 99.4  (29 counted, must-haves 22 of 22 done)
layout   43.4  (2 screens compared)

## By area, weakest first
- pricing                       91.7  (3 features)
- onboarding                   100.0  (1 features)
- dashboard                    100.0  (6 features)
- import                       100.0  (2 features)
- products                     100.0  (7 features)
- orders                       100.0  (2 features)
- inventory                    100.0  (2 features)
- tools                        100.0  (1 features)
- ai                           100.0  (2 features)
- app                          100.0  (2 features)
- reports                      100.0  (1 features)

## Missing, in build order
- [could] pricing: Buy Box and competing offers detail, partial  (partial at best from page HTML; reads the buy-box price only, not the list of competing offers)

## Left out on purpose (not scored)
- Trendyol Jumia Namshi and Kenz: user scoped v1 to Amazon and Noon
- Live API sync with Amazon SP-API and Noon: needs seller developer registration and approval; v1 uses report files and page price checks
- Publish listings directly to marketplaces: needs marketplace API approval
- Check selling restrictions for an ASIN: needs SP-API
- Finance and settlement reports: needs API access; settlement file import could come later
- AI product image generator: not chosen for v1
- AI seller assistant chat: not chosen for v1
- QR and barcode generator: not chosen for v1
- Tax report checker: not chosen for v1
- Sales opportunities: their research data
- Plans credits and billing: own stores only: no billing
- Account management services: a human service not software
- Supplier marketplace: their partner network
- Book an expert or training or sell with us: their team's services
- Team members and roles: single-user desktop app

## Yours, not in the original (not scored)
- Demo data to explore before importing
- Column mapping preview for imports
- Low-stock thresholds with alerts and desktop notification
- Live price check of own listings from the public product page
- Editable fee profiles per marketplace and category
- Save a calculation to a product
- Character limit checks per marketplace
- API key stored encrypted on the computer
- Backup and restore of local data

## Screens
- replica/diffs/clone-S05.png               41.7
- replica/diffs/clone-S06-content.png       45.0

## Layout, read honestly

Both reference images are marketing pictures, not plain screenshots: the dashboard is a composite with floating
decorations around a smaller app frame (cropped to the frame for this diff), and the products image is an
Amazon-only table with product photos and no sidebar. The clone keeps the same structure (title and actions at
the top, filters, four stat tiles, one card per store with status pills, then detail) and deliberately does not copy
the look: own palette, own type, no marketplace logos. A layout score in the 40s is expected here and is not a
target. The feature score is the number that matters.

## Behaviour differences

| flow | original does | clone does | fix or keep |
| --- | --- | --- | --- |
| F01 set up | account with email, choose country, grant Amazon access in Seller Central (about 8 clicks plus consent) | pick stores, one click, no account | keep: fewer steps, nothing leaves the computer |
| F02 review | dashboard over connected stores, synced by API | same view over imported reports | keep; live sync needs SP-API registration (next steps) |
| F03 import | "upload Noon files" button | Amazon and Noon reports, CSV/TSV/XLSX, column check before import, re-import never duplicates | keep |
| F04 fix a product | edits go to Amazon | edits stay local | keep until SP-API: publishing needs Amazon's approval |
| F05 write a listing | uses plan credits; can publish | AR + EN in one go, translate, character/byte counters, drafts; uses the user's own Anthropic key; no publish | keep |
| F06 profit | fee tables built in | fee profiles the user fills in from their fee schedule | keep: the user's numbers are more current than any built-in table |
| F07 competitor prices | runs on their servers | runs on the user's computer, one page every 15-25 s, stops when a site blocks it | keep; real-page checks still to confirm on the user's computer |
| F08 orders | orders with fulfilment and status | same, with keyboard access and a detail drawer | keep |
| everything | in the cloud, team accounts | on one computer, backup/restore | keep (desktop by request) |

## Verdict

**Shippable** for the user's own stores: all 22 must-haves done, feature score 99.4, no open S1 or S2 bugs
(`replica/bugs.md`). Not "better than the original" by the skill's definition, because replica-entrepreneur was not
run: this is a tool for the user's own stores, not a product to sell, so a positioning angle is not needed.

## Top five to build next

1. Amazon SP-API connector (orders, inventory, pricing) once the user registers as a developer: removes manual imports and the HTML price reading for their own listings.
2. Noon partner API connector, same idea.
3. Save a calculation to a product (the one should-have left).
4. Competing offers and Buy Box owner, not just the buy-box price (with SP-API Product Pricing).
5. QR and barcode labels for SKUs (skipped for v1 by choice; small).
