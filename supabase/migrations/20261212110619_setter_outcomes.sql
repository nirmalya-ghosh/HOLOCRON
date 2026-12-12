create schema if not exists lab_analytics;
revoke all on schema lab_analytics from public,anon,authenticated;
create table lab_analytics.problem_opens (
  problem text references public.lab_official_problems(id),
  student uuid references auth.users(id) on delete cascade,
  opened timestamptz not null default now(),
  primary key (problem,student)
);
alter table lab_analytics.problem_opens enable row level security;
create index lab_verdicts_problem_attempt on public.lab_verdicts(problem,user_id,submitted,id);

-- The private functions only expose the current student's start or release-level counts.
create function lab_analytics.mark_open(p_problem text) returns void
language sql security definer set search_path='' as $$
  insert into lab_analytics.problem_opens(problem,student)
  select id,auth.uid() from public.lab_official_problems
  where id=p_problem and auth.uid() is not null
  on conflict do nothing;
$$;
create function lab_analytics.outcomes(p_problem text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if p_problem not in ('segment-v1','distinct-v1') and not exists (
   select 1 from public.lab_releases where id::text=p_problem and owner_id=auth.uid() and has_official
 ) then raise exception 'Release unavailable'; end if;
 return (
 with ranked as (
   select user_id,submitted,verdict,row_number() over(partition by user_id order by submitted,id) as attempt
   from public.lab_verdicts where problem=p_problem
 ), students as (
   select user_id,count(*) as tries,count(*) filter(where verdict='Accepted') as accepted,
     bool_or(attempt=1 and verdict='Accepted') as first_pass,min(submitted) as first_attempt,
     min(submitted) filter(where verdict='Accepted') as solved_at
   from ranked group by user_id
 )
 select jsonb_build_object('students',count(*),'attempts',coalesce(sum(tries),0),
   'accepted',coalesce(sum(accepted),0),'firstPass',count(*) filter(where first_pass),
   'timed',count(*) filter(where opened<=first_attempt and (solved_at is not null or now()>=opened+interval '10 minutes')),
   'fast',count(*) filter(where opened<=first_attempt and solved_at<=opened+interval '10 minutes'))
 from students left join lab_analytics.problem_opens o on o.problem=p_problem and o.student=user_id
 );
end $$;
revoke all on all functions in schema lab_analytics from public;
grant usage on schema lab_analytics to anon,authenticated;
grant execute on function lab_analytics.mark_open(text) to authenticated;
grant execute on function lab_analytics.outcomes(text) to anon,authenticated;
create function public.lab_mark_problem_open(p_problem text) returns void
language sql security invoker set search_path='' as $$select lab_analytics.mark_open(p_problem)$$;
create function public.lab_problem_outcomes(p_problem text) returns jsonb
language sql stable security invoker set search_path='' as $$select lab_analytics.outcomes(p_problem)$$;
revoke all on function public.lab_mark_problem_open(text),public.lab_problem_outcomes(text) from public,anon,authenticated;
grant execute on function public.lab_mark_problem_open(text) to authenticated;
grant execute on function public.lab_problem_outcomes(text) to anon,authenticated;
