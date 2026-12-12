do $$
declare
 a int[]; v int; best int; total int; left_ix int; right_ix int; second_value int;
begin
 for trial in 1..18 loop
  select array_agg(floor(random()*15-7)::int) into a from generate_series(1,3+floor(random()*8)::int);
  best:=null;
  for left_ix in 1..cardinality(a) loop
   total:=0;
   for right_ix in left_ix..cardinality(a) loop
    total:=total+a[right_ix];
    if total>=3 then best:=least(best,right_ix-left_ix+1); end if;
   end loop;
  end loop;
  update public.lab_official_problems set cases=cases||jsonb_build_array(jsonb_build_object('input',a,'expected',coalesce(best,-1))) where id='segment-v1';
  select distinct x into second_value from unnest(a) x order by x desc offset 1 limit 1;
  update public.lab_official_problems set cases=cases||jsonb_build_array(jsonb_build_object('input',a,'expected',coalesce(to_jsonb(second_value),to_jsonb('NONE'::text)))) where id='distinct-v1';
 end loop;
end $$;

