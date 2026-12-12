import SubmissionInsights from './SubmissionInsights';
import SourceEditor,{Highlight} from './SourceEditor'; import RunInsights from './RunInsights';
import React,{useEffect,useRef,useState} from 'react';
import Library,{Bar,useProblems} from './Library';
import {Problem,historyFor} from './catalog';
import Official from '../lab/Official';
import candidate from '../lab/candidate.js?raw';

function Solver({problem}:{problem:Problem}){
 const starter=problem.id==='segment-v1'?candidate:'function solve(array, k) {\n  // Return your answer here.\n  return 0;\n}';
 const [code,setCode]=useState(()=>localStorage.getItem('draft-'+problem.id)??starter);
 const [input,setInput]=useState(JSON.stringify(problem.examples[0]?.input)),[tab,setTab]=useState('Description'),[rows,setRows]=useState<any[]>([]),[attempts,setAttempts]=useState(()=>historyFor(problem.id));
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[reset,setReset]=useState(false);
 const worker=useRef<Worker|null>(null);
 useEffect(()=>{localStorage.setItem('cp-last',problem.id);return()=>worker.current?.terminate()},[problem.id]);
 function save(value:string){setCode(value);localStorage.setItem('draft-'+problem.id,value)}
 function run(mode:'custom'|'suite'){
   if(worker.current)return;
   try{
     const custom=mode==='custom'?JSON.parse(input):undefined;
     if(mode==='custom'&&!problem.reference&&!problem.examples.some(x=>JSON.stringify(x.input)===JSON.stringify(custom)))throw Error('This published release provides answers for its listed examples only.');
     const active=new Worker(new URL('../lab/job.worker.ts',import.meta.url),{type:'module'});worker.current=active;
     const finish=()=>{active.terminate();worker.current=null;setBusy(false)};
     setBusy(true);setRows([]);setStatus('Running…');
     active.onerror=()=>{finish();setStatus('Execution unavailable. Retry the run.')};
     active.onmessage=({data})=>{
       finish();
       if(data.error){setStatus(data.error);return}
       const results=data.result;
       const verdict=results.find(r=>r.status!=='Accepted')?.status||'Accepted';
       setRows(results);setStatus(verdict);
       if(mode==='suite'){
         const next=[{at:new Date().toISOString(),version:problem.id,code,verdict,rows:results},...attempts].slice(0,20);
         setAttempts(next);localStorage.setItem('history-'+problem.id,JSON.stringify(next));
       }
     };
     const lookup='function solve(input){return '+JSON.stringify(problem.examples)+'.find(x=>JSON.stringify(x.input)===JSON.stringify(input)).expected}';
     active.postMessage({mode,input:custom,pack:{title:problem.title,k:problem.k,reference:problem.reference||lookup,candidate:code,cases:problem.examples.map(x=>x.input),...(!problem.reference?{validator:'function solve(){return 1}'}:{})}});
   }catch(e){setStatus(String(e))}
 }
 function audit(){
   const pack={title:problem.title,statement:problem.statement,assumption:'Review the assumptions made by this candidate.',k:problem.k,cases:[problem.examples[0].input],reference:problem.reference,candidate:code};
   const id=crypto.randomUUID();localStorage.setItem('cp-audit-'+id,JSON.stringify(pack));location.assign('/workbench?draft='+id);
 }
 return <><Bar/><main className="platform"><a className="backlink" href="/practice">← Problem library</a><div className="solverTitle"><h1>{problem.title}</h1><span>{problem.difficulty} · {problem.topic}{problem.quality_score!=null && " · Published test quality "+problem.quality_score+"/100"}</span></div>
 <div className="solveGrid"><section className="cpPanel"><div className="tabs">{['Description','Hints','Editorial','History'].map(t=><button aria-pressed={t===tab} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>
 {tab==='Description'&&<><h2>Problem</h2><p>{problem.statement}</p><h3>Function contract</h3><p>Implement <code>solve(array, k)</code>. Return a number or string. This suite uses K = {problem.k}.</p>{problem.reference&&<p>Input contains 1 to 1,000 integers in the range −1,000 to 1,000.</p>}<h3>Examples</h3>{problem.examples.map((x,i)=><div className="sample" key={i}><code>{JSON.stringify(x.input)} → {JSON.stringify(x.expected)}</code><button onClick={()=>setInput(JSON.stringify(x.input))}>Use input</button></div>)}</>}
 {tab==='Hints'&&<><h2>Hints</h2>{problem.hints.length?problem.hints.map((h,i)=><details key={h}><summary>Hint {i+1}</summary><p>{h}</p></details>):<p>The setter has not published hints.</p>}</>}
 {tab==='Editorial'&&<><h2>Approach and complexity</h2><p>{problem.editorial||'No editorial has been published for this release.'}</p></>}
 {tab==='History'&&<><h2>Submission history</h2><SubmissionInsights attempts={attempts}/>{!attempts.length&&<p>No practice submissions yet.</p>}{attempts.map(a=><details key={a.at}><summary>{a.verdict} · {new Date(a.at).toLocaleString()}</summary><pre className="archivedCode"><Highlight value={a.code}/></pre><RunInsights rows={a.rows}/></details>)}</>}</section>
 <section className="cpPanel editorPanel"><div className="editorHead"><h2>Code editor</h2><span>JavaScript</span></div><SourceEditor name="Solution" disabled={busy} value={code} change={save}/><div className="editorHead"><small>Draft saved on this device</small><button disabled={busy} onClick={()=>setReset(!reset)}>Reset code</button></div>{reset&&<p>Replace this draft with starter code? <button onClick={()=>{save(starter);setReset(false)}}>Replace draft</button> <button onClick={()=>setReset(false)}>Keep draft</button></p>}
 <label>Test input (JSON)<input value={input} onChange={e=>setInput(e.target.value)}/></label><div className="toolbar"><button disabled={busy} onClick={()=>run('custom')}>Run input</button><button className="primary" disabled={busy} onClick={()=>run('suite')}>Submit for practice</button>{busy&&<button onClick={()=>{worker.current?.terminate();worker.current=null;setBusy(false);setStatus('Cancelled')}}>Cancel</button>}</div><p role="status">{status}</p><RunInsights rows={rows}/>
 {problem.reference&&<button onClick={audit}>Audit this solution in Setter Studio →</button>}</section></div>
 {(problem.has_official||['segment-v1','distinct-v1'].includes(problem.id))&&<Official key={problem.id} problem={problem.id} code={code}/>}</main></>
}
export default function Practice(){
 const {items,state}=useProblems(),id=new URLSearchParams(location.search).get('id');
 if(!id)return <Library items={items} state={state}/>;
 const p=items.find(x=>x.id===id);
 return p?<Solver key={id} problem={p}/>:<><Bar/><main><p>{state==='loading'?'Loading release…':'Problem unavailable.'}</p><a href="/practice">Back to library</a></main></>
}

