import {execute} from './runtime.mjs';

export function boundedJSON(value){
  try{return value!==undefined && JSON.stringify(value).length<=8192}catch{return false}
}
export async function eligible(pack,input,defaultValidator){
  if(!pack.validator) return defaultValidator(input);
  if(!boundedJSON(input)) return false;
  return await execute(pack.validator,input,pack.k)===1;
}
export async function proposals(pack,input){
  if(pack.reducer){
    const raw=await execute(pack.reducer,input,pack.k);
    const list=JSON.parse(raw);
    if(!Array.isArray(list)||list.length>64) throw Error('Reducer must return a JSON list with at most 64 trials');
    return list.filter(x=>JSON.stringify(x).length<JSON.stringify(input).length);
  }
  if(!Array.isArray(input))return [];
  return input.map((_,j)=>input.filter((_,i)=>i!==j));
}

