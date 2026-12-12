update public.lab_contests set title='CodeMargiN opening round' where title='Caseproof opening round';
alter table public.lab_releases add column quality_score smallint check (quality_score between 75 and 100);
revoke insert(title,statement,k,examples) on public.lab_releases from authenticated;
create function public.lab_publish_scored(p_owner uuid,p_title text,p_statement text,p_k integer,p_samples jsonb,p_hidden jsonb,p_score smallint)
returns uuid language plpgsql security invoker set search_path='' as $$
declare rid uuid;
begin
 if p_score is null or p_score not between 75 and 100 then raise exception 'Suite below threshold'; end if;
 if jsonb_array_length(p_hidden)>0 then
   rid:=public.lab_publish_suite(p_owner,p_title,p_statement,p_k,p_samples,p_hidden);
   update public.lab_releases set quality_score=p_score where id=rid;
 else
   insert into public.lab_releases(owner_id,title,statement,k,examples,quality_score) values(p_owner,p_title,p_statement,p_k,p_samples,p_score) returning id into rid;
 end if;
 return rid;
end $$;
grant update(quality_score) on public.lab_releases to service_role;
revoke all on function public.lab_publish_scored(uuid,text,text,integer,jsonb,jsonb,smallint) from public,anon,authenticated;
grant execute on function public.lab_publish_scored(uuid,text,text,integer,jsonb,jsonb,smallint) to service_role;
