# Price-page fixtures

These pages are **synthetic**. They follow the structure Amazon and Noon product pages
publish (Amazon's embedded buy-box price JSON and `a-price` elements; Noon's
`__NEXT_DATA__` and JSON-LD), but they are written by hand. Real pages could not be
fetched from the build server: both sites turned it away (Amazon 503, Noon timeout).

When the app's "Test the link" button reads a real page on your computer and the
result looks wrong, save that page (Ctrl+S, HTML only) here, add a test, and fix the parser.
