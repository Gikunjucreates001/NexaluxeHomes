alter table public.store_offers
  add column target_category text,
  add column product_ids text[] not null default '{}';

create index store_offers_target_category_idx
  on public.store_offers (target_category)
  where target_category is not null;

create index store_offers_product_ids_idx
  on public.store_offers using gin (product_ids);
