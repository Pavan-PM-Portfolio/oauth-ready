create table if not exists public.guides (
  slug text primary key,
  guide jsonb not null,
  created_at timestamptz not null default now()
);
-- Only the server's service role key reads or writes. No public policies.
alter table public.guides enable row level security;
