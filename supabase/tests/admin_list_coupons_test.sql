begin;

select plan(15);

select ok(
  not (
    select p.prosecdef
    from pg_proc as p
    where p.oid = 'public.admin_list_coupons()'::regprocedure
  ),
  'the exposed coupon RPC runs as SECURITY INVOKER'
);

select ok(
  not has_function_privilege('anon', 'public.admin_list_coupons()', 'EXECUTE'),
  'anonymous users cannot execute the coupon RPC'
);

select ok(
  has_function_privilege('authenticated', 'public.admin_list_coupons()', 'EXECUTE'),
  'authenticated users can call the guarded coupon RPC'
);

select ok(
  not has_function_privilege('anon', 'private.admin_list_coupons()', 'EXECUTE'),
  'anonymous users cannot execute the private coupon helper'
);

select ok(
  not has_function_privilege('anon', 'private.is_nexaluxe_admin()', 'EXECUTE'),
  'anonymous users cannot execute the private admin guard'
);

select ok(
  has_function_privilege('authenticated', 'private.is_nexaluxe_admin()', 'EXECUTE'),
  'authenticated users can evaluate the RLS admin guard'
);

select is(
  (
    select count(*)
    from pg_policies as p
    where p.schemaname in ('public', 'storage')
      and p.tablename <> 'admin_users'
      and p.policyname like '%admin%'
      and concat_ws(' ', p.qual, p.with_check) not like '%is_nexaluxe_admin()%'
  ),
  0::bigint,
  'every admin-labeled policy requires the admin allowlist guard'
);

select ok(
  exists (
    select 1 from storage.buckets
    where id = 'invoices-receipts' and public is false
  ),
  'the invoice and receipt bucket is private'
);

select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'orders'
      and policyname = 'orders_customer_read_own'
      and qual like '%auth.uid%'
      and qual like '%user_id%'
  ),
  'customers can read orders only through their own user ID policy'
);

select is(
  (
    select count(*)
    from pg_policies as p
    where p.schemaname = 'storage'
      and p.tablename = 'objects'
      and concat_ws(' ', p.qual, p.with_check) like '%invoices-receipts%'
      and concat_ws(' ', p.qual, p.with_check) not like '%is_nexaluxe_admin()%'
  ),
  0::bigint,
  'receipt objects have no direct anon or customer policy'
);

insert into public.admin_users (email)
values ('rpc-admin-test@nexaluxe.invalid');

insert into public.store_coupons (
  code,
  description,
  discount_type,
  discount_amount,
  max_uses,
  used_count
)
values (
  'RPC-ADMIN-TEST',
  'Transactional database security test',
  'percent',
  5,
  10,
  2
);

set local role authenticated;

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated","email":"customer-test@nexaluxe.invalid","aal":"aal2"}',
  true
);

select is(
  (select count(*) from public.admin_list_coupons() where code = 'RPC-ADMIN-TEST'),
  0::bigint,
  'a signed-in non-admin receives no coupon rows, even at AAL2'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated","email":"rpc-admin-test@nexaluxe.invalid","aal":"aal1"}',
  true
);

select is(
  (select private.is_nexaluxe_admin()),
  true,
  'an allowlisted admin is authorized without an AAL2 claim'
);

select is(
  (select count(*) from public.admin_list_coupons() where code = 'RPC-ADMIN-TEST'),
  1::bigint,
  'an allowlisted AAL1 admin can read coupon records'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated","email":"rpc-admin-test@nexaluxe.invalid","aal":"aal2"}',
  true
);

select is(
  (select private.is_nexaluxe_admin()),
  true,
  'an allowlisted admin with an AAL2 claim also passes the guard'
);

select ok(
  exists (select 1 from public.admin_list_coupons() where code = 'RPC-ADMIN-TEST'),
  'an allowlisted admin can read the test coupon details'
);

select * from finish();

rollback;
