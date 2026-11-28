-- Local SQLite schema (node:sqlite, built into Electron's Node 24).
-- One user, one file on their computer: no owner columns, no row level security.
-- Access rule: the OS user's file permissions on the app's data folder.
-- ids: text UUIDs (crypto.randomUUID). Times: ISO 8601 UTC text. Money: integer minor units + currency.

pragma foreign_keys = on;
pragma journal_mode = wal;

create table if not exists meta (
  key text primary key,
  value text not null
);

create table if not exists settings (
  key text primary key,
  value text not null,                       -- JSON
  updated_at text not null
);

create table if not exists stores (
  id text primary key,
  marketplace text not null check (marketplace in ('amazon','noon')),
  country text not null check (country in ('EG','SA','AE')),
  currency text not null check (currency in ('EGP','SAR','AED')),
  enabled integer not null default 1 check (enabled in (0,1)),
  created_at text not null,
  updated_at text not null,
  unique (marketplace, country)
);

create table if not exists products (
  id text primary key,
  sku text not null unique,                  -- the seller's own master SKU
  name_ar text not null default '',
  name_en text not null default '',
  brand text not null default '',
  category text not null default '',
  cost_minor integer not null default 0 check (cost_minor >= 0),
  cost_currency text not null default 'EGP',
  low_stock_threshold integer check (low_stock_threshold is null or low_stock_threshold >= 0),
  notes text not null default '',
  created_at text not null,
  updated_at text not null,
  check (name_ar <> '' or name_en <> '')
);

create table if not exists listings (
  id text primary key,
  product_id text not null references products(id) on delete cascade,
  store_id text not null references stores(id) on delete cascade,
  external_id text,                          -- ASIN (Amazon) or Noon SKU
  seller_sku text not null default '',       -- the SKU as the marketplace knows it
  url text,
  price_minor integer check (price_minor is null or price_minor >= 0),
  currency text not null,
  quantity integer not null default 0 check (quantity >= 0),
  fulfilment text not null default 'merchant' check (fulfilment in ('marketplace','merchant')), -- FBA/FBN vs FBM/FBP
  status text not null default 'active' check (status in ('active','inactive','issue')),
  issue_note text not null default '',
  created_at text not null,
  updated_at text not null,
  unique (product_id, store_id)
);
create index if not exists listings_store on listings (store_id);
create unique index if not exists listings_store_external on listings (store_id, external_id) where external_id is not null and external_id <> '';
create index if not exists listings_store_sellersku on listings (store_id, seller_sku);

create table if not exists imports (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  kind text not null check (kind in ('orders','inventory')),
  file_name text not null,
  rows_total integer not null default 0,
  rows_imported integer not null default 0,
  rows_skipped integer not null default 0,
  mapping text not null default '{}',        -- JSON: our field -> their column
  created_at text not null
);
create index if not exists imports_store on imports (store_id, created_at);

create table if not exists orders (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  external_order_id text not null,
  ordered_at text not null,                  -- UTC
  status text not null check (status in ('pending','shipped','delivered','cancelled','returned')),
  fulfilment text not null default 'merchant' check (fulfilment in ('marketplace','merchant')),
  total_minor integer not null default 0 check (total_minor >= 0),
  currency text not null,
  item_count integer not null default 1 check (item_count >= 0),
  import_id text references imports(id) on delete set null,
  created_at text not null,
  updated_at text not null,
  unique (store_id, external_order_id)       -- re-importing a file updates, never duplicates
);
create index if not exists orders_store_date on orders (store_id, ordered_at);
create index if not exists orders_date on orders (ordered_at);
create index if not exists orders_status on orders (status);

create table if not exists order_items (
  id text primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id text references products(id) on delete set null,
  seller_sku text not null default '',
  external_id text not null default '',
  title text not null default '',
  quantity integer not null default 1 check (quantity >= 0),
  unit_price_minor integer not null default 0 check (unit_price_minor >= 0),
  currency text not null
);
create index if not exists order_items_order on order_items (order_id);
create index if not exists order_items_product on order_items (product_id);

-- Price watches: one public product page each, the user's own listing or a competitor's.
create table if not exists watches (
  id text primary key,
  product_id text not null references products(id) on delete cascade,
  store_id text not null references stores(id) on delete cascade,
  listing_id text references listings(id) on delete cascade,  -- set for kind = 'own'
  kind text not null check (kind in ('own','competitor')),
  label text not null default '',
  url text not null unique,
  enabled integer not null default 1 check (enabled in (0,1)),
  last_price_minor integer,
  last_currency text,
  last_status text check (last_status in ('ok','no_price','unavailable','blocked','error')),
  last_error text not null default '',
  last_checked_at text,
  fail_count integer not null default 0,
  created_at text not null,
  updated_at text not null
);
create index if not exists watches_product on watches (product_id);
create index if not exists watches_store on watches (store_id);
create index if not exists watches_listing on watches (listing_id);

create table if not exists price_points (
  id text primary key,
  watch_id text not null references watches(id) on delete cascade,
  checked_at text not null,
  status text not null check (status in ('ok','no_price','unavailable','blocked','error')),
  price_minor integer,
  currency text,
  in_stock integer check (in_stock in (0,1))
);
create index if not exists price_points_watch on price_points (watch_id, checked_at);

create table if not exists fee_profiles (
  id text primary key,
  store_id text not null references stores(id) on delete cascade,
  name text not null,
  referral_bp integer not null default 0 check (referral_bp between 0 and 10000),   -- basis points of the sale price
  min_referral_minor integer not null default 0 check (min_referral_minor >= 0),
  fixed_fee_minor integer not null default 0 check (fixed_fee_minor >= 0),          -- closing / per-item fee
  fulfilment_fee_minor integer not null default 0 check (fulfilment_fee_minor >= 0),
  vat_on_fees_bp integer not null default 0 check (vat_on_fees_bp between 0 and 10000),
  is_default integer not null default 0 check (is_default in (0,1)),
  created_at text not null,
  updated_at text not null
);
create index if not exists fee_profiles_store on fee_profiles (store_id);

create table if not exists listing_drafts (
  id text primary key,
  product_id text references products(id) on delete set null,
  marketplace text not null check (marketplace in ('amazon','noon')),
  lang text not null check (lang in ('ar','en')),
  title text not null default '',
  bullets text not null default '[]',        -- JSON array of strings
  description text not null default '',
  keywords text not null default '',
  model text not null default '',
  created_at text not null
);
create index if not exists listing_drafts_product on listing_drafts (product_id, created_at);

create table if not exists alerts (
  id text primary key,
  kind text not null check (kind in ('low_stock','out_of_stock','undercut','price_change','blocked')),
  product_id text references products(id) on delete cascade,
  listing_id text references listings(id) on delete cascade,
  watch_id text references watches(id) on delete cascade,
  params text not null default '{}',         -- JSON for the message template
  dedupe_key text not null unique,           -- same condition never alerts twice until it clears
  created_at text not null,
  read_at text
);
create index if not exists alerts_unread on alerts (read_at, created_at);
