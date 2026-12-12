create table public.lab_reviewers(project_id uuid references public.lab_projects(id) on delete cascade, reviewer_id uuid references auth.users(id) on delete cascade,primary key(project_id,reviewer_id));
alter table public.lab_reviewers enable row level security;
grant select,insert,delete on public.lab_reviewers to authenticated;
create function public.lab_owns(p uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.lab_projects where id=p and owner_id=auth.uid())$$;
create policy manage_reviewers on public.lab_reviewers for all to authenticated using(public.lab_owns(project_id)) with check(public.lab_owns(project_id));
create policy own_membership on public.lab_reviewers for select to authenticated using(reviewer_id=(select auth.uid()));
create policy reviewer_read on public.lab_projects for select to authenticated using(exists(select 1 from public.lab_reviewers where project_id=id and reviewer_id=(select auth.uid())));
create table public.lab_reviews(id uuid primary key default gen_random_uuid(),project_id uuid references public.lab_projects(id) on delete cascade, author uuid default auth.uid() references auth.users(id),body text not null check(length(body) between 1 and 2000),created_at timestamptz default now());
alter table public.lab_reviews enable row level security;
grant select,insert on public.lab_reviews to authenticated;
create policy view_comments on public.lab_reviews for select to authenticated using(exists(select 1 from public.lab_projects p where p.id=project_id));
create policy post_comments on public.lab_reviews for insert to authenticated with check(author=(select auth.uid()) and exists(select 1 from public.lab_projects p where p.id=project_id));

