import Official from './Official';
import React,{useEffect,useState} from 'react';
import {cloud} from './cloud';
import reference from './reference.js?raw';
import starter from './candidate.js?raw';

const flagship={id:'segment-v1',title:'Shortest Qualifying Segment',statement:'Find the shortest contiguous nonempty segment with sum at least K. Return -1 if none exists.',k:3,examples:[{input:[2,2],expected:2},{input:[1,-1,3],expected:1},{input:[1],expected:-1}],reference};
const distinct={id:'distinct-v1',title:'Second-Largest Distinct Value',statement:'Return the second-largest distinct value or the string NONE.',k:3,examples:[{input:[1,2,2],expected:1},{input:[3,3],expected:'NONE'}],reference:"function solve(a){return [...new Set(a)].sort((x,y)=>y-x)[1]??'NONE'}"};
export default function Practice(){
  const [library,setLibrary]=useState<any[]>([flagship,distinct]),[id,setId]=useState(new URLSearchParams(location.search).get('id')||flagship.id);
  const problem=library.find(p=>p.id===id)||flagship;
  const [query,setQuery]=useState(''),[code,setCode]=useState(''),[history,setHistory]=useState<any[]>([]),[message,setMessage]=useState(''),[running,setRunning]=useState(false);
  useEffect(()=>{cloud.from('lab_releases').select('id,title,statement,k,examples').order('created_at',{ascending:false}).limit(100).then(({data,error})=>{if(data)setLibrary([flagship,distinct,...data]);if(error)setMessage('Community library unavailable. Bundled problems are ready.')})},[]);
  useEffect(()=>{setCode(localStorage.getItem('draft-'+problem.id)??(problem===flagship?starter:'function solve(array, k) {\n  return 0;\n}'));setHistory(JSON.parse(localStorage.getItem('history-'+problem.id)||'[]'))},[problem.id]);
  function submit(){
    const w=new Worker(new URL('./job.worker.ts',import.meta.url),{type:'module'});
    setRunning(true);setMessage('Running public suite');
    w.onerror=()=>{setMessage('Execution unavailable');setRunning(false);w.terminate()};
    w.onmessage=({data})=>{
      setRunning(false);w.terminate();
      if(data.error){setMessage(data.error);return}
      const rows=data.result, verdict=rows.every((r:any)=>r.status==='Accepted')?'Accepted':rows.find((r:any)=>r.status!=='Accepted').status;
      const attempts=[{at:new Date().toISOString(),version:problem.id,code,verdict,rows},...history].slice(0,20);
      setHistory(attempts);setMessage(verdict);localStorage.setItem('history-'+problem.id,JSON.stringify(attempts));
    };
    const lookup='function solve(a){const answers='+JSON.stringify(problem.examples)+';return answers.find(x=>JSON.stringify(x.input)===JSON.stringify(a)).expected}';
    w.postMessage({mode:'suite',pack:{title:problem.title,k:problem.k,candidate:code,reference:problem.reference||lookup,cases:problem.examples.map((x:any)=>x.input)}});
  }
  return <main id="workbench"><header><a className="brand" href="/">◈ Counterexample Lab</a><a href="/workbench">Setter workspace</a></header><h1>Practice</h1><label>Search problems<input value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="toolbar">{library.filter(p=>p.title.toLowerCase().includes(query.toLowerCase())).map(p=><button disabled={running} key={p.id} onClick={()=>{setId(p.id);window.history.replaceState(null,'','?id='+p.id)}}>{p.title}</button>)}</div>
    <h2>{problem.title}</h2><p>{problem.statement}</p><p>K = {problem.k} · Public practice suite · JavaScript</p><textarea aria-label="Solution" className="program" value={code} disabled={running} onChange={e=>{setCode(e.target.value);localStorage.setItem('draft-'+problem.id,e.target.value)}}/><button className="primary" disabled={running} onClick={submit}>Submit for practice</button><p role="status">{message}</p>
    {[flagship.id,distinct.id].includes(problem.id)&&<Official problem={problem.id} code={code}/>}<h2>Submission history</h2>{history.map(h=><details key={h.at}><summary>{h.verdict} · {new Date(h.at).toLocaleString()}</summary><pre>{JSON.stringify(h.rows,null,2)}</pre><pre>{h.code}</pre></details>)}</main>
}

