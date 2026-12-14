-- Keep SECURITY DEFINER code outside the API-exposed public schema.
-- The private helper still checks both an authenticated UID and the admin allowlist.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.admin_list_coupons()
returns setof public.store_coupons
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.store_coupons as c
  where (select auth.uid()) is not null
    and exists (
      select 1
      from public.admin_users as u
      where lower(u.email) = lower((select auth.jwt() ->> 'email'))
    )
  order by c.created_at desc
$$;

revoke all on function private.admin_list_coupons() from public, anon, authenticated;
grant execute on function private.admin_list_coupons() to authenticated;

-- Preserve the existing client RPC name, but make its exposed wrapper SECURITY INVOKER.
create or replace function public.admin_list_coupons()
returns setof public.store_coupons
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.admin_list_coupons()
$$;

revoke all on function public.admin_list_coupons() from public, anon;
grant execute on function public.admin_list_coupons() to authenticated;
