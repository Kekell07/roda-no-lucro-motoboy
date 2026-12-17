create table if not exists public.rnl_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.rnl_user_data enable row level security;
revoke all on public.rnl_user_data from anon;
grant select, insert, update, delete on public.rnl_user_data to authenticated;
drop policy if exists "Users can read own Roda no Lucro data" on public.rnl_user_data;
create policy "Users can read own Roda no Lucro data"
 on public.rnl_user_data for select to authenticated
 using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own Roda no Lucro data" on public.rnl_user_data;
create policy "Users can insert own Roda no Lucro data"
 on public.rnl_user_data for insert to authenticated
 with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own Roda no Lucro data" on public.rnl_user_data;
create policy "Users can update own Roda no Lucro data"
 on public.rnl_user_data for update to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own Roda no Lucro data" on public.rnl_user_data;
create policy "Users can delete own Roda no Lucro data"
 on public.rnl_user_data for delete to authenticated
 using ((select auth.uid()) = user_id);
create index if not exists rnl_user_data_updated_at_idx on public.rnl_user_data (updated_at desc);
