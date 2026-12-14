-- Bind future signed-in customer orders to their Supabase Auth identity. Guest orders
-- remain unowned until a server-side checkout explicitly assigns a verified user.
alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists orders_user_id_created_at_idx
  on public.orders (user_id, created_at desc)
  where user_id is not null;

drop policy if exists orders_customer_read_own on public.orders;
create policy orders_customer_read_own on public.orders
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Receipts are private PDFs. Customer clients do not receive direct Storage SELECT;
-- a server route verifies order ownership and returns a 60-second signed URL instead.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invoices-receipts',
  'invoices-receipts',
  false,
  10485760,
  array['application/pdf']::text[]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists invoices_receipts_admin_select on storage.objects;
create policy invoices_receipts_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'invoices-receipts' and (select private.is_nexaluxe_admin_aal2()));

drop policy if exists invoices_receipts_admin_insert on storage.objects;
create policy invoices_receipts_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invoices-receipts' and (select private.is_nexaluxe_admin_aal2()));

drop policy if exists invoices_receipts_admin_update on storage.objects;
create policy invoices_receipts_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'invoices-receipts' and (select private.is_nexaluxe_admin_aal2()))
  with check (bucket_id = 'invoices-receipts' and (select private.is_nexaluxe_admin_aal2()));

drop policy if exists invoices_receipts_admin_delete on storage.objects;
create policy invoices_receipts_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'invoices-receipts' and (select private.is_nexaluxe_admin_aal2()));

-- No anon or customer Storage policies are created for invoices-receipts. The server
-- issues only short-lived links after the caller reads their own order under RLS.
