import {execute} from './runtime.mjs';
import {verifyRetry} from './request.mjs';
export async function submit(db,user,payload,response){
   const {id,problem,code,contest}=payload;
   if(typeof code!=='string'||code.length>32000||!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||typeof problem!=='string'||problem.length>100)return response({error:'Invalid submission'},400);
   const prior=await db.from('lab_verdicts').select('verdict,code,problem,contest').eq('user_id',user.id).eq('id',id).maybeSingle();
   if(prior.error)throw Error('Submission lookup failed');
   if(prior.data)return response(verifyRetry(prior.data,payload));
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
   if(saved.error){if(saved.error.code==='23505'){const {data}=await db.from('lab_verdicts').select('verdict,code,problem,contest').eq('id',id).eq('user_id',user.id).single();if(data)return response(verifyRetry(data,payload))}throw Error('Storage unavailable')}
   return response({verdict});
}
