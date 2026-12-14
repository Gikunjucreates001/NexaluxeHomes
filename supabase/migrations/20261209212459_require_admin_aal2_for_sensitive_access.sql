-- Require a verified Supabase second factor for every sensitive Adminspace read/write.
-- Keep the allowlist check in a private SECURITY DEFINER helper so RLS policies do not
-- recurse through admin_users, and never expose this helper through the public API schema.
create or replace function private.is_nexaluxe_admin_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and (select auth.jwt() ->> 'aal') = 'aal2'
    and exists (
      select 1
      from public.admin_users as u
      where lower(u.email) = lower((select auth.jwt() ->> 'email'))
    )
$$;

revoke all on function private.is_nexaluxe_admin_aal2() from public, anon, authenticated;
grant execute on function private.is_nexaluxe_admin_aal2() to authenticated;

-- Coupon details are also guarded inside the privileged helper, independently of RLS.
create or replace function private.admin_list_coupons()
returns setof public.store_coupons
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.store_coupons as c
  where (select private.is_nexaluxe_admin_aal2())
  order by c.created_at desc
$$;

revoke all on function private.admin_list_coupons() from public, anon, authenticated;
grant execute on function private.admin_list_coupons() to authenticated;

-- Catalog writes
drop policy if exists products_admin_insert on public.products;
create policy products_admin_insert on public.products
  for insert to authenticated
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists products_admin_update on public.products;
create policy products_admin_update on public.products
  for update to authenticated
  using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists products_admin_delete on public.products;
create policy products_admin_delete on public.products
  for delete to authenticated
  using ((select private.is_nexaluxe_admin_aal2()));

-- Offers, customer announcements and coupons
drop policy if exists store_offers_admin_read on public.store_offers;
create policy store_offers_admin_read on public.store_offers
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists store_offers_admin_insert on public.store_offers;
create policy store_offers_admin_insert on public.store_offers
  for insert to authenticated with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists store_offers_admin_update on public.store_offers;
create policy store_offers_admin_update on public.store_offers
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists store_offers_admin_delete on public.store_offers;
create policy store_offers_admin_delete on public.store_offers
  for delete to authenticated using ((select private.is_nexaluxe_admin_aal2()));

drop policy if exists announcements_admin_read on public.store_announcements;
create policy announcements_admin_read on public.store_announcements
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists announcements_admin_insert on public.store_announcements;
create policy announcements_admin_insert on public.store_announcements
  for insert to authenticated with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists announcements_admin_update on public.store_announcements;
create policy announcements_admin_update on public.store_announcements
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists announcements_admin_delete on public.store_announcements;
create policy announcements_admin_delete on public.store_announcements
  for delete to authenticated using ((select private.is_nexaluxe_admin_aal2()));

drop policy if exists coupons_admin_read on public.store_coupons;
create policy coupons_admin_read on public.store_coupons
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists coupons_admin_insert on public.store_coupons;
create policy coupons_admin_insert on public.store_coupons
  for insert to authenticated with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists coupons_admin_update on public.store_coupons;
create policy coupons_admin_update on public.store_coupons
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists coupons_admin_delete on public.store_coupons;
create policy coupons_admin_delete on public.store_coupons
  for delete to authenticated using ((select private.is_nexaluxe_admin_aal2()));

-- Delivery configuration, customer/order records and payment logs
drop policy if exists delivery_zones_admin_read on public.delivery_zones;
create policy delivery_zones_admin_read on public.delivery_zones
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists delivery_zones_admin_insert on public.delivery_zones;
create policy delivery_zones_admin_insert on public.delivery_zones
  for insert to authenticated with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists delivery_zones_admin_update on public.delivery_zones;
create policy delivery_zones_admin_update on public.delivery_zones
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists delivery_zones_admin_delete on public.delivery_zones;
create policy delivery_zones_admin_delete on public.delivery_zones
  for delete to authenticated using ((select private.is_nexaluxe_admin_aal2()));

drop policy if exists orders_admin_read on public.orders;
create policy orders_admin_read on public.orders
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
drop policy if exists orders_admin_update on public.orders;
create policy orders_admin_update on public.orders
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));

drop policy if exists payment_logs_admin_read on public.payment_logs;
create policy payment_logs_admin_read on public.payment_logs
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));

-- Product images remain public to read; only AAL2 admins can upload, change or delete them.
drop policy if exists nexaluxe_product_images_admin_insert on storage.objects;
create policy nexaluxe_product_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'nexaluxe-products' and (select private.is_nexaluxe_admin_aal2()));
drop policy if exists nexaluxe_product_images_admin_update on storage.objects;
create policy nexaluxe_product_images_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'nexaluxe-products' and (select private.is_nexaluxe_admin_aal2()))
  with check (bucket_id = 'nexaluxe-products' and (select private.is_nexaluxe_admin_aal2()));
drop policy if exists nexaluxe_product_images_admin_delete on storage.objects;
create policy nexaluxe_product_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'nexaluxe-products' and (select private.is_nexaluxe_admin_aal2()));
