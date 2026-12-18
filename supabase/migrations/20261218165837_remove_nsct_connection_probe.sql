do $$
begin
  if pg_catalog.to_regclass('public.todos') is not null then
    lock table public.todos in access exclusive mode;
    if pg_catalog.obj_description('public.todos'::regclass, 'pg_class') is distinct from 'nsct-connection-probe-7d68aec2'
      or exists (select 1 from public.todos where title is distinct from 'NSCT Supabase connection successful')
    then raise exception 'Unexpected table or data; refusing to remove it'; end if;
    drop table public.todos;
  end if;
end $$;
notify pgrst, 'reload schema';
