-- PAPYRUS schema. Money is stored as integer millimes (1 TND = 1000 millimes).
create extension if not exists pgcrypto with schema extensions;

create type public.staff_role as enum ('owner','manager','employee');
create type public.department as enum ('academic','general','printing','mixed');
create type public.order_status as enum ('submitted','awaiting_confirmation','confirmed','awaiting_payment','in_production','ready','collected','cancelled','rejected');
create type public.payment_status as enum ('unpaid','partial','paid','refunded');
create type public.movement_kind as enum ('add','remove','damaged','lost','correction','transfer_in','transfer_out','sale','return');
create type public.notif_status as enum ('queued','sending','sent','failed','skipped','awaiting_config');

-- ───────── settings, shops, people ─────────
create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{2,40}$'),
  name_fr text not null, name_ar text not null, name_en text not null,
  address_fr text, address_ar text, address_en text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  maps_url text check (maps_url is null or maps_url ~ '^https://'),
  phone text, whatsapp text,
  hours_fr text, hours_ar text, hours_en text,
  pickup_fr text, pickup_ar text, pickup_en text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.staff_role not null default 'employee',
  shop_id uuid references public.shops(id),
  permissions text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role = 'owner' or shop_id is not null),
  check (permissions <@ array['orders','payments','pos','inventory','discounts','catalog','reports','expenses'])
);
create index on public.staff(shop_id);

create table public.universities (
  id uuid primary key default gen_random_uuid(),
  name_fr text not null, name_ar text not null, name_en text,
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id),
  number int not null check (number between 1 and 15),
  name_fr text not null, name_ar text not null, name_en text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (university_id, number)
);
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  year_id uuid not null references public.academic_years(id),
  name_fr text not null, name_ar text not null, name_en text,
  icon text not null default 'book',
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.subjects(year_id);

create table public.students (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(full_name) between 2 and 120),
  phone text not null,
  university_id uuid references public.universities(id),
  year_id uuid references public.academic_years(id),
  locale text not null default 'fr' check (locale in ('fr','ar','en')),
  whatsapp_consent boolean not null default false,
  terms_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.students(year_id);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  kind text not null check (kind in ('student','guest','walkin')),
  full_name text not null, phone text, phone_norm text, email text,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.customers(phone_norm);
create index on public.customers(lower(email));

-- ───────── catalogue ─────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  department public.department not null check (department in ('academic','general')),
  parent_id uuid references public.categories(id),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_fr text not null, name_ar text not null, name_en text,
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  department public.department not null check (department in ('academic','general')),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  sku text not null unique,
  barcode text unique,
  name_fr text not null check (length(name_fr) between 1 and 200),
  name_ar text, name_en text,
  desc_fr text, desc_ar text, desc_en text,
  category_id uuid references public.categories(id),
  university_id uuid references public.universities(id),
  year_id uuid references public.academic_years(id),
  subject_id uuid references public.subjects(id),
  price_m int not null check (price_m >= 0),
  is_package boolean not null default false,
  package_tier text check (package_tier in ('basic','practice','exam','complete')),
  available boolean not null default true,
  reservable boolean not null default true,
  featured boolean not null default false,
  archived boolean not null default false,
  low_stock int check (low_stock >= 0),
  sold_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search text generated always as (lower(name_fr || ' ' || coalesce(name_ar,'') || ' ' || coalesce(name_en,'') || ' ' || sku || ' ' || coalesce(barcode,''))) stored
);
create index on public.products(department, archived, available);
create index on public.products(category_id);
create index on public.products(subject_id);
create index on public.products(year_id);

-- Purchase cost lives in its own staff-only table so it can never leak through the catalogue.
create table public.product_costs (
  product_id uuid primary key references public.products(id) on delete cascade,
  cost_m int not null check (cost_m >= 0),
  updated_at timestamptz not null default now()
);
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null, sort int not null default 0
);
create index on public.product_images(product_id, sort);
create table public.package_items (
  package_id uuid not null references public.products(id) on delete cascade,
  product_id uuid not null references public.products(id),
  qty int not null default 1 check (qty > 0),
  primary key (package_id, product_id),
  check (package_id <> product_id)
);
create index on public.package_items(product_id);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  name_fr text not null, name_ar text not null, name_en text,
  kind text not null check (kind in ('percent','fixed')),
  value int not null check (value > 0),           -- percent, or millimes off each unit
  scope text not null check (scope in ('all','academic','general','packages','category','product')),
  category_id uuid references public.categories(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  audience text not null default 'all' check (audience in ('all','students')),
  min_qty int not null default 1 check (min_qty >= 1),
  starts_at timestamptz not null default now(), ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100),
  check (scope <> 'category' or category_id is not null),
  check (scope <> 'product' or product_id is not null),
  check (ends_at is null or ends_at > starts_at)
);

