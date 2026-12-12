import {score} from './score.mjs';
import {execute} from './runtime.mjs';
import {checkDisclosure} from './request.mjs';
export async function publish(db,user,payload,response){
     const {title,statement,k,reference,samples,hidden}=payload;
     const valid=(a)=>Array.isArray(a)&&a.length>0&&a.length<=1000&&a.every(n=>Number.isInteger(n)&&Math.abs(n)<=1000);
     if(typeof title!=='string'||!title.trim()||title.length>200||typeof statement!=='string'||typeof reference!=='string'||reference.length>32000||!Number.isInteger(k)||Math.abs(k)>1000000||!Array.isArray(hidden)||(payload.action==='publish' && !hidden.length)||(payload.action==='publish-practice' && hidden.length)||!samples?.length||![samples,hidden].every(group=>Array.isArray(group)&&group.length<=30&&group.every(valid)))return response({error:'Invalid publication'},400);
     checkDisclosure(samples,hidden);
     const candidates=payload.candidates;
     if(!Array.isArray(candidates)||!candidates.length||candidates.length>8||!candidates.every(s=>typeof s==='string'&&s.trim()&&s.length<=32000)||new Set(candidates.map(s=>s.trim())).size!==candidates.length)return response({error:'Provide 1–8 distinct candidate programs.'},400);
     const qualityRows=[];
     const answers=[];
     for(const input of [...samples,...hidden]){
       try{
         const expected=await execute(reference,input,k),caught=[];
         for(const [i,source] of candidates.entries()){
           if(await execute(source,input,k)!==expected)caught.push(i);
         }
         answers.push({input,expected});qualityRows.push({expected,caught});
       }
       catch{return response({error:'Reference or candidate could not be evaluated on a supplied case'},422)}
     }
     const rating=score(qualityRows,candidates.length);
     if(!rating.accepted){
       const missed=candidates.length-rating.caught.length;
       const reasons=[];
       if(missed)reasons.push(missed+' of '+candidates.length+' candidate programs still match the reference on every submitted input.');
       if(rating.variety<20)reasons.push('All tests produce the same expected answer.');
       return response({error:'Suite rejected at '+rating.total+'/100 (75 required). '+reasons.join(' ')+' Use the test case designer to address these gaps.'},422);
     }
     const published=await db.rpc('lab_publish_scored',{p_score:rating.total,p_owner:user.id,p_title:title,p_statement:statement,p_k:k,p_samples:answers.slice(0,samples.length),p_hidden:answers.slice(samples.length)});
     if(published.error)throw Error('Publication unavailable');
     return response({id:published.data,score:rating.total});
   }
