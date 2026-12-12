import {compare,validate,valid} from './audit.mjs';
import {eligible} from './contracts.mjs';
import {execute} from './runtime.mjs';
import {score} from '../../supabase/functions/judge/score.mjs';

function features(input,k){
 const a=Array.isArray(input)?input.filter(Number.isFinite):[];
 return [Math.min(a.length,12)/12,Number(a.some(x=>x<0)),Number(a.includes(0)),
   Number(new Set(a).size<a.length),Number(a.includes(k)),Number(a.reduce((s,x)=>s+x,0)>=k)];
}
// Distance-weighted nearest-neighbor classifier trained on this pack's labeled executions.
function priority(point,observations,baseline){
 const neighbors=observations.map(row=>({row,d:row.features.reduce((s,x,i)=>s+(x-point[i])**2,0)}))
   .sort((a,b)=>a.d-b.d).slice(0,5);
 let weights=0,gain=0;
 for(const {row,d} of neighbors){
   const weight=1/(0.1+d); weights+=weight;
   gain+=weight*(row.caught.filter(id=>!baseline.caught.includes(id)).length+0.1*row.caught.length);
 }
 return gain/Math.max(1,weights)+0.3*(neighbors[0]?.d??1);
}
export function assessCandidates(pack){
 const candidates=[{name:'Primary candidate',source:pack.candidate},...(pack.alternatives||[])];
 if(candidates.length>8||new Set(candidates.map(c=>c.source.trim())).size!==candidates.length)throw Error('Provide 1–8 distinct candidate programs.');
 const names=candidates.map(c=>c.name);
 async function observe(input){
   const caught=[],actual=[];
   let expected;
   for(const [id,c] of candidates.entries()){
     const row=await compare({...pack,candidate:c.source},input);
     if(!['Accepted','Wrong answer'].includes(row.status))throw Error('Cannot score this input: '+row.status);
     if(id && row.expected!==expected)throw Error('Reference returned inconsistent answers.');
     expected=row.expected;actual.push(row.actual);
     if(row.status==='Wrong answer')caught.push(id);
   }
   return {input,expected,actual,caught,features:features(input,pack.k)};
 }
 return {names,observe};
}
export async function reviewQuality(pack,seed=42,progress=()=>{}){
 validate(pack);
 const {names,observe}=assessCandidates(pack);
 const rows=[];
 for(const input of pack.cases)rows.push(await observe(input));
 const baseline=score(rows,names.length), observations=[...rows];
 const seen=new Set(rows.map(r=>JSON.stringify(r.input))),pool=[];
 let state=seed>>>0;
 const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
 for(let i=0;i<160;i++){
   const p=random(7)+1;
   const shapes=[[p,-p,pack.k],[pack.k],[-p,pack.k],[p,p],[0],[0,p,p],[pack.k-1],[pack.k+1],Array.from({length:1+random(9)},()=>random(15)-7)];
   const input=pack.generator?JSON.parse(await execute(pack.generator,{index:i,seed,state},pack.k)):shapes[i%shapes.length];
   const key=JSON.stringify(input);
   if(seen.has(key)||!await eligible(pack,input,valid))continue;
   seen.add(key);pool.push({input,features:features(input,pack.k)});
 }
 const recommendations=[];
 for(let i=0;i<40&&pool.length;i++){
   pool.sort((a,b)=>priority(b.features,observations,baseline)-priority(a.features,observations,baseline));
   const proposal=pool.splice(i%5===0?random(pool.length):0,1)[0];
   const row=await observe(proposal.input); observations.push(row);
   const after=score([...rows,row],names.length),delta=after.total-baseline.total;
   if(delta>0)recommendations.push({...row,individual:score([row],names.length).total,after:after.total,delta,newlyCaught:row.caught.filter(id=>!baseline.caught.includes(id)),newOutput:after.variety>baseline.variety});
   progress(i+1);
 }
 recommendations.sort((a,b)=>b.delta-a.delta||JSON.stringify(a.input).length-JSON.stringify(b.input).length);
 return {quality:true,baseline,names,rows:rows.map((r,index)=>{
   const others=rows.filter((_,i)=>i!==index);
   return {...r,individual:score([r],names.length).total,
     contribution:baseline.total-score(others,names.length).total,
     duplicate:others.some(other=>JSON.stringify(other.input)===JSON.stringify(r.input))};
 }),recommendations:recommendations.slice(0,6),evaluated:observations.length-rows.length};
}
