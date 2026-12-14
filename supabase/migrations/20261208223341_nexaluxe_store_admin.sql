-- Nexaluxe Homes catalogue and admin foundation.
-- Admin membership rows are inserted by an operator after reviewing the target email.

create table public.admin_users (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_users_email_valid check (position('@' in email) > 1)
);

create table public.products (
  id text primary key,
  name text not null,
  model text,
  category text not null,
  image_url text not null,
  price numeric(12, 2),
  regular_price numeric(12, 2),
  sku text,
  description text not null default '',
  in_stock boolean not null default true,
  materials text[] not null default '{}',
  material_prices jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_price_nonnegative check (price is null or price >= 0),
  constraint products_regular_price_nonnegative check (regular_price is null or regular_price >= 0),
  constraint products_material_prices_array check (jsonb_typeof(material_prices) = 'array')
);

create table public.store_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  kind text not null default 'sale' check (kind in ('sale', 'flash_sale', 'clearance')),
  product_id text references public.products(id) on delete cascade,
  discount_percent numeric(5, 2) not null check (discount_percent > 0 and discount_percent <= 100),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint store_offers_dates_valid check (ends_at is null or ends_at > starts_at)
);

create table public.store_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  kind text not null default 'notice' check (kind in ('notice', 'flash_sale', 'clearance')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint store_announcements_dates_valid check (ends_at is null or ends_at > starts_at)
);

