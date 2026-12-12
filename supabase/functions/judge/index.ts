import {createClient} from 'npm:@supabase/supabase-js@2';
import {execute} from './runtime.mjs';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Content-Type':'application/json'};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response(null,{headers});
 if(req.method!=='POST') return response({error:'POST required'},405);
 try{
   const db=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
   const {data:{user}}=await db.auth.getUser((req.headers.get('Authorization')||'').replace(/^Bearer /,''));
   if(!user)return response({error:'Sign in required'},401);
   const body=await req.text();
   if(body.length>40000)return response({error:'Submission too large'},413);
   const payload=JSON.parse(body);
   if(payload.action==='publish'){
     const {title,statement,k,reference,samples,hidden}=payload;
     const valid=(a)=>Array.isArray(a)&&a.length>0&&a.length<=1000&&a.every(n=>Number.isInteger(n)&&Math.abs(n)<=1000);
     if(typeof title!=='string'||!title.trim()||title.length>200||typeof statement!=='string'||typeof reference!=='string'||reference.length>32000||!Number.isInteger(k)||Math.abs(k)>1000000||![samples,hidden].every(group=>Array.isArray(group)&&group.length>0&&group.length<=30&&group.every(valid)))return response({error:'Invalid publication'},400);
     const answers=[];
     for(const input of [...samples,...hidden]){
       try{answers.push({input,expected:await execute(reference,input,k)})}
       catch{return response({error:'Reference failed on a supplied case'},422)}
     }
     const published=await db.rpc('lab_publish_suite',{p_owner:user.id,p_title:title,p_statement:statement,p_k:k,p_samples:answers.slice(0,samples.length),p_hidden:answers.slice(samples.length)});
     if(published.error)throw Error('Publication unavailable');
     return response({id:published.data});
   }
   const {id,problem,code,contest}=payload;
   if(typeof code!=='string'||code.length>32000||!/^[-a-f0-9]{36}$/i.test(id))return response({error:'Invalid submission'},400);
   const prior=await db.from('lab_verdicts').select('verdict').eq('user_id',user.id).eq('id',id).maybeSingle();
   if(prior.data)return response(prior.data);
   if(contest && !['segment-v1','distinct-v1'].includes(problem))return response({error:'Problem is outside this round'},400);
   if(contest){
     const {data:round}=await db.from('lab_contests').select('starts,ends').eq('id',contest).single();
     if(!round||Date.now()<Date.parse(round.starts)||Date.now()>=Date.parse(round.ends))return response({error:'Round is closed'},409);
   }
   const {data:pack,error}=await db.from('lab_official_problems').select('k,cases').eq('id',problem).single();
   if(error)return response({error:'Official suite unavailable'},404);
   let verdict='Accepted';
   for(const row of pack.cases){
     try{if(await execute(code,row.input,pack.k)!==row.expected){verdict='Wrong answer';break}}
     catch(e){if(!['Timeout','Runtime error','Program initialization or syntax error','Return a finite number or a string of at most 1024 characters'].includes(e.message))throw e;verdict=e.message;break}
   }
   const saved=await db.from('lab_verdicts').insert({id,user_id:user.id,problem,code,contest:contest||null,verdict});
   if(saved.error){if(saved.error.code==='23505'){const {data}=await db.from('lab_verdicts').select('verdict').eq('id',id).eq('user_id',user.id).single();if(data)return response(data)}throw Error('Storage unavailable')}
   return response({verdict});
 }catch{return response({error:'Judging infrastructure unavailable'},503)}
});

