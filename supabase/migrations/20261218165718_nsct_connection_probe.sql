create table public.todos (title text primary key);
comment on table public.todos is 'nsct-connection-probe-7d68aec2';
alter table public.todos enable row level security;
revoke all on table public.todos from public, anon, authenticated;
grant select on table public.todos to anon, authenticated;
create policy nsct_connection_read on public.todos for select to anon, authenticated using (true);
insert into public.todos (title) values ('NSCT Supabase connection successful');
notify pgrst, 'reload schema';
