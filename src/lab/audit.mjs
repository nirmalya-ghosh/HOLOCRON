import {boundedJSON,eligible,proposals} from './contracts.mjs';
import {execute} from './runtime.mjs';
export function validate(pack) {
  if (!pack || typeof pack.title !== 'string' || !pack.title.trim()) throw Error('Enter a title');
  for (const name of ['reference','candidate']) if (typeof pack[name] !== 'string' || pack[name].length > 32000) throw Error('Invalid program');
  if (!Number.isInteger(pack.k) || Math.abs(pack.k)>1000000) throw Error('Invalid K');
  if (!Array.isArray(pack.cases) || !pack.cases.length || pack.cases.length>100 || !pack.cases.every(pack.validator?boundedJSON:valid)) throw Error('Suite must contain 1–100 nonempty arrays of at most 1000 integers between -1000 and 1000');
}
export function valid(a) {
  return Array.isArray(a) && a.length>0 && a.length<=1000 && a.every(x=>Number.isInteger(x)&&Math.abs(x)<=1000);
}
export async function compare(pack,input,metrics=undefined) {
  if (!await eligible(pack,input,valid)) return {input,status:'Invalid input'};
  let expected;
  try { expected=await execute(pack.reference,input,pack.k); if(pack.oracle && await execute(pack.oracle,input,pack.k)!==expected) return {input,status:'Inconclusive',detail:'Independent reference disagrees'}; }
  catch(e) { return {input,status:'Inconclusive',detail:'Reference: '+e.message}; }
  try {
    const actual=await execute(pack.candidate,input,pack.k,metrics);
    let pass=actual===expected; if(pack.checker){try{pass=await execute(pack.checker,{input,expected,actual},pack.k)===1}catch(e){return {input,status:'Inconclusive',detail:'Output checker failed'}}} return {input,expected,actual,status:pass?'Accepted':'Wrong answer'};
  } catch(e) { return {input,expected,status:e.message}; }
}
export async function runAudit(pack,config,progress=()=>{}) {
  validate(pack);
  const {seed,budget,strategy}=config;
  if(!Number.isInteger(seed)||!Number.isInteger(budget)||budget<1||budget>5000) throw Error('Budget must be 1–5000');
  let state=seed>>>0;
  const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
  const baseline=[];
  for(const input of pack.cases) baseline.push(await compare(pack,input));
  const report={format:2,pack:structuredClone(pack),config:{...config},runtime:'QuickJS 0.32',baseline,checked:0,original:null,reduced:null};
  if(baseline.some(row=>row.status!=='Accepted')) return report;
  for(let i=0;i<budget;i++){
    const pivot=1+random(5);
    // Enumerate shorter arrays first over {-1,0,1}; each array occurs once.
    let index=i,length=1,count=3;
    while(index>=count){index-=count;length++;count*=3}
    const exhaustive=Array.from({length},()=>{const digit=index%3;index=Math.floor(index/3);return digit-1});
    const shapes={signed:[pivot,-pivot,pack.k],boundary:[pack.k+i%3-1],duplicates:[pivot-1,pivot,pivot],random:Array.from({length:1+random(12)},()=>random(15)-6),exhaustive};
    const input=pack.generator?JSON.parse(await execute(pack.generator,{index:i,seed,state},pack.k)):shapes[strategy==='mixed'?Object.keys(shapes)[i%4]:strategy];
    if(input===undefined) throw Error('Unknown strategy');
    if (!await eligible(pack,input,valid)) continue;
    const row=await compare(pack,input);
    report.checked++;
    progress(report.checked);
    if(row.status==='Accepted') continue;
    report.original=row; report.reduced=row;
    if(row.status!=='Wrong answer') break;
    let changed=true, attempts=0;
    while(changed && attempts<256){
      changed=false;
      for(const trial of await proposals(pack,report.reduced.input)){
        if(++attempts>256) break;
        const next=await compare(pack,trial);
        if(next.status==='Wrong answer'){report.reduced=next;changed=true;break}
      }
    }
    if(!Array.isArray(report.reduced.input)||!report.reduced.input.every(Number.isFinite)) break;
    for(let j=0;j<report.reduced.input.length;j++) {
      for(const value of [0,-1,1]) {
        if(Math.abs(value)>=Math.abs(report.reduced.input[j])) continue;
        const trial=[...report.reduced.input];trial[j]=value;
        const next=await compare(pack,trial);
        if(next.status==='Wrong answer') report.reduced=next;
      }
    }
    break;
  }
  return report;
}

