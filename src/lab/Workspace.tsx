import TestDesigner from '../platform/TestDesigner';
import Difficulty from '../platform/Difficulty';
import LoginPanel from '../platform/LoginPanel'; import SourceEditor from '../platform/SourceEditor'; import RunInsights from '../platform/RunInsights';
import Navigation from '../platform/Navigation';
import Quality from '../platform/Quality';
import Publish from '../platform/Publish';
import {Diagnostics,Regression,Assumptions} from '../platform/Diagnostics';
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
  const [user,setUser]=useState(''),[snapshots,setSnapshots]=useState<any[]>([]);
  const [hard,setHard]=useState(false);
  useEffect(()=>setHard(false),[pack.title,pack.statement,pack.k]);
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
  return <><Navigation/><main id="workbench"><h1>Setter Studio</h1>
    <p>Start with the tests below. The reference solution supplies the expected answer, and the candidate is the solution you want to check.</p>
    <fieldset id="definition" disabled={busy}><legend>Test your solution</legend>
    <h2>{pack.title}</h2><p>{pack.statement}</p>
    <details className="studioFold"><summary>Edit problem</summary><p>Give the problem a title and describe the answer a correct solution should return. Record the candidate assumption you want to test. K is the second argument passed to each solution.</p>
        <div className="definitionGrid"><label>Problem title<input value={pack.title} onChange={e=>edit('title',e.target.value)}/></label>
    <label>Statement<textarea value={pack.statement} onChange={e=>edit('statement',e.target.value)}/></label>
    <label>Candidate assumption<input value={pack.assumption} onChange={e=>edit('assumption',e.target.value)}/></label>
    <Assumptions pack={pack} onUse={text=>edit('assumption',text)}/><label>K<input type="number" value={pack.k} onChange={e=>edit('k',Number(e.target.value))}/></label></div></details>
    <TestDesigner pack={pack} hard={hard}
      onAdd={input=>open({...pack,cases:[...pack.cases,input]})}
      onUse={name=>edit('assumption',name)}
      onModel={m=>edit('alternatives',[...(pack.alternatives||[]),{name:m.name,source:m.source}])}>
        <label>Test inputs<input aria-describedby="inputHelp" value={suite} onChange={e=>{setSuite(e.target.value);setResult(null);try{edit('cases',JSON.parse(e.target.value))}catch{edit('cases',[])}}}/></label>
    <small id="inputHelp">Enter a list of inputs. For example, [[2, 2], [1, 3]] runs two tests.</small>
    {(!Array.isArray(pack.cases)||!pack.cases.length)&&<p role="alert">Enter at least one input in a valid JSON list.</p>}
    </TestDesigner>
    <div className="studioActions">
      <div><button className="primary" onClick={()=>launch('suite')}>Run tests</button><p>Compare both answers for every input in your list.</p></div>
      <div><button onClick={()=>launch('audit')}>Find a failing input</button><p>Search for a disagreement and reduce the input so you can inspect it.</p></div>
      <div><button onClick={()=>launch('quality')}>Score my tests</button><p>See which incorrect solutions your tests catch and which additions improve the score.</p></div>
    </div>
    <details className="studioFold"><summary>Edit solutions</summary>
    <p>The reference solution gives the expected answer. The candidate is the solution you want to check. Edit either program below, or replace it by uploading a .js or .txt file up to 32 KB. Both use JavaScript and define <code>solve(input, k)</code>.</p>
    <div className="packs programPair">{(['reference','candidate'] as const).map(key=><div key={key}><SourceEditor name={key==='reference'?'Reference solution':'Candidate solution'} value={pack[key]} change={value=>edit(key,value)}/><input aria-label={'Upload '+key} type="file" accept=".js,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>32000)throw Error('Maximum 32 KB');edit(key,await f.text())})}}/></div>)}</div></details>
    <details className="studioFold"><summary>More testing options</summary>
    <details><summary>Additional candidate programs</summary><p>Add a named alternative implementation to check whether the same tests catch its mistakes. Use Compare candidate coverage to see the results side by side.</p>{(pack.alternatives||[]).map((c,i)=><label key={i}>Candidate {i+2}<input value={c.name} onChange={e=>edit('alternatives',pack.alternatives.map((old,j)=>j===i?{...old,name:e.target.value}:old))}/><SourceEditor name={c.name+" source"} value={c.source} change={source=>edit('alternatives',pack.alternatives.map((old,j)=>j===i?{...old,source}:old))}/><button onClick={()=>edit('alternatives',pack.alternatives.filter((_,j)=>j!==i))}>Remove candidate</button></label>)}<button disabled={(pack.alternatives||[]).length>=7} onClick={()=>edit('alternatives',[...(pack.alternatives||[]),{name:'Candidate '+((pack.alternatives||[]).length+2),source:'function solve(array,k){return -1}'}])}>Add candidate</button></details><details><summary>Advanced problem rules</summary><p>These optional functions customize the search. Each defines solve(value, k). The validator returns 1 for a legal input. The generator supplies a new input as JSON text. The reducer proposes smaller inputs as a JSON list. The checker returns 1 when the candidate answer is acceptable. The independent reference cross-checks the expected answer.</p>{([['validator','Validator · receives input'],['generator','Generator · receives {index,seed,state}'],['reducer','Reducer · returns a JSON list of smaller inputs'],['checker','Checker · receives {input,expected,actual}'],['oracle','Independent reference · returns an answer']] as const).map(([key,label])=><label key={key}>{label}<SourceEditor name={label} value={pack[key]||''} change={value=>edit(key,value)}/></label>)}</details><p>Try one input below to inspect both answers without adding it to your test list.</p><label>Custom input<input value={custom} onChange={e=>setCustom(e.target.value)}/></label><button onClick={()=>launch('custom')}>Run custom input</button>
    <h3>Search settings</h3><p>Strategy selects the kinds of inputs to explore, such as duplicates or boundary values. Keep the same seed and settings to repeat a search. Inputs to try limits how many generated cases the search can check.</p><div className="toolbar">
    <label>Strategy<select value={config.strategy} onChange={e=>setConfig({...config,strategy:e.target.value})}>{['mixed','signed','boundary','duplicates','random','exhaustive'].map(x=><option key={x}>{x}</option>)}</select></label>
    {(['seed','budget'] as const).map(key=><label key={key}>{key==='seed'?'Random seed':'Inputs to try'}<input type="number" value={config[key]} onChange={e=>setConfig({...config,[key]:Number(e.target.value)})}/></label>)}
    <button onClick={()=>launch('coverage')}>Compare candidate coverage</button><button onClick={()=>launch('stress')}>Measure stress cases</button></div><p>Coverage shows which candidates each test catches. Stress cases compare results and elapsed time on arrays of 10, 100, 500, and 1,000 elements.</p></details></fieldset>
    {busy&&<button onClick={()=>{stop();setMessage('Cancelled')}}>Cancel</button>}<p role="status">{message}</p>
    {result?.quality&&<Quality result={result} apply={input=>{const next={...pack,cases:[...pack.cases,input]};open(next);launch('quality',next)}}/>}{result?.coverage&&<article><h2>Candidate coverage</h2><p>Read across a row to compare solutions on one input. Open a verdict to inspect it. Approving a suggested input adds it to the suite and updates this table.</p><div className="tablewrap"><table><thead><tr><th>Test</th>{result.names.map((n,i)=><th key={i}>{n}</th>)}</tr></thead><tbody>{result.matrix.map((row,i)=><tr key={i}><td>{JSON.stringify(row.input)}</td>{row.cells.map((cell,j)=><td key={j}><details><summary>{cell.status}</summary><pre>{JSON.stringify(cell,null,2)}</pre></details></td>)}</tr>)}</tbody></table></div><Regression key={JSON.stringify(result.matrix)} result={result}/><h3>Recommended additions</h3>{result.recommendations.length===0&&<p>No new discrepancy within this budget.</p>}{result.recommendations.map((r,i)=><p key={i}>{JSON.stringify(r.input)} detects {r.catches.join(', ')} <button onClick={()=>{const p={...pack,cases:[...pack.cases,r.input]};open(p);launch('coverage',p)}}>Approve and recompute coverage</button></p>)}</article>}
    {result&&!result.quality&&!result.coverage&&<article><h2>Test results</h2><RunInsights rows={Array.isArray(result)?result:result.baseline}/>
    {result.format&&<><p>{result.checked} generated inputs checked. {result.original ? "Review the original and reduced inputs below. Download run saves the problem and search settings for replay." : "The search found no failing input within this run. Try another strategy or increase the input limit."}</p>{result.original&&<Diagnostics key={JSON.stringify(result.reduced)} pack={pack} result={result}/>}
    {result.reduced?.status==='Wrong answer'&&<button onClick={()=>{const p={...pack,cases:[...pack.cases,result.reduced.input]};open(p);launch('suite',p)}}>Add input and run tests</button>} <button onClick={download}>Download run</button></>}</article>}
    <Difficulty key={JSON.stringify([pack.title,pack.statement,pack.k,user])} pack={pack} user={user} hard={hard} onSignal={()=>setHard(true)} onDeeper={()=>setHard(true)}/>
    <details className="studioFold"><summary>Saved runs and publishing</summary><p>Show saved runs lists completed searches stored in this browser. Choose one to repeat it, or open a JSON file saved with Download run to restore its problem and rerun the search.</p><button disabled={busy} onClick={()=>action(async()=>{const rows=await archive('list');setSaved(rows);setMessage(rows.length+' saved audits')})}>Show saved runs</button>{saved.map(s=><p key={s.id}><button disabled={busy} onClick={()=>{open(s.report.pack);setConfig(s.report.config);launch('audit',s.report.pack,s.report.config)}}>Replay {s.report.pack.title} · {s.at}</button></p>)}<label>Open a downloaded run<input disabled={busy} type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)action(async()=>{if(f.size>250000)throw Error('Replay exceeds 250 KB');const r=JSON.parse(await f.text());if(r.format!==2||typeof r.pack?.reference!=='string'||typeof r.pack?.candidate!=='string'||!Array.isArray(r.pack?.cases)||!r.config)throw Error('Invalid audit file');open(r.pack);setConfig(r.config);launch('audit',r.pack,r.config)})}}/></label>
    <fieldset id="snapshots" disabled={busy}><legend>Save online</legend><p>Sign in by email to save a private copy of the current problem, solutions, and tests. Load snapshots lists your saved copies so you can reopen one or give a reviewer access.</p>{user?<><p>{user}</p><Publish pack={pack}/><button onClick={()=>action(async()=>{const {error}=await cloud.from('lab_projects').insert({title:pack.title,pack});if(error)throw Error(error.message);setMessage('Saved private snapshot')})}>Save snapshot</button> <button onClick={()=>action(async()=>{const {data,error}=await cloud.from('lab_projects').select('id,title,pack,created_at').order('created_at',{ascending:false}).limit(50);if(error)throw Error(error.message);setSnapshots(data);setMessage(data.length+' snapshots')})}>Load snapshots</button> <button onClick={()=>cloud.auth.signOut()}>Sign out</button>{snapshots.map(s=><div key={s.id}><button onClick={()=>open(s.pack)}>{s.title} · {new Date(s.created_at).toLocaleString()}</button><Review project={s.id}/></div>)}</>:<LoginPanel/>}</fieldset></details></main></>
}

