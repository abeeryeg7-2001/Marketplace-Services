# Bugs

Every bug below was reproduced. Open S1: **0**. Open S2: **0**.
Run: 33 unit tests + 24 end-to-end tests (Electron 45 under Xvfb), all passing, twice in a row.

| ID | severity | title | status |
| --- | --- | --- | --- |
| BUG-001 | S2 | Closing price history blanks the whole app | fixed in 56ad5f0 |
| BUG-002 | S2 | Enter on an order row opens and immediately closes the drawer | fixed in a7a595a |
| BUG-003 | S3 | Amazon `AMAZON_EU` fulfilment channel imported as "you ship" | fixed in 4e7c296 |
| BUG-004 | S3 | Delete button text unreadable in dark mode (2.3:1) | fixed in c6fdd57 |
| BUG-005 | S3 | Filter selects ignore their width; price watch header overflows | fixed in 56ad5f0 |
| BUG-006 | S3 | Price watch table scrolls sideways at 1440 px | fixed in 56ad5f0 |
| BUG-007 | S4 | Chart end labels overlap when two lines end close together | fixed in 4e7c296 |
| BUG-008 | S4 | "-12%" loses its sign position inside Arabic text | fixed in 4e7c296 |
| BUG-009 | S4 | SKU / ASIN line jumbles its separators in Arabic | fixed in 56ad5f0 |
| BUG-010 | S4 | Stray scrollbar on the tab bar | fixed in 56ad5f0 |
| BUG-011 | S4 | Select boxes painted grey as if read-only | fixed in c6fdd57 |

### BUG-001: Closing price history blanks the whole app

- Severity: S2
- Flow / case: F07 / F07-H1
- Screen: S16
- Build: 4e7c296  Browser / device: Electron 45, 1440px

Steps
1. Price watch, open "Price history" on any row
2. Press Escape

Expected: the dialog closes, the page stays.
Actual: white screen; `pageerror: Cannot read properties of undefined (reading 'id')`. The history for the old product was still in memory while the list of pages had already emptied.
Evidence: console error in the screenshot run; test F07-H1 now opens and closes the history, then navigates.
Fix: guard the stale data; an error boundary per screen so one broken screen can never blank the app.
Status: fixed in 56ad5f0

### BUG-002: Enter on an order row opens and immediately closes the drawer

- Severity: S2 (keyboard-only users could not open an order)
- Flow / case: F08 / F08-H1
- Screen: S09

Steps
1. Orders, Tab to a row
2. Press Enter

Expected: the order drawer opens.
Actual: it opens, focus moves to its Close button, and the same Enter activates Close.
Evidence: test F08-H1 failed; `document.querySelectorAll('dialog')` all `open: false` after Enter.
Fix: the row handles Enter and Space and stops the default action.
Status: fixed in a7a595a

### BUG-003: Amazon `AMAZON_EU` fulfilment channel imported as "you ship"

- Severity: S3
- Flow / case: F03 / F03-E2
- Steps: import an Amazon listings report with `fulfillment-channel = AMAZON_EU`
- Expected: FBA. Actual: FBM (the pattern's word boundary does not match before `_`).
- Evidence: unit test "creates products from an inventory report" failed; passes now.
- Status: fixed in 4e7c296

### BUG-004: Delete button text unreadable in dark mode

- Severity: S3
- Steps: dark theme, any Delete button
- Expected: AA contrast. Actual: white on #f28b82, about 2.3:1.
- Fix: new `on-danger` token, checked by `contrast.py` (6.57:1 light, 7.62:1 dark).
- Status: fixed in c6fdd57

### BUG-005 to BUG-011 (layout and bidi)

Found by reviewing screenshots of every screen in Arabic, English and dark mode
(`replica/clone-screens/`). Each fixed and re-screenshotted:
filter widths (`w-full` beat the width passed in), the price watch table's width,
chart label collisions, Unicode isolates around signed percentages, one isolated LTR run
for SKU / ASIN, `overflow-y-hidden` on the tab bar, and `:read-only` matching `<select>`.

## To check (not reproduced, cannot be from the build server)

- **Real Amazon and Noon product pages.** Both sites refused this server (Amazon HTTP 503, Noon timeout), so the
  price reader is tested only on synthetic pages built from the sites' published structure. Use "Test the link"
  on your computer with one Amazon.eg and one Noon page.
- **Real report files.** Imports are tested on files shaped like Amazon's orders and listings reports and a Noon
  export. A real file may use other column names; the mapping step lets you match them, and nothing is
  imported until you press Import.
- **The listing writer with a real API key.** The request shape, structured output, refusal fallback and every error
  path are unit-tested against a fake client; no live call was made.
- **Windows specifics.** Keychain (DPAPI) for the API key, desktop notifications, and the installer itself, on a real
  Windows machine.
- **Flaky price tests (F07-N1, F07-E1): cause found and fixed.** While the price list was still empty and reloading,
  there were two "Watch a page" buttons and the test's selector matched both; one test also relied on the order of
  two never-checked pages, which was not fixed. The test now targets the header button and the app checks pages
  oldest first (stable order). Since then: 3 full runs of 24 / 24 and the price specs 18 / 18 repeated.
