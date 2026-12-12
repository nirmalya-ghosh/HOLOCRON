import React,{useState} from 'react';
import {cloud} from '../lab/cloud';

export default function Publish({pack}:{pack:any}){
 const [hidden,setHidden]=useState(''),[status,setStatus]=useState(''),[release,setRelease]=useState(''),[busy,setBusy]=useState(false);
 async function publish(){
  setBusy(true);setRelease('');setStatus('Validating reference and publishing…');
  try{
   const inputs=JSON.parse(hidden);
   if(!Array.isArray(inputs)||inputs.length<1||inputs.length>30)throw Error('Supply 1–30 hidden input arrays.');
   const publicInputs=new Set(pack.cases.map(a=>JSON.stringify(a)));
   if(inputs.some(a=>publicInputs.has(JSON.stringify(a))))throw Error('A hidden input also appears in the public examples.');
   const body={action:'publish',title:pack.title,statement:pack.statement,k:pack.k,reference:pack.reference,samples:pack.cases,hidden:inputs};
   const {data,error}=await cloud.functions.invoke('judge',{body});
   if(error){const details=await error.context?.json?.().catch(()=>null);throw Error(details?.error||'Publication failed. Check your session and try again.')}
   setRelease(data.id);setStatus('Published a new immutable version.');
  }catch(e){setStatus(String(e))}finally{setBusy(false)}
 }
 return <details><summary>Publish an official problem</summary><p>The current baseline becomes public examples. Enter separate hidden inputs. The server computes expected answers using your reference and stores them privately. This release format supports integer arrays and exact output comparison.</p><label>Hidden input arrays<textarea value={hidden} placeholder="[[4,-2,1],[-3,5]]" onChange={e=>setHidden(e.target.value)}/></label>
 <button disabled={busy||!!pack.checker||!!pack.validator||!!pack.oracle} onClick={publish}>Publish official suite</button>{(pack.checker||pack.validator||pack.oracle)&&<p>Official releases currently require the default validator, exact checker, and a single reference.</p>}<p role="status">{status}</p>{release&&<a href={'/practice?id='+release}>Open published problem →</a>}</details>
}

