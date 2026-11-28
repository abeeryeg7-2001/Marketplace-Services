// English strings. Source of truth for keys; ar.ts must have the same shape.
export const en = {
  app: { name: 'Marsad', short: 'Amazon · Noon', tagline: 'Your Amazon and Noon stores, watched from one desk' },
  common: {
    save: 'Save', saving: 'Saving…', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', add: 'Add', close: 'Close',
    search: 'Search', clear: 'Clear', refresh: 'Refresh', loading: 'Loading…', retry: 'Try again', back: 'Back',
    next: 'Next', confirm: 'Confirm', copy: 'Copy', copied: 'Copied', all: 'All', optional: 'optional',
    notSet: 'Not set', open: 'Open', view: 'View', table: 'Table', chart: 'Chart', yes: 'Yes', no: 'No',
    of: 'of', page: 'Page {page} of {pages}', prev: 'Previous', more: 'More', unknownError: 'Something went wrong. {detail}',
    saved: 'Saved', deleted: 'Deleted', required: 'Required', skipToContent: 'Skip to content', guide: 'guide',
    on: 'On', off: 'Off', done: 'Done', remove: 'Remove', results: '{n} results'
  },
  nav: {
    overview: 'Overview', dashboard: 'Dashboard', products: 'Products', orders: 'Orders', import: 'Import reports',
    tools: 'Tools', prices: 'Price watch', calculator: 'Profit calculator', writer: 'Listing writer',
    settings: 'Settings', alerts: 'Alerts', language: 'العربية', theme: 'Theme', main: 'Main navigation'
  },
  marketplace: { amazon: 'Amazon', noon: 'Noon' },
  country: { EG: 'Egypt', SA: 'Saudi Arabia', AE: 'UAE' },
  storeName: '{marketplace} {country}',
  orderStatus: { pending: 'Pending', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned' },
  listingStatus: { active: 'Active', inactive: 'Inactive', issue: 'Needs attention' },
  checkStatus: { ok: 'Price found', no_price: 'No price on page', unavailable: 'Unavailable', blocked: 'Blocked by site', error: 'Could not load' },
  fulfilment: {
    amazon: { marketplace: 'FBA', merchant: 'FBM' },
    noon: { marketplace: 'FBN', merchant: 'FBP' },
    help: { marketplace: 'Marketplace ships', merchant: 'You ship' }
  },
  range: { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', thisMonth: 'This month', lastMonth: 'Last month', custom: 'Custom', from: 'From', to: 'To', label: 'Date range' },
  dashboard: {
    title: 'Dashboard', subtitle: 'How every store is doing, side by side',
    sales: 'Sales', orders: 'Orders', aov: 'Average order', products: 'Active products', units: 'Units sold',
    vsPrevious: '{change} vs previous period', noPrevious: 'No earlier data to compare', vsPreviousShort: 'vs previous period',
    mixedCurrency: 'Totals mix currencies, so sales are shown per store.',
    storeFilter: 'Stores', allStores: 'All stores', totals: 'Totals',
    storeCard: { orders: 'Orders', sales: 'Sales', aov: 'Avg order', products: 'Active products', statuses: 'Orders by status', off: 'This store is turned off in Settings.' },
    ordersChartTitle: 'Orders per store', ordersChartCaption: 'Orders per store in each period', otherStores: 'Other stores',
    chartTitle: 'Sales per store', chartEmpty: 'No sales in this period.', chartCaption: 'Sales per store in each period',
    lowStock: 'Running low', lowStockEmpty: 'Nothing is running low.', lowStockLine: '{qty} left · alert at {threshold}',
    topProducts: 'Best sellers', topEmpty: 'No sales yet in this period.', unitsSold: '{n} sold',
    emptyTitle: 'No orders yet', emptyBody: 'Import an orders report from Amazon or Noon to fill your dashboard.',
    importCta: 'Import a report', demoCta: 'Load demo data'
  },
  products: {
    title: 'Products', subtitle: 'One product, every store it sells on',
    new: 'New product', searchLabel: 'Search products', searchPlaceholder: 'Name, SKU or ASIN',
    stats: { total: 'Products', active: 'Active', issues: 'Need attention', out: 'Out of stock', low: 'Running low' },
    filter: { store: 'Store', status: 'Status', stock: 'Stock', anyStatus: 'Any status', anyStock: 'Any stock', low: 'Running low', out: 'Out of stock' },
    col: { product: 'Product', stock: 'Stock', price: 'Price', status: 'Status', competitor: 'Lowest competitor', actions: 'Actions' },
    qty: '{n} in stock', noListing: 'Not listed', watches: '{n} pages watched',
    emptyTitle: 'No products yet', emptyBody: 'Add a product by hand, or import an inventory report and products are created for you.',
    noResultsTitle: 'No matching products', noResultsBody: 'Try another name or SKU, or clear the filters.',
    deleteTitle: 'Delete {name}?', deleteBody: 'Its listings, price history and saved drafts go with it. Orders stay.',
    deleted: 'Product deleted', write: 'Write listing', calc: 'Profit'
  },
  editor: {
    newTitle: 'New product', editTitle: 'Edit product',
    tabs: { details: 'Details', stores: 'Stores', prices: 'Price watch' },
    nameAr: 'Name in Arabic', nameEn: 'Name in English', nameHint: 'At least one name.', sku: 'Your SKU', skuHint: 'Your own code for this product, the same on every store.',
    brand: 'Brand', category: 'Category', cost: 'Cost per unit', costHint: 'What one unit costs you, before marketplace fees.',
    lowStock: 'Low-stock alert at', lowStockHint: 'Leave empty to use the default from Settings ({n}).', notes: 'Notes',
    soldHere: 'Sold on this store', externalId: { amazon: 'ASIN', noon: 'Noon SKU' }, sellerSku: 'SKU on this store',
    sellerSkuHint: 'Leave empty if it is the same as your SKU.', url: 'Product page link', urlHint: 'Used for live price checks.',
    price: 'Your price', quantity: 'Quantity', fulfilment: 'Who ships', status: 'Status', issueNote: 'What needs attention',
    errors: { name: 'Add a name in Arabic or English.', sku: 'Add your SKU.', skuTaken: 'Another product already uses this SKU.', url: 'Paste a full link that starts with https://', urlHost: 'Use a link from {host}.', price: 'Enter a price like 299 or 299.50.', number: 'Enter a whole number.', externalTaken: 'Another product already uses this ID on this store.' },
    watchOwn: 'Check my price on the page', watchOwnHint: 'Reads the price shown on the product page link above.',
    competitors: 'Competitor pages', competitorsHint: 'Paste links to the same product sold by others on Amazon or Noon.',
    addCompetitor: 'Add competitor', competitorLabel: 'Name it (optional)', competitorUrl: 'Link',
    saved: 'Product saved', unsaved: 'You have unsaved changes.'
  },
  orders: {
    title: 'Orders', subtitle: 'Every order from your imported reports',
    searchPlaceholder: 'Order number or SKU', status: 'Status', fulfilment: 'Shipping',
    col: { order: 'Order', date: 'Date', store: 'Store', status: 'Status', fulfilment: 'Shipping', items: 'Items', total: 'Total' },
    emptyTitle: 'No orders', emptyBody: 'Import an orders report, or widen the date range.',
    detail: 'Order {id}', items: 'Items', qty: 'Qty', unitPrice: 'Unit price', subtotal: 'Subtotal', unmatched: 'Not linked to a product'
  },
  import: {
    title: 'Import reports', subtitle: 'Bring in orders and stock from the files Amazon and Noon let you download',
    step1: 'Choose the store and the kind of file', step2: 'Check the columns', step3: 'Done',
    store: 'Store', kind: 'File type', kinds: { orders: 'Orders report', inventory: 'Inventory / listings report' },
    howAmazonOrders: 'In Amazon Seller Central, download an orders report (Reports → order reports). Tab-separated .txt and .csv both work.',
    howAmazonInventory: 'In Amazon Seller Central, download an inventory or listings report. Tab-separated .txt and .csv both work.',
    howNoonOrders: 'In Noon’s seller portal, export your orders as CSV or Excel.',
    howNoonInventory: 'In Noon’s seller portal, export your products or stock as CSV or Excel.',
    choose: 'Choose file', reading: 'Reading the file…', detected: 'Looks like: {name}',
    rows: '{n} rows', mapping: 'Match each field to a column in your file', field: 'Field', column: 'Column in your file', sample: 'First value',
    notMapped: '— not in this file —', requiredMissing: 'Choose a column for every required field.',
    run: 'Import {n} rows', running: 'Importing…',
    resultTitle: 'Import finished', result: '{imported} new, {updated} updated, {skipped} skipped', productsCreated: '{n} new products were created from SKUs in the file.',
    errorsTitle: 'Rows that were skipped', rowError: 'Row {row}: {message}', again: 'Import another file',
    recent: 'Recent imports', recentEmpty: 'Nothing imported yet.', sameFile: 'Importing the same file again updates rows; it never doubles them.',
    fields: {
      orderId: 'Order number', date: 'Order date', status: 'Order status', sku: 'SKU', externalId: 'ASIN / Noon SKU', title: 'Product name',
      quantity: 'Quantity', itemPrice: 'Item price', total: 'Order total', currency: 'Currency', fulfilment: 'Shipped by', price: 'Price', listingStatus: 'Listing status'
    }
  },
  prices: {
    title: 'Price watch', subtitle: 'Your prices and your competitors’, read from the product pages',
    add: 'Watch a page', checkAll: 'Check all now', checking: 'Checking {done} of {total}…',
    politeNote: 'Pages are read one at a time, about 20 seconds apart, like a person browsing. If a site shows a robot check, the app stops for that site and tries again later. It never gets around a block.',
    tosNote: 'Amazon and Noon do not allow automated reading of their pages in their terms of use. Checking prices this way is your call. Amazon’s official option is the Selling Partner API (Product Pricing), which needs a developer registration.',
    col: { product: 'Product', page: 'Page', type: 'Type', price: 'Price', change: 'Change', vsYou: 'vs your price', status: 'Status', checked: 'Checked' },
    kind: { own: 'Yours', competitor: 'Competitor' },
    cheaper: '{amount} cheaper than you', pricier: '{amount} more than you', same: 'Same as you',
    never: 'Not checked yet', paused: '{host} is paused until {time} after a robot check.',
    emptyTitle: 'No pages watched', emptyBody: 'Add the product page link for your own listing or a competitor’s, then check it.',
    addTitle: 'Watch a product page', product: 'Product', url: 'Page link', urlHint: 'A product page on Amazon (.eg, .sa, .ae) or Noon.',
    label: 'Name (optional)', labelHint: 'For example the seller’s name.', kindLabel: 'Whose page is it?',
    test: 'Test the link', testing: 'Reading the page…', testFound: 'Found {price}', testNone: 'No price found: {status}',
    history: 'Price history', historyEmpty: 'No prices recorded yet.', historyCaption: 'Price of each watched page over time',
    removeTitle: 'Stop watching this page?', removeBody: 'Its price history is deleted.',
    schedule: 'Automatic checks', scheduleOff: 'Off: check by hand', scheduleEvery: 'Every {n} hours',
    unsupported: 'Only Amazon and Noon product pages are supported.', duplicate: 'This page is already watched.'
  },
  calc: {
    title: 'Profit calculator', subtitle: 'What you keep from a sale after marketplace fees',
    store: 'Store', profile: 'Fee profile', price: 'Selling price', cost: 'Product cost', shipping: 'Shipping and packing per unit',
    ads: 'Ads per unit', other: 'Other costs per unit', product: 'Fill from product', noProduct: 'Type the numbers',
    referral: 'Referral fee', fixed: 'Closing fee', fulfilment: 'Fulfilment fee', vat: 'VAT on fees', totalFees: 'Marketplace fees',
    netProfit: 'Profit per unit', margin: 'Margin', roi: 'Return on cost', breakEven: 'Break-even price', costs: 'Your costs',
    loss: 'You lose money at this price.', compare: 'Same product on every store', feesNote: 'Fee profiles are your own estimates. Check them against your marketplace fee schedule; fees change by category and over time.',
    editFees: 'Edit fee profiles', enterPrice: 'Enter a selling price to see the numbers.'
  },
  writer: {
    title: 'Listing writer', subtitle: 'Titles, bullet points and descriptions in Arabic and English',
    noKey: 'Add your Anthropic API key in Settings to use the writer. The key stays encrypted on this computer.', toSettings: 'Open Settings',
    product: 'Start from a product', none: 'Blank', marketplace: 'Marketplace', name: 'Product name', brand: 'Brand', category: 'Category',
    features: 'What makes it good', featuresHint: 'One fact per line: size, material, what is in the box, who it is for.',
    audience: 'Who buys it', keywords: 'Words shoppers search for', tone: 'Tone',
    tones: { clear: 'Clear and factual', premium: 'Premium', friendly: 'Friendly' },
    langs: 'Write in', both: 'Arabic and English', arOnly: 'Arabic', enOnly: 'English',
    generate: 'Write listing', generating: 'Writing…', regenerate: 'Write again',
    out: { title: 'Title', bullets: 'Bullet points', description: 'Description', keywords: 'Search terms' },
    chars: '{n} / {limit}', bytes: '{n} / {limit} bytes', overLimit: 'Over the {marketplace} guide limit',
    translateTo: 'Translate to {lang}', saveDraft: 'Save draft', drafts: 'Saved drafts', draftsEmpty: 'No saved drafts yet.',
    draftSaved: 'Draft saved', checkNote: 'Check every claim before you publish. The writer only knows what you tell it.',
    needName: 'Add the product name.', needFeatures: 'Add at least one fact about the product.', lang: { ar: 'Arabic', en: 'English' },
    errors: {
      badKey: 'Anthropic did not accept the API key. Check it in Settings.', forbidden: 'This key is not allowed to use that model.', model: 'That model is not available to this key. Pick another in Settings.',
      rateLimited: 'Too many requests for now. Wait a minute and try again.', overloaded: 'Anthropic is busy right now. Try again in a minute.', timeout: 'The request took too long. Try again.',
      network: 'Could not reach Anthropic. Check your internet connection.', billing: 'Your Anthropic account needs credit or a payment method.', refused: 'The model declined to write this listing.',
      truncated: 'The listing came back cut short. Try again with fewer facts.', badOutput: 'The answer could not be read. Try again.', badRequest: 'Anthropic rejected the request.', noKey: 'Add your API key in Settings first.'
    },
    fallbackNote: 'If the model declines a request, Anthropic retries it once on another model automatically.'
  },
  alerts: {
    title: 'Alerts', markAll: 'Mark all as read', empty: 'You are all caught up.',
    low_stock: '{name} is running low on {store}: {qty} left.',
    out_of_stock: '{name} is out of stock on {store}.',
    undercut: 'A competitor sells {name} for {price}, below your {own}.',
    price_change: '{name}: price changed from {from} to {to}.',
    blocked: '{host} showed a robot check. Price checks there are paused.'
  },
  settings: {
    title: 'Settings', subtitle: 'Stores, fees, price checks, the writer and your data',
    tabs: { general: 'General', stores: 'Stores', fees: 'Fees', prices: 'Price checks', ai: 'Listing writer', data: 'Your data' },
    language: 'Language', theme: 'Theme', themes: { system: 'Match my computer', light: 'Light', dark: 'Dark' },
    notifications: 'Desktop notifications', notificationsHint: 'For low stock and competitor undercuts.',
    lowStock: 'Default low-stock alert', lowStockHint: 'Used when a product has no alert level of its own.',
    undercut: 'Alert when a competitor is cheaper',
    storesHint: 'Turn on the stores you sell on. Turning a store off hides it but keeps its data.',
    addStore: 'Add store', storeExists: 'You already have this store.',
    fees: { name: 'Profile name', referral: 'Referral fee %', minReferral: 'Minimum referral fee', fixed: 'Closing fee per item', fulfilment: 'Fulfilment fee per item', vat: 'VAT on fees %', default: 'Default for this store', add: 'Add profile', example: 'Starting values are placeholders, not real fee rates. Replace them with the numbers from your fee schedule.' },
    priceSchedule: 'Check watched pages automatically', priceHint: 'Checks run only while the app is open.',
    ai: {
      key: 'Anthropic API key', keyHint: 'Create a key at console.anthropic.com. It is encrypted with your computer’s keychain and never leaves this app except to call Anthropic.',
      set: 'Save key', replace: 'Replace key', clear: 'Remove key', test: 'Test key', ok: 'The key works.', has: 'A key is saved.', none: 'No key saved.',
      noEncryption: 'This computer has no keychain the app can use, so the key cannot be stored safely.', model: 'Model'
    },
    data: {
      folder: 'Data folder', backup: 'Back up', backupHint: 'Saves a copy of all your data to a file you choose.', backedUp: 'Backup saved to {path}',
      restore: 'Restore from backup', restoreHint: 'Replaces everything with the backup. The app reloads.', restoreConfirm: 'Replace all current data with the backup?',
      demo: 'Load demo data', demoHint: 'Adds sample products and orders so you can explore. Remove them with Reset.',
      reset: 'Reset everything', resetHint: 'Deletes all products, orders, watches and drafts.', resetConfirm: 'Delete all data? This cannot be undone. Back up first if you might need it.',
      version: 'Version {v}'
    }
  },
  setup: {
    title: 'Welcome to {app}', body: 'Pick the stores you sell on. You can change this later in Settings.',
    language: 'Language', stores: 'Your stores', demo: 'Start with demo data', demoHint: 'Sample products and 60 days of orders, so every screen has something to show.',
    start: 'Get started', needStore: 'Choose at least one store.'
  },
  chart: {
    legend: 'Legend', date: 'Date', total: 'Total', period: 'Period',
    perDay: 'One column per day', perTwoDays: 'One column per 2 days', perFewDays: 'One column per {n} days', perManyDays: 'One column per {n} days'
  }
}

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }
export type Dict = Widen<typeof en>
