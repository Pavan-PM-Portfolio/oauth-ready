create table if not exists public.guides (
  slug text primary key,
  guide jsonb not null,
  created_at timestamptz not null default now()
);
-- Only the server's secret key reads or writes. There are no public policies.
alter table public.guides enable row level security;
revoke all on public.guides from anon, authenticated;
grant select, insert on public.guides to service_role;
