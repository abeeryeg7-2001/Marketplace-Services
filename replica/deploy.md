# Deploy checklist: Marsad

Date: 2026-11-28  Version: 0.1.0  Go from user: delivered as files to the user; nothing published publicly.

This is a desktop app, so "deploy" means installers on the user's computer. Hosting, domain, DNS,
email, Stripe and OAuth steps do not apply (no server, no accounts, no payments).

## Preflight (all must pass)

- [x] e2e suite green: 24 / 24 (Electron 45 under Xvfb), unit 33 / 33
- [x] no open S1 or S2 bugs (`bugs.md`)
- [x] parity: all must-haves done (22 / 22), feature score 99.4
- [x] rebrand sweep clean (`sweep.py` exit 0)
- [ ] store listing (`listing.py`): not applicable, not shipping to app stores
- [x] production build passes, typecheck clean, `npm audit --omit=dev`: 0 vulnerabilities
- [x] privacy: README "Where your data goes" lists every outside party (Amazon and Noon product pages the user adds; Anthropic for the writer)
- [x] titles, window icon, app icon are Marsad's
- [x] packaged Linux app smoke-tested: launches, completes setup, main-process libraries load, production CSP active, no console errors

## Builds

| file | built here | tested here | notes |
| --- | --- | --- | --- |
| `Marsad-0.1.0-x86_64.AppImage` (Linux) | yes | yes (smoke) | |
| `Marsad-0.1.0-win-x64-portable.zip` (Windows) | yes | no | Wine crashes in the build sandbox, so the `.exe` keeps Electron's file icon (window/taskbar icon is set at runtime) and no NSIS installer could be made here |
| Windows NSIS installer | no | no | built on a real Windows runner by `.github/workflows/build.yml` |
| macOS DMG | no | no | needs a Mac: the workflow's macOS job or `npm run dist:mac` |

All builds are unsigned: SmartScreen (Windows) and Gatekeeper (macOS) will warn on first run until a code-signing
certificate is added.

## What to watch in the first week

- **Price watch on real pages**: use "Test the link" on one Amazon.eg and one Noon product page. If a price is wrong
  or missing, save that page and add it to `tests/fixtures/`.
- **Your real report files**: import one Amazon orders report and one Noon export; check the column-matching step.
- **Listing writer**: save your API key, Test key, write one listing.
- **Alerts**: low-stock thresholds per product; desktop notifications on your OS.
- **Backups**: take one from Settings → Your data and keep it somewhere safe.
