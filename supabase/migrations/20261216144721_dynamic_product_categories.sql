-- Publicly browseable catalog categories with admin-only management.
-- Product.category remains a text field so existing API consumers keep working;
-- a foreign key enforces that its value corresponds to a managed category.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_trimmed check (name = btrim(name) and name <> ''),
  constraint categories_slug_format check (slug = lower(slug) and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create unique index categories_name_case_insensitive_unique on public.categories (lower(name));
create index categories_active_sort_idx on public.categories (is_active, sort_order, name);

insert into public.categories (name, slug, sort_order)
values
  ('Doors', 'doors', 10),
  ('Locks', 'locks', 20),
  ('Electrical', 'electrical', 30),
  ('Lighting', 'lighting', 40),
  ('Ceramics', 'ceramics', 50),
  ('Bath fittings', 'bath-fittings', 60)
on conflict (name) do nothing;

-- Retain any legacy category names that were already attached to products.
insert into public.categories (name, slug, sort_order)
select distinct
  btrim(p.category),
  trim(both '-' from regexp_replace(lower(btrim(p.category)), '[^a-z0-9]+', '-', 'g')),
  100
from public.products p
where btrim(p.category) <> ''
  and not exists (
    select 1 from public.categories c where lower(c.name) = lower(btrim(p.category))
  )
on conflict do nothing;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_category_fk'
  ) then
    alter table public.products
      add constraint products_category_fk
      foreign key (category) references public.categories(name)
      on update cascade on delete restrict;
  end if;
end;
$$;

alter table public.categories enable row level security;
revoke all on table public.categories from public, anon, authenticated;
grant select on table public.categories to anon, authenticated;
grant insert, update, delete on table public.categories to authenticated;

create policy categories_active_read on public.categories
  for select to anon, authenticated
  using (is_active);

create policy categories_admin_read on public.categories
  for select to authenticated
  using (private.is_nexaluxe_admin());

create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check (private.is_nexaluxe_admin());

create policy categories_admin_update on public.categories
  for update to authenticated
  using (private.is_nexaluxe_admin())
  with check (private.is_nexaluxe_admin());

create policy categories_admin_delete on public.categories
  for delete to authenticated
  using (private.is_nexaluxe_admin());

-- Publish catalog changes for the storefront Realtime subscription.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products'
    ) then
      alter publication supabase_realtime add table public.products;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'categories'
    ) then
      alter publication supabase_realtime add table public.categories;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_offers'
    ) then
      alter publication supabase_realtime add table public.store_offers;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_announcements'
    ) then
      alter publication supabase_realtime add table public.store_announcements;
    end if;
  end if;
end;
$$;
