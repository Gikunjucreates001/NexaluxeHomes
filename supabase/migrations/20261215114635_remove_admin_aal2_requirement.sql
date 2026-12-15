begin;

-- Keep the function OID used by the existing RLS policies, but remove its
-- historical MFA-specific name and AAL2 condition.
do $$
begin
  if to_regprocedure('private.is_nexaluxe_admin()') is null
     and to_regprocedure('private.is_nexaluxe_admin_aal2()') is not null then
    execute 'alter function private.is_nexaluxe_admin_aal2() rename to is_nexaluxe_admin';
  end if;
end
$$;

create or replace function private.is_nexaluxe_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.admin_users as u
      where lower(u.email) = lower((select auth.jwt() ->> 'email'))
    )
$$;

revoke all on function private.is_nexaluxe_admin() from public, anon, authenticated;
grant execute on function private.is_nexaluxe_admin() to authenticated;

create or replace function private.admin_list_coupons()
returns setof public.store_coupons
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.store_coupons as c
  where (select private.is_nexaluxe_admin())
  order by c.created_at desc
$$;

revoke all on function private.admin_list_coupons() from public, anon, authenticated;
grant execute on function private.admin_list_coupons() to authenticated;

commit;
