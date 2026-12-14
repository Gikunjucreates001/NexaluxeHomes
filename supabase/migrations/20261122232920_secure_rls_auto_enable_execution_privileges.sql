-- Keep the optional Supabase event trigger, when installed, executable only by
-- its owner and service role. Some projects do not install this helper.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end
$$;
