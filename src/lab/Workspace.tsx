import Navigation from '../platform/Navigation';
import Quality from '../platform/Quality';
import Publish from '../platform/Publish';
import {Diagnostics,Regression,Assumptions} from '../platform/Diagnostics';
import Ready from './Ready';
import Review from './Review';
import {archive} from './archive';
import React,{useEffect,useRef,useState} from 'react';
import {cloud} from './cloud';
import reference from './reference.js?raw'; import candidate from './candidate.js?raw';

const initial={title:'Shortest Qualifying Segment',statement:'Return the shortest nonempty segment with sum at least K, or -1.',assumption:'Removing the left value decreases the window sum.',k:3,cases:[[2,2]],reference,candidate};
type Pack=typeof initial & {alternatives?:{name:string,source:string}[]} & Partial<Record<'validator'|'generator'|'reducer'|'checker'|'oracle',string>>;
const draftId=new URLSearchParams(location.search).get('draft');
const draftKey=draftId && /^[a-f0-9-]{36}$/.test(draftId)?'cp-audit-'+draftId:'lab-draft-v2';
function restore():Pack {
  try{return JSON.parse(localStorage.getItem(draftKey)||'null')||initial}catch{return initial}
}
export default function Workspace(){
  const [pack,setPack]=useState(restore),[suite,setSuite]=useState(()=>JSON.stringify(pack.cases)),[custom,setCustom]=useState('[1,-1,3]');
  const [config,setConfig]=useState({seed:42,budget:100,strategy:'mixed'}),[result,setResult]=useState<any>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [email,setEmail]=useState(''),[user,setUser]=useState(''),[snapshots,setSnapshots]=useState<any[]>([]);
  const [saved,setSaved]=useState<any[]>([]); const worker=useRef<Worker|null>(null);
  useEffect(()=>{try{localStorage.setItem(draftKey,JSON.stringify(pack))}catch{setMessage('Draft storage unavailable')}},[pack]);
  useEffect(()=>{const {data}=cloud.auth.onAuthStateChange((_,s)=>{setUser(s?.user ? s.user.email+' · Account ID '+s.user.id : '');setSnapshots([])});return ()=>{data.subscription.unsubscribe();worker.current?.terminate()}},[]);
  function edit(key:keyof Pack,value:any){setPack(old=>({...old,[key]:value}));setResult(null)}
  function open(p:Pack){setPack(p);setSuite(JSON.stringify(p.cases));setResult(null)}
  function stop(){worker.current?.terminate();worker.current=null;setBusy(false)}
  function launch(mode:string,p=pack,c=config){
    stop();setMessage('Running…');setResult(null);
    try {
      const input=mode==='custom'?JSON.parse(custom):null;
      const active=new Worker(new URL('./job.worker.ts',import.meta.url),{type:'module'});
      worker.current=active;setBusy(true);
      active.onerror=()=>{stop();setMessage('Execution worker failed to load')};
      active.onmessage=({data})=>{
        if(data.progress){setMessage('Checked '+data.progress+' generated inputs');return}
        stop();setResult(data.result);if(data.result?.format) archive('save',data.result).catch(()=>setMessage('Run completed but local history is unavailable'));setMessage(data.error||'Run complete');
      };
      active.postMessage({mode,pack:p,config:c,input});
    }catch(e){stop();setMessage(String(e))}
  }
  async function action(fn:()=>Promise<void>){try{await fn()}catch(e){setMessage(String(e))}}
  function download(){const u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='audit-replay.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),500)}
  return <><Navigation/><main id="workbench"><div className="studioHeading"><p className="overline">Setter Studio</p><Ready/></div><h1>Problem workspace</h1><p>Define a problem and compare two JavaScript implementations. The default format accepts integer arrays. Advanced settings support custom JSON inputs. Each program defines solve(array, k) and returns a number or a short string.</p>
    <nav className="sectionNav" aria-label="Workspace sections"><a href="#definition">Problem and programs</a><a href="#evaluation">Evaluate tests</a><a href="#snapshots">Save and publish</a></nav><fieldset id="definition" disabled={busy}><legend>Problem and tests</legend>
    <label>Problem title<input value={pack.title} onChange={e=>edit('title',e.target.value)}/></label>
    <label>Statement<textarea value={pack.statement} onChange={e=>edit('statement',e.target.value)}/></label>
    <label>Candidate assumption<input value={pack.assumption} onChange={e=>edit('assumption',e.target.value)}/></label>
    <Assumptions pack={pack} onUse={text=>edit('assumption',text)}/><label>K<input type="number" value={pack.k} onChange={e=>edit('k',Number(e.target.value))}/></label>
    <label>Baseline suite (JSON arrays)<input value={suite} onChange={e=>{setSuite(e.target.value);setResult(null);try{edit('cases',JSON.parse(e.target.value))}catch{edit('cases',[])}}}/></label>
    <div className="packs">{(['reference','candidate'] as const).map(key=><label key={key}>{key==='reference'?'Reference solution':'Candidate solution'}<textarea className="program" value={pack[key]} onChange={e=>edit(key,e.target.value)}/><input aria-label={'Upload '+key} type="file" accept=".js,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>32000)throw Error('Maximum 32 KB');edit(key,await f.text())})}}/></label>)}</div>
    <details><summary>Additional candidate programs</summary>{(pack.alternatives||[]).map((c,i)=><label key={i}>Candidate {i+2}<input value={c.name} onChange={e=>edit('alternatives',pack.alternatives.map((old,j)=>j===i?{...old,name:e.target.value}:old))}/><textarea className="program" value={c.source} onChange={e=>edit('alternatives',pack.alternatives.map((old,j)=>j===i?{...old,source:e.target.value}:old))}/><button onClick={()=>edit('alternatives',pack.alternatives.filter((_,j)=>j!==i))}>Remove candidate</button></label>)}<button disabled={(pack.alternatives||[]).length>=7} onClick={()=>edit('alternatives',[...(pack.alternatives||[]),{name:'Candidate '+((pack.alternatives||[]).length+2),source:'function solve(array,k){return -1}'}])}>Add candidate</button></details><details><summary>Advanced problem rules</summary><p>Each optional hook defines solve(value, k). Validator and checker return 1 for success. Generator and reducer return JSON text.</p>{([['validator','Validator · receives input'],['generator','Generator · receives {index,seed,state}'],['reducer','Reducer · returns a JSON list of smaller inputs'],['checker','Checker · receives {input,expected,actual}'],['oracle','Independent reference · returns an answer']] as const).map(([key,label])=><label key={key}>{label}<textarea value={pack[key]||''} onChange={e=>edit(key,e.target.value)}/></label>)}</details><label>Custom input<input value={custom} onChange={e=>setCustom(e.target.value)}/></label><button onClick={()=>launch('custom')}>Run custom input</button> <button onClick={()=>launch('suite')}>Run baseline suite</button>
    </fieldset><fieldset id="evaluation" disabled={busy}><legend>Discover a counterexample</legend><div className="toolbar">
    <label>Strategy<select value={config.strategy} onChange={e=>setConfig({...config,strategy:e.target.value})}>{['mixed','signed','boundary','duplicates','random','exhaustive'].map(x=><option key={x}>{x}</option>)}</select></label>
    {(['seed','budget'] as const).map(key=><label key={key}>{key}<input type="number" value={config[key]} onChange={e=>setConfig({...config,[key]:Number(e.target.value)})}/></label>)}
    <button onClick={()=>launch('quality')}>Score tests and recommend improvements</button><button onClick={()=>launch('coverage')}>Compare candidate coverage</button><button onClick={()=>launch('stress')}>Measure stress cases</button><button className="primary" onClick={()=>launch('audit')}>Run audit</button></div></fieldset>
    {busy&&<button onClick={()=>{stop();setMessage('Cancelled')}}>Cancel</button>}<p role="status">{message}</p>
    {result?.quality&&<Quality result={result} apply={input=>{const next={...pack,cases:[...pack.cases,input]};open(next);launch('quality',next)}}/>}{result?.coverage&&<article><h2>Candidate coverage</h2><div className="tablewrap"><table><thead><tr><th>Test</th>{result.names.map((n,i)=><th key={i}>{n}</th>)}</tr></thead><tbody>{result.matrix.map((row,i)=><tr key={i}><td>{JSON.stringify(row.input)}</td>{row.cells.map((cell,j)=><td key={j}><details><summary>{cell.status}</summary><pre>{JSON.stringify(cell,null,2)}</pre></details></td>)}</tr>)}</tbody></table></div><Regression key={JSON.stringify(result.matrix)} result={result}/><h3>Recommended additions</h3>{result.recommendations.length===0&&<p>No new discrepancy within this budget.</p>}{result.recommendations.map((r,i)=><p key={i}>{JSON.stringify(r.input)} detects {r.catches.join(', ')} <button onClick={()=>{const p={...pack,cases:[...pack.cases,r.input]};open(p);launch('coverage',p)}}>Approve and recompute coverage</button></p>)}</article>}
    {result&&!result.quality&&!result.coverage&&<article><h2>Execution evidence</h2>{(Array.isArray(result)?result:result.baseline).map((r:any,i:number)=><pre key={i}>{JSON.stringify(r)}</pre>)}
    {result.format&&<><p>{result.checked} generated inputs checked.</p>{result.original&&<Diagnostics key={JSON.stringify(result.reduced)} pack={pack} result={result}/>}
    {result.reduced?.status==='Wrong answer'&&<button onClick={()=>{const p={...pack,cases:[...pack.cases,result.reduced.input]};open(p);launch('suite',p)}}>Approve and rerun</button>} <button onClick={download}>Export reproducible run</button></>}</article>}
    <button disabled={busy} onClick={()=>action(async()=>{const rows=await archive('list');setSaved(rows);setMessage(rows.length+' saved audits')})}>Open local audit history</button>{saved.map(s=><p key={s.id}><button disabled={busy} onClick={()=>{open(s.report.pack);setConfig(s.report.config);launch('audit',s.report.pack,s.report.config)}}>Replay {s.report.pack.title} · {s.at}</button></p>)}<label>Replay audit file<input disabled={busy} type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>250000)throw Error('Replay exceeds 250 KB');const r=JSON.parse(await f.text());if(r.format!==2||typeof r.pack?.reference!=='string'||typeof r.pack?.candidate!=='string'||!Array.isArray(r.pack?.cases)||!r.config)throw Error('Invalid audit file');open(r.pack);setConfig(r.config);launch('audit',r.pack,r.config)})}}/></label>
    <fieldset id="snapshots" disabled={busy}><legend>Private cloud snapshots</legend>{user?<><p>{user}</p><Publish pack={pack}/><button onClick={()=>action(async()=>{const {error}=await cloud.from('lab_projects').insert({title:pack.title,pack});if(error)throw Error(error.message);setMessage('Saved private snapshot')})}>Save snapshot</button> <button onClick={()=>action(async()=>{const {data,error}=await cloud.from('lab_projects').select('id,title,pack,created_at').order('created_at',{ascending:false}).limit(50);if(error)throw Error(error.message);setSnapshots(data);setMessage(data.length+' snapshots')})}>Load snapshots</button> <button onClick={()=>cloud.auth.signOut()}>Sign out</button>{snapshots.map(s=><div key={s.id}><button onClick={()=>open(s.pack)}>{s.title} · {new Date(s.created_at).toLocaleString()}</button><Review project={s.id}/></div>)}</>:<><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><button onClick={()=>action(async()=>{const {error}=await cloud.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/workbench'}});if(error)throw Error(error.message);setMessage('Check your email for the sign-in link')})}>Email sign-in link</button></>}</fieldset></main></>
}

