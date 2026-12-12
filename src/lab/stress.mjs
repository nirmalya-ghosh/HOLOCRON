import {compare} from './audit.mjs';
export async function stress(pack){
 const measurements=[];
 for(const size of [10,100,500,1000]){
   const input=Array.from({length:size},(_,i)=>i%7-3);
   const start=performance.now();
   const outcome=await compare(pack,input);
   measurements.push({size,milliseconds:Math.round((performance.now()-start)*100)/100,status:outcome.status});
 }
 return measurements;
}