create table public.store_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_amount numeric(12, 2) not null check (discount_amount > 0),
  minimum_order numeric(12, 2) not null default 0 check (minimum_order >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  first_order_only boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint store_coupons_code_uppercase check (code = upper(code)),
  constraint store_coupons_percent_valid check (discount_type <> 'percent' or discount_amount <= 100),
  constraint store_coupons_dates_valid check (ends_at is null or ends_at > starts_at)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  county text not null unique,
  fee numeric(12, 2) not null check (fee >= 0),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_reference text not null unique,
  customer_first_name text not null,
  customer_last_name text not null,
  customer_email text not null,
  customer_phone text not null,
  fulfilment text not null check (fulfilment in ('delivery', 'pickup')),
  shipping_address jsonb not null default '{}'::jsonb,
  items jsonb not null,
  coupon_code text,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount_total numeric(12, 2) not null default 0 check (discount_total >= 0),
  shipping_total numeric(12, 2) not null default 0 check (shipping_total >= 0),
  total numeric(12, 2) not null check (total >= 0),
  currency text not null default 'KES',
  order_status text not null default 'pending_payment' check (order_status in ('pending_payment', 'processing', 'ready_for_pickup', 'out_for_delivery', 'completed', 'cancelled', 'refunded')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  payment_provider text,
  provider_invoice_id text unique,
  payment_reference text,
  customer_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payment_logs (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  order_id uuid not null references public.orders(id) on delete restrict,
  order_reference text,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  provider text not null,
  provider_invoice_id text not null,
  provider_reference text,
  payment_method text,
  amount numeric(12, 2) not null check (amount >= 0),
  charges numeric(12, 2) not null default 0 check (charges >= 0),
  net_amount numeric(12, 2) not null default 0 check (net_amount >= 0),
  currency text not null default 'KES',
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  event_type text not null default 'payment',
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Fulfilment cannot progress until a trusted payment event has been recorded.
create function public.guard_order_fulfilment_state()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.order_status in ('processing', 'ready_for_pickup', 'out_for_delivery', 'completed')
    and not exists (
      select 1 from public.payment_logs p
      where p.order_id = new.id and p.status = 'succeeded'
    ) then
    raise exception 'A verified successful payment is required before fulfilment can progress.';
  end if;
  return new;
end;
$$;
create trigger orders_require_verified_payment
before update of order_status on public.orders
for each row execute function public.guard_order_fulfilment_state();

create index products_category_idx on public.products (category);
create index products_sku_idx on public.products (sku) where sku is not null;
create index store_offers_active_dates_idx on public.store_offers (is_active, starts_at, ends_at);
create index store_offers_product_idx on public.store_offers (product_id);
create index store_announcements_active_dates_idx on public.store_announcements (is_active, starts_at, ends_at);
create index store_coupons_active_dates_idx on public.store_coupons (is_active, starts_at, ends_at);
create index delivery_zones_active_county_idx on public.delivery_zones (county) where is_active;
create index orders_customer_email_created_idx on public.orders (lower(customer_email), created_at desc);
create index orders_payment_status_idx on public.orders (payment_status, created_at desc);
create index payment_logs_order_created_idx on public.payment_logs (order_id, created_at desc);
create index payment_logs_created_at_idx on public.payment_logs (created_at desc);
create index payment_logs_provider_reference_idx on public.payment_logs (provider, provider_reference) where provider_reference is not null;

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.store_offers enable row level security;
alter table public.store_announcements enable row level security;
alter table public.store_coupons enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.payment_logs enable row level security;

revoke all on table public.admin_users from public, anon, authenticated;
grant select on table public.admin_users to authenticated;
create policy admin_users_read_self on public.admin_users
  for select to authenticated
  using (lower(email) = lower((select auth.jwt() ->> 'email')));

revoke all on table public.products from public, anon, authenticated;
grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;
create policy products_public_read on public.products
  for select to anon, authenticated using (true);
create policy products_admin_insert on public.products
  for insert to authenticated
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy products_admin_update on public.products
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy products_admin_delete on public.products
  for delete to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

revoke all on table public.store_offers from public, anon, authenticated;
grant select on table public.store_offers to anon, authenticated;
grant insert, update, delete on table public.store_offers to authenticated;
create policy store_offers_public_read on public.store_offers
  for select to anon, authenticated
  using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy store_offers_admin_read on public.store_offers
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy store_offers_admin_insert on public.store_offers
  for insert to authenticated
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy store_offers_admin_update on public.store_offers
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy store_offers_admin_delete on public.store_offers
  for delete to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

revoke all on table public.store_announcements from public, anon, authenticated;
grant select on table public.store_announcements to anon, authenticated;
grant insert, update, delete on table public.store_announcements to authenticated;
create policy announcements_public_read on public.store_announcements
  for select to anon, authenticated
  using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy announcements_admin_read on public.store_announcements
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy announcements_admin_insert on public.store_announcements
  for insert to authenticated
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy announcements_admin_update on public.store_announcements
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy announcements_admin_delete on public.store_announcements
  for delete to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

revoke all on table public.store_coupons from public, anon, authenticated;
grant select (id, code, description, discount_type, discount_amount, minimum_order, first_order_only, starts_at, ends_at, is_active) on table public.store_coupons to anon, authenticated;
grant insert, update, delete on table public.store_coupons to authenticated;
create policy coupons_public_read on public.store_coupons
  for select to anon, authenticated
  using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()) and (max_uses is null or used_count < max_uses));
create policy coupons_admin_read on public.store_coupons
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy coupons_admin_insert on public.store_coupons
  for insert to authenticated
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy coupons_admin_update on public.store_coupons
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy coupons_admin_delete on public.store_coupons
  for delete to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

-- Coupon usage limits are private admin details. Authenticated admins read them through this allowlist-checked function.
create function public.admin_list_coupons()
returns setof public.store_coupons
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.store_coupons c
  where exists (
    select 1 from public.admin_users u
    where lower(u.email) = lower((select auth.jwt() ->> 'email'))
  )
  order by c.created_at desc
$$;
revoke all on function public.admin_list_coupons() from public, anon;
grant execute on function public.admin_list_coupons() to authenticated;

revoke all on table public.delivery_zones from public, anon, authenticated;
grant select, insert, update, delete on table public.delivery_zones to authenticated;
create policy delivery_zones_admin_read on public.delivery_zones
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy delivery_zones_admin_insert on public.delivery_zones
  for insert to authenticated
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy delivery_zones_admin_update on public.delivery_zones
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy delivery_zones_admin_delete on public.delivery_zones
  for delete to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

revoke all on table public.orders from public, anon, authenticated;
grant select on table public.orders to authenticated;
grant update (order_status, updated_at) on table public.orders to authenticated;
create policy orders_admin_read on public.orders
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy orders_admin_update on public.orders
  for update to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

revoke all on table public.payment_logs from public, anon, authenticated;
grant select on table public.payment_logs to authenticated;
create policy payment_logs_admin_read on public.payment_logs
  for select to authenticated
  using (exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

-- Public catalogue images are stored in this bucket. Only listed admins may upload or delete.
insert into storage.buckets (id, name, public)
values ('nexaluxe-products', 'nexaluxe-products', true)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

create policy nexaluxe_product_images_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'nexaluxe-products');
create policy nexaluxe_product_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'nexaluxe-products' and exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy nexaluxe_product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'nexaluxe-products' and exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))))
  with check (bucket_id = 'nexaluxe-products' and exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));
