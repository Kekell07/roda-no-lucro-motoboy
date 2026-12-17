create table public.rnl_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  premium_active boolean not null default false,
  source_payment_id text unique,
  granted_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.rnl_pix_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_order_id text unique,
  amount_minor integer not null default 1490 check (amount_minor = 1490),
  currency text not null default 'BRL' check (currency = 'BRL'),
  status text not null default 'pending'
    check (status in ('pending','paid','cancelled','refunded','failed')),
  pix_copy_paste text,
  qr_code_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index rnl_pix_payments_user_created_idx
  on public.rnl_pix_payments(user_id, created_at desc);

alter table public.rnl_entitlements enable row level security;
alter table public.rnl_pix_payments enable row level security;

create policy rnl_users_read_own_entitlement
  on public.rnl_entitlements for select to authenticated
  using ((select auth.uid()) = user_id);

create policy rnl_users_read_own_pix_payments
  on public.rnl_pix_payments for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.rnl_entitlements from anon, authenticated;
revoke all on public.rnl_pix_payments from anon, authenticated;
grant select on public.rnl_entitlements to authenticated;
grant select on public.rnl_pix_payments to authenticated;
