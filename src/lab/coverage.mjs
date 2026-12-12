import {compare,runAudit} from './audit.mjs';

export async function coverage(pack,config,progress,baselineOnly=false){
 const candidates=[{name:'Primary',source:pack.candidate},...(pack.alternatives||[])];
 if(candidates.length>8||!candidates.every(c=>typeof c.name==='string'&&typeof c.source==='string'))throw Error('Use at most eight named candidates');
 const rows=[], proposals=new Map();
 for(const [i,c] of candidates.entries()){
   const variant={...pack,candidate:c.source};
   if(baselineOnly){
     const column=[];
     for(const input of pack.cases)column.push(await compare(variant,input));
     rows.push(column);continue;
   }
   const report=await runAudit(variant,config,n=>progress(c.name+' · '+n));
   rows.push(report.baseline);
   if(report.reduced?.status==='Wrong answer')proposals.set(JSON.stringify(report.reduced.input),report.reduced.input);
   progress('Finished '+(i+1)+' / '+candidates.length);
 }
 const survivors=rows.map(column=>column.every(r=>r.status==='Accepted'));
 const recommendations=[];
 for(const input of proposals.values()){
   const evidence=[];
   for(const c of candidates)evidence.push(await compare({...pack,candidate:c.source},input));
   const catches=evidence.flatMap((r,i)=>survivors[i]&&r.status==='Wrong answer'?[candidates[i].name]:[]);
   if(catches.length)recommendations.push({input,catches,evidence});
 }
 recommendations.sort((a,b)=>b.catches.length-a.catches.length||JSON.stringify(a.input).length-JSON.stringify(b.input).length);
 return {coverage:true,names:candidates.map(c=>c.name),matrix:pack.cases.map((input,i)=>({input,cells:rows.map(col=>col[i])})),recommendations};
}

