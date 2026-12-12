import React,{useEffect,useRef,useState} from 'react';
import {Regression} from './Diagnostics';

export default function SurvivorMatrix({result,pack,config,onRemember,onAdd,replayIndex,previous}:any){
 const [index,setIndex]=useState<number|null>(null),[row,setRow]=useState<any>(null),[status,setStatus]=useState('');
 const worker=useRef<Worker|null>(null);
 function search(i:number,remember:boolean){
   worker.current?.terminate();setIndex(i);setRow(null);setStatus('Searching for a small failing input...');
   const active=new Worker(new URL('../lab/job.worker.ts',import.meta.url),{type:'module'});
   worker.current=active;
   const candidate=i===0?pack.candidate:pack.alternatives[i-1].source;
   active.onmessage=({data})=>{
     if(data.progress||worker.current!==active)return;
     active.terminate();worker.current=null;
     const found=data.result?.reduced;
     if(found?.status==='Wrong answer'){
       setRow(found);setStatus('Verified against the reference.');
       if(remember)onRemember(i);
     }else setStatus(data.error||found?.detail||'No wrong answer found within this search budget.');
   };
   active.onerror=()=>{active.terminate();setStatus('Search could not complete.')};
   active.postMessage({mode:'audit',pack:{...pack,candidate},config});
 }
 useEffect(()=>{
   if(replayIndex!=null&&replayIndex<result.names.length)search(replayIndex,false);
   return()=>worker.current?.terminate();
 },[]);
 const states=result.names.map((_,i)=>result.matrix.some(r=>r.cells[i].status==='Wrong answer')?'Caught':result.matrix.every(r=>r.cells[i].status==='Accepted')?'Survives':'Check verdict');
 const caught=states.filter(s=>s==='Caught').length;
 return <article className="designerPanel"><h3>Detection matrix</h3>
 <p role="status"><b>{caught} of {states.length} caught</b>{previous!=null&&' (previously '+previous+')'}</p>
 <p>Select a surviving approach to search for a smaller input that exposes its mistake.</p>
 <div className="tablewrap"><table><thead><tr><th scope="col">Test input</th>{result.names.map((n,i)=><th scope="col" key={i}>{states[i]==='Survives'?<button onClick={()=>search(i,true)}>{n} · Survives</button>:<span>{n} · {states[i]}</span>}</th>)}</tr></thead>
 <tbody>{result.matrix.map((r,i)=><tr key={i}><th scope="row"><code>{JSON.stringify(r.input)}</code></th>{r.cells.map((cell,j)=><td key={j}><details><summary>{cell.status}</summary><pre>{JSON.stringify(cell,null,2)}</pre></details></td>)}</tr>)}</tbody></table></div>
 {index!=null&&<section><h3>{result.names[index]}</h3><p role="status">{status}</p>{row&&<><p>Input <code>{JSON.stringify(row.input)}</code> · Expected <b>{JSON.stringify(row.expected)}</b> · Returned <b>{JSON.stringify(row.actual)}</b></p><button className="primary" disabled={pack.cases.length>=100} onClick={()=>onAdd(row.input,caught)}>Add failing input to suite</button></>}</section>}
 <Regression key={JSON.stringify(result.matrix)} result={result}/>
 {result.recommendations?.map((r,i)=><p key={i}>{JSON.stringify(r.input)} catches {r.catches.join(', ')} <button onClick={()=>onAdd(r.input,caught)}>Approve and recompute coverage</button></p>)}</article>
}