-- ───────── inventory ─────────
create table public.inventory (
  product_id uuid not null references public.products(id) on delete cascade,
  shop_id uuid not null references public.shops(id),
  on_hand int not null default 0 check (on_hand >= 0),
  reserved int not null default 0 check (reserved >= 0),
  updated_at timestamptz not null default now(),
  primary key (product_id, shop_id),
  constraint no_oversell check (reserved <= on_hand)
);
create index on public.inventory(shop_id);

create table public.stock_transfers (
  id uuid primary key default gen_random_uuid(),
  from_shop uuid not null references public.shops(id),
  to_shop uuid not null references public.shops(id),
  note text, staff_id uuid references public.staff(user_id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_shop <> to_shop)
);

-- ───────── printing ─────────
create table public.print_services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_fr text not null, name_ar text not null, name_en text not null,
  desc_fr text, desc_ar text, desc_en text,
  icon text not null default 'doc',
  mode text not null default 'calc' check (mode in ('calc','quote')),
  base_m int not null default 0 check (base_m >= 0),
  prep_hours int check (prep_hours > 0),
  featured boolean not null default false,
  active boolean not null default true, sort int not null default 0
);
create table public.shop_services (
  shop_id uuid references public.shops(id) on delete cascade,
  service_id uuid references public.print_services(id) on delete cascade,
  primary key (shop_id, service_id)
);
create table public.print_options (
  id uuid primary key default gen_random_uuid(),
  grp text not null check (grp in ('format','paper','quality','color','sides','binding','finishing')),
  code text not null check (code ~ '^[a-z0-9-]+$'),
  name_fr text not null, name_ar text not null, name_en text not null,
  per_sheet_m int check (per_sheet_m >= 0),   -- null = price not set yet
  per_copy_m int check (per_copy_m >= 0),
  is_default boolean not null default false,
  active boolean not null default true, sort int not null default 0,
  unique (grp, code)
);
create table public.print_rates (
  id uuid primary key default gen_random_uuid(),
  format text not null, color text not null,
  min_pages int not null default 1 check (min_pages >= 1),
  per_page_m int not null check (per_page_m >= 0),
  unique (format, color, min_pages)
);

-- ───────── orders ─────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  shop_id uuid not null references public.shops(id),
  department public.department not null,
  channel text not null check (channel in ('online','pos')),
  customer_id uuid references public.customers(id),
  user_id uuid references auth.users(id) on delete set null,
  customer_type text not null check (customer_type in ('student','guest','walkin')),
  full_name text not null, phone text, phone_norm text, email text,
  locale text not null default 'fr' check (locale in ('fr','ar','en')),
  whatsapp_consent boolean not null default false,
  status public.order_status not null default 'submitted',
  payment_status public.payment_status not null default 'unpaid',
  subtotal_m int, discount_m int not null default 0 check (discount_m >= 0),
  total_m int check (total_m >= 0),              -- null until a quotation sets it
  price_is_estimate boolean not null default false,
  paid_m int not null default 0 check (paid_m >= 0),
  customer_note text check (length(customer_note) <= 2000),
  stock_state text not null default 'none' check (stock_state in ('none','reserved','consumed','released')),
  eta timestamptz,
  created_by uuid references public.staff(user_id) on delete set null,
  handled_by uuid references public.staff(user_id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  collected_at timestamptz,
  updated_at timestamptz not null default now()
);
create index on public.orders(shop_id, status, created_at desc);
create index on public.orders(user_id, created_at desc);
create index on public.orders(created_at desc);
create index on public.orders(collected_at);
create index on public.orders(phone_norm);
create index on public.orders(lower(email));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('product','package','print')),
  product_id uuid references public.products(id),
  service_id uuid references public.print_services(id),
  category_id uuid references public.categories(id) on delete set null,
  name_fr text not null, name_ar text, name_en text,
  qty int not null check (qty between 1 and 100000),
  unit_m int check (unit_m >= 0),
  discount_m int not null default 0 check (discount_m >= 0),
  total_m int check (total_m >= 0),
  config jsonb not null default '{}'
);
create index on public.order_items(order_id);
create index on public.order_items(product_id);
create table public.order_item_costs (
  order_item_id uuid primary key references public.order_items(id) on delete cascade,
  cost_m int not null
);
create table public.order_item_components (
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  product_id uuid not null references public.products(id),
  qty int not null check (qty > 0),
  primary key (order_item_id, product_id)
);
create index on public.order_item_components(product_id);

