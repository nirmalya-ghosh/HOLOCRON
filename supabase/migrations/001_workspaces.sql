create table public.lab_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check(length(title) between 1 and 200),
  pack jsonb not null check(octet_length(pack::text)<=250000),
  created_at timestamptz not null default now()
);
alter table public.lab_projects enable row level security;
revoke all on public.lab_projects from anon, authenticated;
grant select,insert,delete on public.lab_projects to authenticated;
create policy own_snapshots on public.lab_projects for all to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
create index lab_projects_owner on public.lab_projects(owner_id,created_at desc);