create policy nexaluxe_product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'nexaluxe-products' and exists (select 1 from public.admin_users u where lower(u.email) = lower((select auth.jwt() ->> 'email'))));

-- Initial product records are generated from the reviewed local catalogue snapshot.
with seed as (
  select *
  from jsonb_to_recordset($nexaluxe_seed$[{"id":"steel-exterior-door-2","name":"Steel Exterior Door","model":null,"category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/02/etdorr.png","price":65000.0,"regularPrice":70000.0,"sku":null,"description":"Exterior steel door, 1200 × 2100 mm. Confirm frame, finish and opening direction with the Nexaluxe team.","inStock":true,"materials":[],"materialPrices":[]},{"id":"steel-exterior-door","name":"Steel Exterior Door","model":null,"category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/02/etdoor.png","price":55000.0,"regularPrice":60000.0,"sku":null,"description":"Exterior steel door, 1200 × 2100 mm. Confirm frame, finish and opening direction with the Nexaluxe team.","inStock":true,"materials":[],"materialPrices":[]},{"id":"heat-towel","name":"Heat Towel","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/towel.png","price":null,"regularPrice":null,"sku":"36","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"pipe","name":"Pipe","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/pipe.png","price":null,"regularPrice":null,"sku":"35","description":"600mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"shataf","name":"Shataf","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/shart.png","price":null,"regularPrice":null,"sku":"34","description":"Handheld bathroom bidet spray fitting. Confirm finish, included fittings and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-8","name":"towel series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image30.png","price":null,"regularPrice":null,"sku":"33","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-7","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/black.png","price":null,"regularPrice":null,"sku":"32","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-6","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/tw1.png","price":null,"regularPrice":null,"sku":"31","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-5","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/black.png","price":null,"regularPrice":null,"sku":"30","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-4","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/towel2.png","price":null,"regularPrice":null,"sku":"29","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-3","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/towelblack.png","price":null,"regularPrice":null,"sku":"28","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"shower-3","name":"Shower","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/shower1.png","price":null,"regularPrice":null,"sku":"27","description":"Bathroom shower fitting. Confirm finish, connection type and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"sink-mixer","name":"Sink Mixer","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image23.png","price":null,"regularPrice":null,"sku":"26","description":"Bathroom sink mixer fitting. Confirm tap configuration, finish and compatibility before ordering.","inStock":false,"materials":[],"materialPrices":[]},{"id":"wall-mixer","name":"Wall Mixer","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/wal.png","price":null,"regularPrice":null,"sku":"25","description":"Bathroom wall mixer fitting. Confirm tap configuration, finish and compatibility before ordering.","inStock":false,"materials":[],"materialPrices":[]},{"id":"sus-stainless-basinfloor-mixer","name":"SUS stainless basin+floor mixer","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image34-.png","price":null,"regularPrice":null,"sku":"24","description":"420*420mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"basin-led-mirror","name":"Basin + LED mirror","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image21.png","price":null,"regularPrice":null,"sku":"23","description":"450*450mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"basin-r","name":"Basin r","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image50.png","price":null,"regularPrice":null,"sku":"22","description":"Basin r for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"cabinetled-mirror-4","name":"Cabinet+LED mirror","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/cabinate.png","price":null,"regularPrice":null,"sku":"21","description":"600mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"shower-2","name":"shower","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/cema-1024x1024.png","price":420.0,"regularPrice":null,"sku":"20","description":"Bathroom shower fitting. Confirm finish, connection type and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"shower","name":"Shower","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/showerdw.png","price":null,"regularPrice":null,"sku":"19","description":"Bathroom shower fitting. Confirm finish, connection type and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"floor-drain-2","name":"Floor Drain","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/florro-drain.png","price":null,"regularPrice":null,"sku":"18","description":"100*100mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"floor-drain","name":"Floor Drain","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image14.png","price":null,"regularPrice":null,"sku":"17","description":"80*300mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"towel-series-2","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image49.png","price":null,"regularPrice":null,"sku":"16","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":true,"materials":[],"materialPrices":[]},{"id":"towel-series","name":"Towel Series","model":null,"category":"Bath fittings","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/series.png","price":null,"regularPrice":null,"sku":"15","description":"Bathroom towel fitting for everyday use. Confirm style, dimensions and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"wall-hung-basin-3","name":"Wall-Hung Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image-4.png","price":null,"regularPrice":null,"sku":"14","description":"520mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"sink","name":"Sink","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/sink.png","price":null,"regularPrice":null,"sku":"13","description":"780*430mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"cabinetled-mirror-3","name":"Cabinet+LED mirror","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/mirror.png","price":null,"regularPrice":null,"sku":"12","description":"1000mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"cabinetled-mirror-2","name":"Cabinet+LED mirror","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/mirror-2.png","price":null,"regularPrice":null,"sku":"11","description":"1200mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"two-piece-toilet","name":"Two Piece Toilet","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/toilet-1.png","price":null,"regularPrice":null,"sku":"10","description":"Two Piece Toilet for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"cabinetled-mirror","name":"Cabinet+LED mirror","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/wallmirror.png","price":null,"regularPrice":null,"sku":"9","description":"800mm. Confirm finish, fit and current availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"toiletbasin","name":"Toilet+Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/btoilet.png","price":null,"regularPrice":null,"sku":"8","description":"Toilet+Basin for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"toiletwall-hung-basin-2","name":"Toilet+Wall Hung Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/bbtoilet.png","price":null,"regularPrice":null,"sku":"7","description":"Toilet+Wall Hung Basin for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"wall-hung-basin-2","name":"Wall Hung Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/basin.png","price":null,"regularPrice":null,"sku":"6","description":"Wall Hung Basin for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"toilet-2","name":"Toilet","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/toil.png","price":null,"regularPrice":null,"sku":"5","description":"Toilet for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"toilet","name":"Toilet","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image47-removebg-preview.png","price":null,"regularPrice":null,"sku":"4","description":"Toilet for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"wall-hung-basin","name":"Wall Hung Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/fautes.png","price":null,"regularPrice":null,"sku":"3","description":"Wall Hung Basin for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"wall-hung-wc","name":"Wall-Hung Wc","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image3-removebg-preview-1.png","price":null,"regularPrice":null,"sku":"2","description":"Wall-Hung Wc for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"toiletwall-hung-basin","name":"Toilet+Wall Hung Basin","model":null,"category":"Ceramics & surfaces","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/image2-removebg-preview.png","price":null,"regularPrice":null,"sku":"1","description":"Toilet+Wall Hung Basin for your ceramics & surfaces finish. Confirm specifications, finish and availability with the Nexaluxe team.","inStock":false,"materials":[],"materialPrices":[]},{"id":"modern-series-wooden-door-fdc-25","name":"Modern Series Wooden Door NEX-25","model":"NEX-25","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-25.png","price":25000,"regularPrice":26000,"sku":"NEX-25","description":"Premium wooden door model NEX-25. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"modern-series-wooden-door-fdc-24","name":"Modern Series Wooden Door NEX-24","model":"NEX-24","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-24.png","price":25000,"regularPrice":26000,"sku":"NEX-24","description":"Premium wooden door model NEX-24. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"modern-series-wooden-door-fdc-23","name":"Modern Series Wooden Door NEX-23","model":"NEX-23","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-23.png","price":25000,"regularPrice":26000,"sku":"NEX-23","description":"Premium wooden door model NEX-23. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"modern-series-wooden-door-fdc-22","name":"Modern Series Wooden Door NEX-22","model":"NEX-22","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-22.png","price":25000,"regularPrice":26000,"sku":"NEX-22","description":"Premium wooden door model NEX-22. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"modern-series-wooden-door-fdc-21","name":"Modern Series Wooden Door NEX-21","model":"NEX-21","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-21.png","price":25000,"regularPrice":26000,"sku":"NEX-21","description":"Premium wooden door model NEX-21. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"modern-series-wooden-door-fdc-20","name":"Modern Series Wooden Door NEX-20","model":"NEX-20","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/doro-1024x1024.png","price":25000,"regularPrice":26000,"sku":"NEX-20","description":"Premium wooden door model NEX-20. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"neutral-tones-wooden-door-fdc-19","name":"Neutral Tones Wooden Door NEX-19","model":"NEX-19","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-19.png","price":19500.0,"regularPrice":21000.0,"sku":"NEX-19","description":"Premium wooden door model NEX-19. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":[],"materialPrices":[]},{"id":"classic-redwood-wooden-door-fdc-18","name":"Classic Redwood Wooden Door NEX-18","model":"NEX-18","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-18.png","price":19500.0,"regularPrice":21000.0,"sku":"NEX-18","description":"Premium wooden door model NEX-18. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":[],"materialPrices":[]},{"id":"classic-redwood-wooden-door-fdc-17","name":"Classic Redwood Wooden Door NEX-17","model":"NEX-17","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-17.png","price":19500.0,"regularPrice":21000.0,"sku":"NEX-17","description":"Premium wooden door model NEX-17. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":[],"materialPrices":[]},{"id":"classic-redwood-wooden-door-fdc-16","name":"Classic Redwood Wooden Door NEX-16","model":"NEX-16","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-16.png","price":19500.0,"regularPrice":21000.0,"sku":"NEX-16","description":"Premium wooden door model NEX-16. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":[],"materialPrices":[]},{"id":"classic-redwood-wooden-door-fdc-15","name":"Classic Redwood Wooden Door NEX-15","model":"NEX-15","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-15.png","price":19500.0,"regularPrice":21000.0,"sku":"NEX-15","description":"Premium wooden door model NEX-15. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":[],"materialPrices":[]},{"id":"neutral-tones-wooden-door-fdc-14","name":"Neutral Tones Wooden Door NEX-14","model":"NEX-14","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-14.png","price":25000,"regularPrice":26000,"sku":"NEX-14","description":"Premium wooden door model NEX-14. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"neutral-tones-wooden-door-fdc-13","name":"Neutral Tones Wooden Door NEX-13","model":"NEX-13","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-13.png","price":25000,"regularPrice":26000,"sku":"NEX-13","description":"Premium wooden door model NEX-13. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"neutral-tones-wooden-door-fdc-12","name":"Neutral Tones Wooden Door NEX-12","model":"NEX-12","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-12.png","price":25000,"regularPrice":26000,"sku":"NEX-12","description":"Premium wooden door model NEX-12. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"neutral-tones-wooden-door-nex-11","name":"Neutral Tones Wooden Door NEX-11","model":"NEX-11","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-11.png","price":25000,"regularPrice":26000,"sku":"NEX-11","description":"Premium wooden door model NEX-11. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"neutral-tones-wooden-door-fdc-10","name":"Neutral Tones Wooden Door NEX-10","model":"NEX-10","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-10.png","price":25000,"regularPrice":26000,"sku":"NEX-10","description":"Premium wooden door model NEX-10. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"italian-walnut-wooden-door-fdc-09","name":"Italian Walnut Wooden Door NEX-09","model":"NEX-09","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-09.png","price":25000,"regularPrice":26000,"sku":"NEX-09","description":"Premium wooden door model NEX-09. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"italian-walnut-wooden-door-fdc-08","name":"Italian Walnut Wooden Door NEX-08","model":"NEX-08","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-08.png","price":25000,"regularPrice":26000,"sku":"NEX-08","description":"Premium wooden door model NEX-08. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"aige-walnut-wooden-door-fdc-07","name":"Aige Walnut Wooden Door NEX-07","model":"NEX-07","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-07.png","price":25000,"regularPrice":26000,"sku":"NEX-07","description":"Premium wooden door model NEX-07. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"aige-walnut-wooden-door-fdc-06","name":"Aige Walnut Wooden Door NEX-06","model":"NEX-06","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-19-1.png","price":25000,"regularPrice":26000,"sku":"NEX-06","description":"Premium wooden door model NEX-06. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"aige-walnut-wooden-door-fdc-05","name":"Aige Walnut Wooden Door NEX-05","model":"NEX-05","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-05.png","price":25000,"regularPrice":26000,"sku":"NEX-05","description":"Premium wooden door model NEX-05. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"light-grey-wooden-door-fdc-04","name":"Light Grey Wooden Door NEX-04","model":"NEX-04","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-11.png","price":25000,"regularPrice":26000,"sku":"NEX-04","description":"Premium wooden door model NEX-04. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"aige-oak-wooden-door-fdc-03","name":"Aige Oak Wooden Door NEX-03","model":"NEX-03","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-05.png","price":25000,"regularPrice":26000,"sku":"NEX-03","description":"Premium wooden door model NEX-03. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"aige-oak-wooden-door-fdc-02","name":"Aige Oak Wooden Door NEX-02","model":"NEX-02","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-19-1.png","price":25000,"regularPrice":26000,"sku":"NEX-02","description":"Premium wooden door model NEX-02. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]},{"id":"fdc-wooden-door-fdc-01","name":"FDC Wooden Door NEX-01","model":"NEX-01","category":"Doors","image":"https://nexaluxe.co.ke/wp-content/uploads/2026/01/FDC-22.png","price":25000,"regularPrice":26000,"sku":"NEX-01","description":"Premium wooden door model NEX-01. Choose Solid or Semi-Solid where offered; confirm dimensions, finish and availability before ordering.","inStock":true,"materials":["Solid","Semi-Solid"],"materialPrices":[{"regularPrice":29000,"price":28800,"name":"Solid"},{"regularPrice":26000,"price":25000,"name":"Semi-Solid"}]}]$nexaluxe_seed$::jsonb) as item(
    id text, name text, model text, category text, image text, price numeric,
    "regularPrice" numeric, sku text, description text, "inStock" boolean,
    materials jsonb, "materialPrices" jsonb
  )
)
insert into public.products (
  id, name, model, category, image_url, price, regular_price, sku, description,
  in_stock, materials, material_prices
)
select
  id, name, model, category, image, price, "regularPrice", sku, description,
  coalesce("inStock", false),
  coalesce(array(select jsonb_array_elements_text(coalesce(materials, '[]'::jsonb))), '{}'::text[]),
  coalesce("materialPrices", '[]'::jsonb)
from seed
on conflict (id) do nothing;

insert into public.store_coupons (code, description, discount_type, discount_amount, first_order_only)
values ('NEXA20', 'First-order discount estimate. Nexaluxe confirms eligibility and final total.', 'percent', 20, true)
on conflict (code) do nothing;
