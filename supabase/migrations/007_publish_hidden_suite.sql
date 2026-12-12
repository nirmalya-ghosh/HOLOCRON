alter table public.lab_releases add column has_official boolean not null default false;
revoke insert on public.lab_releases from authenticated;
grant insert(title,statement,k,examples) on public.lab_releases to authenticated;
grant insert on public.lab_official_problems,public.lab_releases to service_role;
create function public.lab_publish_suite(p_owner uuid,p_title text,p_statement text,p_k integer,p_samples jsonb,p_hidden jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare release_id uuid;
begin
 if jsonb_typeof(p_hidden)<>'array' or jsonb_array_length(p_hidden) not between 1 and 30 then raise exception 'Invalid hidden suite'; end if;
 insert into public.lab_releases(owner_id,title,statement,k,examples,has_official) values(p_owner,p_title,p_statement,p_k,p_samples,true) returning id into release_id;
 insert into public.lab_official_problems(id,k,cases) values(release_id::text,p_k,p_samples||p_hidden);
 return release_id;
end $$;
revoke all on function public.lab_publish_suite(uuid,text,text,integer,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.lab_publish_suite(uuid,text,text,integer,jsonb,jsonb) to service_role;

