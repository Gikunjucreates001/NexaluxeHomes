alter table public.products
  add column if not exists door_type text;

alter table public.products
  add constraint products_door_type_valid
  check (door_type is null or door_type in ('interior', 'exterior'));

update public.products
set door_type = case
  when lower(coalesce(name, '')) like '%exterior%' or lower(coalesce(name, '')) like '%steel%' then 'exterior'
  else 'interior'
end
where lower(category) = 'doors' and door_type is null;
