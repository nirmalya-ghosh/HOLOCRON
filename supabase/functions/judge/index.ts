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
   const {id,problem,code,contest}=JSON.parse(body);
   if(typeof code!=='string'||code.length>32000||!/^[-a-f0-9]{36}$/i.test(id))return response({error:'Invalid submission'},400);
   const prior=await db.from('lab_verdicts').select('verdict').eq('user_id',user.id).eq('id',id).maybeSingle();
   if(prior.data)return response(prior.data);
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

