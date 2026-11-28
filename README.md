# Marsad · مرصد

A desktop dashboard for your own **Amazon** and **Noon** stores (Egypt, Saudi Arabia, UAE), in Arabic and English.
Everything is stored on your computer.

- **Dashboard**: sales, orders, average order, active products per store; sales by day; running-low stock; best sellers.
- **Products**: one product, its listing on every store (ASIN / Noon SKU, price, quantity, who ships, status).
- **Orders**: filter by store, status, shipping and date; open any order for its items.
- **Import reports**: Amazon orders, listings and FBA inventory reports, Noon exports (CSV, TXT, XLSX). Re-importing a file updates rows and never duplicates them.
- **Price watch**: reads the price shown on public Amazon and Noon product pages, yours and your competitors', with history and undercut alerts.
- **Profit calculator**: fees (with VAT on fees), your costs, profit, margin, return on cost, break-even price.
- **Listing writer**: titles, bullets, descriptions and search terms in Arabic and English with your own Anthropic API key.
- **Alerts**: low stock, out of stock, a cheaper competitor, a site that blocked price checks; desktop notifications.

## Install

- **Windows**: unzip `Marsad-<version>-win-x64-portable.zip` anywhere and run `Marsad.exe`. The builds are not code-signed yet, so Windows SmartScreen may warn on first run ("More info" → "Run anyway"). For a proper installer with Start-menu shortcut, run the GitHub Actions workflow (below).
- **Linux**: `chmod +x Marsad-<version>-x86_64.AppImage` and run it.
- **macOS**: build it with the workflow or `npm run dist:mac` on a Mac.

## Build from source

Needs Node 22.

```bash
npm ci
npm run dev          # run with live reload
npm test             # unit tests
npm run build && npm run e2e   # end-to-end tests (Linux needs xvfb-run)
npm run dist:win     # Windows installer: run this on Windows
npm run dist:linux
npm run dist:mac     # on a Mac
```

`.github/workflows/build.yml` builds all three on GitHub's machines: Actions → Build installers → Run workflow.

## Where your data goes

- All products, orders, prices and settings live in one SQLite file in your user data folder (shown in Settings → Your data). Back it up from the same screen.
- **Price watch** loads the public product pages you add, from your computer, one page every 15–25 seconds. If a site shows a robot check, checks to that site pause (2 hours, doubling up to 24) and the app never tries to get around it. Amazon's and Noon's terms of use do not allow automated reading of their pages: using this feature is your decision. Amazon's official alternative is the Selling Partner API.
- **Listing writer** sends the product facts you type to Anthropic's API with your key. The key is encrypted with your system keychain (Windows DPAPI, macOS Keychain, Linux libsecret) and is never stored in plain text.
- Nothing else leaves your computer. No accounts, no analytics.

## Project notes

Built with the Replica skill pack: `replica/` holds the recon map, feature matrix, architecture, design tokens, test plan, bug log, parity report and brand notes.