create table public.inventory_movements (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id),
  shop_id uuid not null references public.shops(id),
  kind public.movement_kind not null,
  qty int not null check (qty <> 0),
  balance int not null,
  unit_cost_m int,
  reason text,
  order_id uuid references public.orders(id) on delete set null,
  transfer_id uuid references public.stock_transfers(id) on delete set null,
  staff_id uuid references public.staff(user_id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.inventory_movements(product_id, created_at desc);
create index on public.inventory_movements(shop_id, created_at desc);

create table public.uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  session_hash text not null,
  path text not null unique,
  filename text not null, size_bytes bigint, pages int,
  status text not null default 'pending' check (status in ('pending','valid','deleted')),
  delete_after timestamptz,
  deleted_at timestamptz, delete_error text,
  created_at timestamptz not null default now()
);
create index on public.uploaded_documents(order_id);
create index on public.uploaded_documents(status, delete_after);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status, to_status public.order_status not null,
  staff_id uuid references public.staff(user_id) on delete set null,
  staff_name text, note text,
  created_at timestamptz not null default now()
);
create index on public.order_status_history(order_id, created_at);
create table public.order_notes (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  staff_id uuid references public.staff(user_id) on delete set null,
  staff_name text not null, body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.order_notes(order_id);
create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  amount_m int not null check (amount_m >= 0),
  note text, eta timestamptz,
  status text not null default 'sent' check (status in ('sent','accepted','declined','superseded')),
  staff_id uuid references public.staff(user_id) on delete set null,
  created_at timestamptz not null default now(), responded_at timestamptz
);
create index on public.quotations(order_id, created_at desc);

-- ───────── cash ─────────
create table public.cash_sessions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  opened_by uuid references public.staff(user_id) on delete set null,
  opened_at timestamptz not null default now(),
  opening_m int not null check (opening_m >= 0),
  closed_by uuid references public.staff(user_id) on delete set null,
  closed_at timestamptz, counted_m int check (counted_m >= 0), expected_m int,
  note text
);
create unique index one_open_register_per_shop on public.cash_sessions(shop_id) where closed_at is null;
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint generated always as identity unique,
  order_id uuid not null references public.orders(id),
  shop_id uuid not null references public.shops(id),
  kind text not null check (kind in ('payment','refund')),
  method text not null default 'cash' check (method = 'cash'),
  amount_m int not null check (amount_m > 0),
  note text,
  session_id uuid references public.cash_sessions(id),
  staff_id uuid references public.staff(user_id) on delete set null,
  staff_name text,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);
create index on public.payments(shop_id, created_at desc);
create index on public.payments(order_id);
create index on public.payments(session_id);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id),      -- null = shared by both shops
  category text not null, amount_m int not null check (amount_m > 0),
  note text, spent_on date not null default (now() at time zone 'Africa/Tunis')::date,
  from_register boolean not null default false,
  session_id uuid references public.cash_sessions(id),
  staff_id uuid references public.staff(user_id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.expenses(shop_id, spent_on);

-- ───────── notifications ─────────
create table public.notification_templates (
  event text not null, channel text not null check (channel in ('email','whatsapp')),
  locale text not null check (locale in ('fr','ar','en')),
  subject text, body text not null,
  provider_template text,                         -- approved WhatsApp template name
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (event, channel, locale)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event text not null, channel text not null check (channel in ('email','whatsapp')),
  dedupe_key text not null unique,
  recipient text, locale text not null,
  status public.notif_status not null default 'queued',
  attempts int not null default 0, last_error text, provider_id text,
  next_attempt_at timestamptz not null default now(),
  locked_at timestamptz, sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications(status, next_attempt_at);
create index on public.notifications(order_id);
create table public.notification_logs (
  id bigint generated always as identity primary key,
  notification_id uuid not null references public.notifications(id) on delete cascade,
  status public.notif_status not null, detail text,
  created_at timestamptz not null default now()
);
create index on public.notification_logs(notification_id);

-- ───────── content and misc ─────────
create table public.content_pages (
  slug text primary key check (slug ~ '^[a-z-]+$'),
  title_fr text not null, title_ar text not null, title_en text not null,
  body_fr text not null default '', body_ar text not null default '', body_en text not null default '',
  updated_at timestamptz not null default now()
);
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  experience text not null default 'both' check (experience in ('customer','student','both')),
  text_fr text not null, text_ar text not null, text_en text,
  link text check (link is null or link ~ '^/[a-z0-9/_-]*$'),
  starts_at timestamptz not null default now(), ends_at timestamptz,
  active boolean not null default true, created_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_fr text not null, title_ar text not null, title_en text,
  body_fr text not null, body_ar text not null, body_en text,
  year_id uuid references public.academic_years(id) on delete cascade,
  active boolean not null default true, created_at timestamptz not null default now()
);
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null, body text not null,
  experience text not null default 'both' check (experience in ('customer','student','both')),
  active boolean not null default false, created_at timestamptz not null default now()
);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null, contact text not null,
  message text not null check (length(message) between 1 and 4000),
  handled boolean not null default false, created_at timestamptz not null default now()
);
create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  staff_id uuid, staff_name text,
  action text not null, entity text not null, entity_id text,
  shop_id uuid, data jsonb, created_at timestamptz not null default now()
);
create index on public.audit_logs(created_at desc);
create index on public.audit_logs(entity, entity_id);
create table public.rate_limits (
  key text primary key, window_start timestamptz not null default now(), hits int not null default 1
);
