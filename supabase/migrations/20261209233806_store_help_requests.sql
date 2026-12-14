-- Customer requests made from Nexa Guide. Inserts are performed only by the
-- server-side service role RPC; browsers can read/update only as AAL2 admins.
create table public.store_help_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
  customer_email text not null check (char_length(customer_email) between 5 and 254),
  message text not null check (char_length(btrim(message)) between 10 and 1800),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  ip_hash text not null check (ip_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index store_help_requests_status_created_idx on public.store_help_requests (status, created_at desc);
create index store_help_requests_rate_limit_idx on public.store_help_requests (ip_hash, created_at desc);
alter table public.store_help_requests enable row level security;
revoke all on table public.store_help_requests from public, anon, authenticated;
grant select, update (status, resolved_at) on table public.store_help_requests to authenticated;
create policy store_help_requests_admin_read on public.store_help_requests
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
create policy store_help_requests_admin_update on public.store_help_requests
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));

create or replace function public.submit_store_help_request(
  p_customer_name text,
  p_customer_email text,
  p_message text,
  p_ip_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if char_length(btrim(p_customer_name)) not between 2 and 100
     or char_length(p_customer_email) not between 5 and 254
     or p_customer_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or char_length(btrim(p_message)) not between 10 and 1800
     or p_ip_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_help_request';
  end if;

  if (select count(*) from public.store_help_requests r
      where r.ip_hash = p_ip_hash
        and r.created_at > now() - interval '1 hour') >= 3 then
    raise exception using errcode = 'P0001', message = 'help_rate_limited';
  end if;

  insert into public.store_help_requests (customer_name, customer_email, message, ip_hash)
  values (btrim(p_customer_name), lower(btrim(p_customer_email)), btrim(p_message), p_ip_hash)
  returning id into new_id;
  return new_id;
end
$$;

revoke all on function public.submit_store_help_request(text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_store_help_request(text, text, text, text) to service_role;

-- Admin-controlled behaviour prompt; the Gemini credential remains a Vercel
-- server environment secret and is never stored in Postgres or sent to a client.
create table public.nexa_guide_settings (
  id boolean primary key default true check (id),
  instructions text not null check (char_length(instructions) between 20 and 4000),
  updated_at timestamptz not null default now()
);

insert into public.nexa_guide_settings (id, instructions)
values (true, 'Speak calmly, warmly, and clearly. Help shoppers browse Nexaluxe Homes, compare products, and understand how to use the site. Keep answers concise and useful. Never invent prices, stock, specifications, warranties, delivery promises, or policies. Use only the supplied current catalogue facts; say when something needs confirmation. Offer a direct link when a matching product is supplied. Never ask for passwords or payment card details.')
on conflict (id) do nothing;

alter table public.nexa_guide_settings enable row level security;
revoke all on table public.nexa_guide_settings from public, anon, authenticated;
grant select, update (instructions) on table public.nexa_guide_settings to authenticated;
create policy nexa_guide_settings_admin_read on public.nexa_guide_settings
  for select to authenticated using ((select private.is_nexaluxe_admin_aal2()));
create policy nexa_guide_settings_admin_update on public.nexa_guide_settings
  for update to authenticated using ((select private.is_nexaluxe_admin_aal2()))
  with check ((select private.is_nexaluxe_admin_aal2()));
