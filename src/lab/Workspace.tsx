import React,{useEffect,useRef,useState} from 'react';
import {cloud} from './cloud';
import reference from './reference.js?raw'; import candidate from './candidate.js?raw';

const initial={title:'Shortest Qualifying Segment',statement:'Return the shortest nonempty segment with sum at least K, or -1.',assumption:'Removing the left value decreases the window sum.',k:3,cases:[[2,2]],reference,candidate};
type Pack=typeof initial;
function restore():Pack {
  try{return JSON.parse(localStorage.getItem('lab-draft-v2')||'null')||initial}catch{return initial}
}
export default function Workspace(){
  const [pack,setPack]=useState(restore),[suite,setSuite]=useState(()=>JSON.stringify(pack.cases)),[custom,setCustom]=useState('[1,-1,3]');
  const [config,setConfig]=useState({seed:42,budget:100,strategy:'mixed'}),[result,setResult]=useState<any>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [email,setEmail]=useState(''),[user,setUser]=useState(''),[snapshots,setSnapshots]=useState<any[]>([]);
  const worker=useRef<Worker|null>(null);
  useEffect(()=>{try{localStorage.setItem('lab-draft-v2',JSON.stringify(pack))}catch{setMessage('Draft storage unavailable')}},[pack]);
  useEffect(()=>{const {data}=cloud.auth.onAuthStateChange((_,s)=>{setUser(s?.user.email||'');setSnapshots([])});return ()=>{data.subscription.unsubscribe();worker.current?.terminate()}},[]);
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
        stop();setResult(data.result);setMessage(data.error||'Run complete');
      };
      active.postMessage({mode,pack:p,config:c,input});
    }catch(e){stop();setMessage(String(e))}
  }
  async function action(fn:()=>Promise<void>){try{await fn()}catch(e){setMessage(String(e))}}
  function download(){const u=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='audit-replay.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),500)}
  return <main id="workbench"><header><a className="brand" href="/">◈ Counterexample Lab</a><span>Setter workspace</span></header><h1>Problem workspace</h1><p>Define an integer-array problem and compare two JavaScript implementations. Each program defines solve(array, k) and returns a number or a short string.</p>
    <fieldset disabled={busy}><legend>Problem and tests</legend>
    <label>Problem title<input value={pack.title} onChange={e=>edit('title',e.target.value)}/></label>
    <label>Statement<textarea value={pack.statement} onChange={e=>edit('statement',e.target.value)}/></label>
    <label>Candidate assumption<input value={pack.assumption} onChange={e=>edit('assumption',e.target.value)}/></label>
    <label>K<input type="number" value={pack.k} onChange={e=>edit('k',Number(e.target.value))}/></label>
    <label>Baseline suite (JSON arrays)<input value={suite} onChange={e=>{setSuite(e.target.value);setResult(null);try{edit('cases',JSON.parse(e.target.value))}catch{edit('cases',[])}}}/></label>
    <div className="packs">{(['reference','candidate'] as const).map(key=><label key={key}>{key==='reference'?'Reference solution':'Candidate solution'}<textarea className="program" value={pack[key]} onChange={e=>edit(key,e.target.value)}/><input aria-label={'Upload '+key} type="file" accept=".js,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>32000)throw Error('Maximum 32 KB');edit(key,await f.text())})}}/></label>)}</div>
    <label>Custom input<input value={custom} onChange={e=>setCustom(e.target.value)}/></label><button onClick={()=>launch('custom')}>Run custom input</button> <button onClick={()=>launch('suite')}>Run baseline suite</button>
    </fieldset><fieldset disabled={busy}><legend>Discover a counterexample</legend><div className="toolbar">
    <label>Strategy<select value={config.strategy} onChange={e=>setConfig({...config,strategy:e.target.value})}>{['mixed','signed','boundary','duplicates','random'].map(x=><option key={x}>{x}</option>)}</select></label>
    {(['seed','budget'] as const).map(key=><label key={key}>{key}<input type="number" value={config[key]} onChange={e=>setConfig({...config,[key]:Number(e.target.value)})}/></label>)}
    <button className="primary" onClick={()=>launch('audit')}>Run audit</button></div></fieldset>
    {busy&&<button onClick={()=>{stop();setMessage('Cancelled')}}>Cancel</button>}<p role="status">{message}</p>
    {result&&<article><h2>Execution evidence</h2>{(Array.isArray(result)?result:result.baseline).map((r:any,i:number)=><pre key={i}>{JSON.stringify(r)}</pre>)}
    {result.format&&<><p>{result.checked} generated inputs checked.</p>{result.original&&<><p>Original input {JSON.stringify(result.original.input)}</p><pre>{JSON.stringify(result.reduced,null,2)}</pre></>}
    {result.reduced?.status==='Wrong answer'&&<button onClick={()=>{const p={...pack,cases:[...pack.cases,result.reduced.input]};open(p);launch('suite',p)}}>Approve and rerun</button>} <button onClick={download}>Export reproducible run</button></>}</article>}
    <label>Replay audit file<input disabled={busy} type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>250000)throw Error('Replay exceeds 250 KB');const r=JSON.parse(await f.text());if(r.format!==2||typeof r.pack?.reference!=='string'||typeof r.pack?.candidate!=='string'||!Array.isArray(r.pack?.cases)||!r.config)throw Error('Invalid audit file');open(r.pack);setConfig(r.config);launch('audit',r.pack,r.config)})}}/></label>
    <fieldset disabled={busy}><legend>Private cloud snapshots</legend>{user?<><p>{user}</p>{Array.isArray(result) && result.length===pack.cases.length && result.every((r,i)=>r.expected!==undefined && JSON.stringify(r.input)===JSON.stringify(pack.cases[i])) && <button onClick={()=>action(async()=>{const {error}=await cloud.from('lab_releases').insert({title:pack.title,statement:pack.statement,k:pack.k,examples:result.map(r=>({input:r.input,expected:r.expected}))});if(error)throw Error(error.message);setMessage('Published immutable public practice suite')})}>Publish these inputs and expected outputs publicly</button>}<button onClick={()=>action(async()=>{const {error}=await cloud.from('lab_projects').insert({title:pack.title,pack});if(error)throw Error(error.message);setMessage('Saved private snapshot')})}>Save snapshot</button> <button onClick={()=>action(async()=>{const {data,error}=await cloud.from('lab_projects').select('id,title,pack,created_at').order('created_at',{ascending:false}).limit(50);if(error)throw Error(error.message);setSnapshots(data);setMessage(data.length+' snapshots')})}>Load snapshots</button> <button onClick={()=>cloud.auth.signOut()}>Sign out</button>{snapshots.map(s=><p key={s.id}><button onClick={()=>open(s.pack)}>{s.title} · {new Date(s.created_at).toLocaleString()}</button></p>)}</>:<><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><button onClick={()=>action(async()=>{const {error}=await cloud.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/workbench'}});if(error)throw Error(error.message);setMessage('Check your email for the sign-in link')})}>Email sign-in link</button></>}</fieldset></main>
}

