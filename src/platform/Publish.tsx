import React,{useState} from 'react';
import {cloud} from '../lab/cloud';

export default function Publish({pack}:{pack:any}){
 const [hidden,setHidden]=useState(''),[status,setStatus]=useState(''),[release,setRelease]=useState(''),[busy,setBusy]=useState(false);
 async function publish(official:boolean){
  setBusy(true);setRelease('');setStatus('Validating reference and publishing…');
  try{
   const inputs=official?JSON.parse(hidden):[];
   if(!Array.isArray(inputs)||(official && inputs.length<1)||inputs.length>30)throw Error('Supply 1–30 hidden input arrays.');
   const publicInputs=new Set(pack.cases.map(a=>JSON.stringify(a)));
   if(inputs.some(a=>publicInputs.has(JSON.stringify(a))))throw Error('A hidden input also appears in the public examples.');
   const body={action:official?'publish':'publish-practice',candidates:[pack.candidate,...(pack.alternatives||[]).map(c=>c.source)],title:pack.title,statement:pack.statement,k:pack.k,reference:pack.reference,samples:pack.cases,hidden:inputs};
   const {data,error}=await cloud.functions.invoke('judge',{body});
   if(error){const details=await error.context?.json?.().catch(()=>null);throw Error(details?.error||'Publication failed. Check your session and try again.')}
   setRelease(data.id);setStatus('Published with quality score '+data.score+'/100.');
  }catch(e){setStatus(String(e))}finally{setBusy(false)}
 }
 return <details><summary>Publish a scored problem</summary><p>The current baseline becomes public examples. Choose public practice to release the examples. For official judging, also enter 1 to 30 separate hidden inputs that students must pass. Both releases require a test quality score of at least 75/100. The server computes expected answers using your reference and stores them privately. This release format supports integer arrays and exact output comparison.</p><label>Hidden input arrays<textarea value={hidden} placeholder="[[4,-2,1],[-3,5]]" onChange={e=>setHidden(e.target.value)}/></label>
 <button disabled={busy||!!pack.checker||!!pack.validator||!!pack.oracle} onClick={()=>publish(true)}>Publish official suite</button> <button disabled={busy||!!pack.checker||!!pack.validator||!!pack.oracle} onClick={()=>publish(false)}>Publish public practice suite</button>{(pack.checker||pack.validator||pack.oracle)&&<p>Official releases currently require the default validator, exact checker, and a single reference.</p>}<p role="status">{status}</p>{release&&<a href={'/practice?id='+release}>Open published problem →</a>}</details>
}

