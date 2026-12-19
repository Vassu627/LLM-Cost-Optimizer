create table if not exists reports (
  id text primary key,
  created_at timestamptz not null default now(),
  email text,
  payload jsonb not null
);

create index if not exists reports_created_at_idx on reports (created_at desc);