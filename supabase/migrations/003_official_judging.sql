create table public.lab_official_problems(id text primary key, k int not null, cases jsonb not null);
alter table public.lab_official_problems enable row level security;
revoke all on public.lab_official_problems from public,anon,authenticated;
grant select on public.lab_official_problems to service_role;
insert into public.lab_official_problems values
('segment-v1',3,'[{"input":[2,2],"expected":2},{"input":[1,-1,3],"expected":1},{"input":[1],"expected":-1},{"input":[0,-2,5],"expected":1},{"input":[-4,2,1],"expected":2}]'),
('distinct-v1',3,'[{"input":[1,2,2],"expected":1},{"input":[3,3],"expected":"NONE"},{"input":[-1,-3,-1],"expected":-3}]');
create table public.lab_contests(id uuid primary key default gen_random_uuid(), title text not null, starts timestamptz not null, ends timestamptz not null check(ends>starts));
alter table public.lab_contests enable row level security;
grant select on public.lab_contests to anon, authenticated;
create policy contest_read on public.lab_contests for select using(true);
insert into public.lab_contests(title,starts,ends) values('Counterexample Lab opening round',now(),now()+interval '7 days');
create table public.lab_verdicts(id uuid primary key,user_id uuid not null, problem text not null references public.lab_official_problems(id), contest uuid references public.lab_contests(id), code text not null, verdict text not null, submitted timestamptz not null default now());
alter table public.lab_verdicts enable row level security;
revoke all on public.lab_verdicts from public,anon,authenticated;
grant select on public.lab_verdicts to authenticated;
grant select,insert on public.lab_verdicts to service_role;
create policy own_results on public.lab_verdicts for select to authenticated using(user_id=(select auth.uid()));
create index lab_verdicts_user on public.lab_verdicts(user_id,submitted desc);
create function public.lab_standings(round_id uuid) returns table(entrant text,solved bigint,last_accept timestamptz) language sql stable security definer set search_path='' as $$
select substring(md5(firsts.user_id::text||round_id::text),1,10),count(*),max(firsts.first_accept) from
(select user_id,problem,min(submitted) first_accept from public.lab_verdicts where contest=round_id and verdict='Accepted' group by user_id,problem) firsts
group by firsts.user_id order by count(*) desc,max(firsts.first_accept),firsts.user_id;
$$;

