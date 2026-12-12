import React,{useMemo,useState} from 'react';
import bundled from '../lab/candidate.js?raw';

function steps(array:number[],k:number){
 let left=0,sum=0,best=Infinity;
 const trace=[];
 for(let right=0;right<array.length;right++){
   sum+=array[right];
   trace.push({action:'Add '+array[right],left,right,sum,best});
   while(left<=right&&sum>=k){
     best=Math.min(best,right-left+1);
     trace.push({action:'Record qualifying window',left,right,sum,best});
     sum-=array[left++];
     trace.push({action:'Remove left element',left,right,sum,best});
   }
 }
 return trace;
}
export function Diagnostics({pack,result}:{pack:any,result:any}){
 const row=result.reduced;
 const [step,setStep]=useState(0);
 const trace=useMemo(()=>row && Array.isArray(row.input)&&row.input.every(Number.isFinite)&&pack.candidate.trim()===bundled.trim()?steps(row.input,pack.k):[],[pack,row]);
 if(!row)return null;
 const frame=trace[Math.min(step,trace.length-1)];
 return <section className="diagnostics"><h3>Failure analysis</h3><p>Original input <code>{JSON.stringify(result.original.input)}</code></p><p>Reduced input <code>{JSON.stringify(row.input)}</code></p><div className="sample"><span>Reference <b>{JSON.stringify(row.expected)??'Unavailable'}</b></span><span>Candidate <b>{JSON.stringify(row.actual)??'Unavailable'}</b></span><strong>{row.status}</strong></div>
 {pack.assumption&&<p>Setter’s hypothesis · {pack.assumption}</p>}
 {frame&&<><h4>Window trace</h4><p>{frame.action}. Window indices {frame.left} through {frame.right}, sum {frame.sum}, shortest seen {Number.isFinite(frame.best)?frame.best:'none'}.</p><label>Execution step {Math.min(step+1,trace.length)} of {trace.length}<input type="range" min="0" max={trace.length-1} value={Math.min(step,trace.length-1)} onChange={e=>setStep(Number(e.target.value))}/></label><p>When the sum is below K, this implementation advances the right boundary. Removing a negative left value can increase the sum, so this decision can skip a qualifying segment.</p></>}
 </section>;
}
export function Regression({result}:{result:any}){
 const [excluded,setExcluded]=useState<number[]>([]);
 const matrix=result.matrix;
 function detected(rows){return result.names.map((name,i)=>({name,caught:rows.some(row=>row.cells[i].status==='Wrong answer')}))}
 const before=detected(matrix),after=detected(matrix.filter((_,i)=>!excluded.includes(i)));
 return <details><summary>Compare coverage with tests removed</summary><p>Uncheck tests to preview their removal from this suite.</p>{matrix.map((row,i)=><label key={i}><input type="checkbox" checked={!excluded.includes(i)} onChange={()=>setExcluded(excluded.includes(i)?excluded.filter(x=>x!==i):[...excluded,i])}/> {JSON.stringify(row.input)}</label>)}
 <p>Known candidates caught by wrong answers · {before.filter(x=>x.caught).length} before / {after.filter(x=>x.caught).length} after</p>
 {after.filter((x,i)=>before[i].caught&&!x.caught).map((x,i)=><p key={i}>{x.name} now survives the retained tests.</p>)}</details>
}
export function Assumptions({pack,onUse}:{pack:any,onUse:(text:string)=>void}){
 const suggestions=[];
 if(/while\s*\([^)]*(?:sum|total)\s*>=/i.test(pack.candidate))suggestions.push('Verify that moving the left boundary is valid when negative values occur.');
 if(/\.sort\s*\(/.test(pack.candidate))suggestions.push('Test whether duplicates change the intended rank and whether sorting changes positional meaning.');
 if(/\b(?:sum|total)\s*>\s*\w/.test(pack.candidate))suggestions.push('Check the exact threshold. A strict comparison may reject equality.');
 return <details><summary>Inspect algorithm assumptions</summary><p>These suggestions come from patterns in the candidate source. Confirm each hypothesis with an audit.</p>{suggestions.length?suggestions.map(s=><p key={s}>{s} <button onClick={()=>onUse(s)}>Use hypothesis</button></p>):<p>No configured pattern matched. Record an assumption manually and run the candidate against the reference.</p>}</details>
}

