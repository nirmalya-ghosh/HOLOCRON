import {assessCandidates} from './quality.mjs';
import {score} from '../../supabase/functions/judge/score.mjs';
import {topics} from '../../supabase/functions/assumption-rank/topics.mjs';
﻿import {compare, valid} from './audit.mjs';
import {eligible} from './contracts.mjs';
import {execute} from './runtime.mjs';

// Each prototype pairs requirement language with an executable student misconception.
const prototypes = [
  {name:'Shrinking a window always lowers its sum.', code:'function solve(a,k){let l=0,s=0,b=Infinity;for(let r=0;r<a.length;r++){s+=a[r];while(l<=r&&s>=k){b=Math.min(b,r-l+1);s-=a[l++]}}return Number.isFinite(b)?b:-1}', probes:k=>[[1,-1,k],[-2,k],[2,-3,k]]},
  {name:'The second sorted position gives the second distinct value.', code:'function solve(a){return [...a].sort((x,y)=>y-x)[1]??"NONE"}', probes:()=>[[1,2,2],[3,3],[-2,-1,-1]]},
  {name:'Each ending position can contribute at most one matching segment.', code:'function solve(a,k){let s=0,n=0;const seen=new Set([0]);for(const x of a){s+=x;if(seen.has(s-k))n++;seen.add(s)}return n}', probes:k=>[[0,k],[0,0,k],[k,0,0]]},
  {name:'Any balance point is acceptable, even when the first is required.', code:'function solve(a){let best=-1,l=0,r=a.reduce((x,y)=>x+y,0);a.forEach((x,i)=>{r-=x;if(l===r)best=i;l+=x});return best}', probes:()=>[[0,0],[0,0,0]]},
  {name:'Consecutive values must appear next to each other in the input.', code:'function solve(a){let n=1,b=1;for(let i=1;i<a.length;i++){n=a[i]===a[i-1]+1?n+1:1;b=Math.max(b,n)}return b}',probes:()=>[[3,1,2],[2,1],[3,2,1,2]]},
  {name:'Negative heights can be treated as zero.', transform:'a.map(x=>Math.max(0,x))',probes:()=>[[-2,0,-2],[-3,1,3]]},
  {name:'An answer exactly at the threshold can be excluded.',transform:'a',k:'k+1',probes:k=>[[k],[k-1,1],[0,k]]},
  {name:'Sorting the input first preserves the answer.',transform:'[...a].sort((x,y)=>x-y)',probes:k=>[[k,-1,1],[2,0,1],[-1,2,-1]]},
  {name:'Repeated values can be discarded before solving.',transform:'[...new Set(a)]',probes:k=>[[k,k],[0,0,k],[1,1,2,2]]}
];
function tokens(text){return new Set((text.toLowerCase().match(/[a-z0-9]+/g)||[]).map(t=>t.replace(/s$/,'')))}
function similarity(a,b){return [...a].filter(x=>b.has(x)).length/Math.sqrt(Math.max(1,a.size*b.size))}
function wrapped(reference,expression,k='k'){return 'function solve(a,k){const reference=(function(){'+reference+'\n;return solve})();return reference('+expression+','+k+')}'}
export async function designTests(pack,hard=false,semantic=[]){
 const words=tokens(pack.title+' '+pack.statement);
 if(!pack.statement?.trim())return [];
 const bestSemantic=Math.max(0,...semantic);
 const ranked=prototypes.map((p,i)=>({...p,rank:similarity(words,tokens(topics[i]))+3*Math.max(0,(semantic[i]||0)-Math.max(0.79,bestSemantic-0.05))})).filter(p=>p.rank>0).sort((a,b)=>b.rank-a.rank).slice(0,4);
 const models=ranked.map(p=>({...p,source:p.code||wrapped(pack.reference,p.transform,p.k)}));
 // Add a reference-specific boundary mutation even for unfamiliar problem vocabulary.
 const boundary=/(>=|<=|===)/.exec(pack.reference);
 if(boundary){const replacement={'>=':'>','<=':'<','===':'!==' }[boundary[0]];
 models.push({name:'The comparison '+boundary[0]+' can be replaced with '+replacement+' without changing the answer.',source:pack.reference.slice(0,boundary.index)+replacement+pack.reference.slice(boundary.index+boundary[0].length),probes:k=>[[k],[0],[k-1,1]]})}
 if(!models.length)models.push({name:'The final input element can be ignored.',source:wrapped(pack.reference,'a.length>1?a.slice(0,-1):a'),probes:k=>[[1,k],[1,2],[0,1]]});
 const results=[];
 const current=new Set((Array.isArray(pack.cases)?pack.cases:[]).map(v=>JSON.stringify(v)));
 let state=hard?7331:42;
 const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
 const generated=[];
 for(let i=0;i<(hard?48:12);i++){
   const value=pack.generator?JSON.parse(await execute(pack.generator,{index:i,seed:hard?7331:42,state},pack.k)):
     Array.from({length:1+rand(hard?18:6)},()=>rand(11)-5);
   generated.push(value);
 }
 for(const model of models){
   const probes=hard?[...generated,...model.probes(pack.k)]:[...model.probes(pack.k),...generated],seen=new Set(),examples=[];
   for(const input of probes){
     const key=JSON.stringify(input);if(seen.has(key)||!await eligible(pack,input,valid))continue;seen.add(key);
     const row=await compare({...pack,candidate:model.source},input);
     if(row.status==='Wrong answer')examples.push({...row,inSuite:current.has(key)});
     if(examples.filter(x=>!x.inSuite).length>=3)break;
   }
   examples.sort((a,b)=>Number(a.inSuite)-Number(b.inSuite)||JSON.stringify(a.input).length-JSON.stringify(b.input).length);
   results.push({name:model.name,source:model.source,examples:examples.slice(0,3)});
 }
 // Scores use the setter's scoring candidates, independently of the inferred model.
 try{
   const {observe,names}=assessCandidates(pack),baseline=[];
   const cache=new Map();
   async function measured(input){
     const key=JSON.stringify(input);
     if(!cache.has(key))cache.set(key,await observe(input));
     return cache.get(key);
   }
   if(!Array.isArray(pack.cases)||pack.cases.length>100)throw Error('Invalid suite');
   for(const input of pack.cases)baseline.push(await measured(input));
   const before=score(baseline,names.length).total;
   for(const model of results){
     for(const example of model.examples){
       const row=await measured(example.input);
       example.alone=score([row],names.length).total;
       example.after=score([...baseline,row],names.length).total;
       example.gain=example.after-before;
     }
     model.examples.sort((a,b)=>Number(a.inSuite)-Number(b.inSuite)||b.gain-a.gain);
   }
 }catch{
   // A verified hypothesis may remain useful when another scoring program cannot run.
 }
 return results;
}
