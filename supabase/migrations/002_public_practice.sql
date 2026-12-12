create table public.lab_releases (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id),
 title text not null check(length(title) between 1 and 200),
 statement text not null check(length(statement)<=32000),
 k integer not null,
 examples jsonb not null check(jsonb_typeof(examples)='array' and octet_length(examples::text)<200000),
 created_at timestamptz not null default now()
);
alter table public.lab_releases enable row level security;
revoke all on public.lab_releases from anon, authenticated;
grant select on public.lab_releases to anon,authenticated;
grant insert on public.lab_releases to authenticated;
create policy published_read on public.lab_releases for select using(true);
create policy published_insert on public.lab_releases for insert to authenticated with check(owner_id=(select auth.uid()));

