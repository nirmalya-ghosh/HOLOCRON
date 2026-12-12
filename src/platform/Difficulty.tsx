import React,{useEffect,useState} from 'react';
import {cloud} from '../lab/cloud';
import {catalog} from './catalog';

export function lowerBound(success:number,n:number){
 if(!n)return 0;
 const p=success/n,z=1.96;
 return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);
}
function rate(n:number,d:number){return d?Math.round(100*n/d)+'% ('+n+'/'+d+')':'No data'}
function easySignal(s:any){
 return s.students>=10&&(lowerBound(s.firstPass,s.students)>.60||(s.timed>=10&&lowerBound(s.fast,s.timed)>.60));
}
export default function Difficulty({pack,user,onSignal,onDeeper,hard}:any){
 const [options,setOptions]=useState<any[]>([]),[selected,setSelected]=useState(''),[stats,setStats]=useState<any>(null),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
   let live=true;
   setError('');
   async function find(){
     const builtin=catalog.filter(p=>['segment-v1','distinct-v1'].includes(p.id)&&p.title===pack.title&&p.k===pack.k&&(p.statement===pack.statement||(p.id==='segment-v1'&&pack.statement==='Return the shortest nonempty segment with sum at least K, or -1.'))).map(p=>({id:p.id,label:'Built-in official question'}));
     let releases=[];
     if(user){
       const {data}=await cloud.auth.getUser();
       if(!live)return;
       if(data.user){
         const res=await cloud.from('lab_releases').select('id,created_at').eq('owner_id',data.user.id).eq('has_official',true).eq('title',pack.title).eq('statement',pack.statement).eq('k',pack.k).order('created_at',{ascending:false});
         if(!live)return;
         if(res.error){setError(res.error.message);return}
         releases=(res.data||[]).map(r=>({id:r.id,label:new Date(r.created_at).toLocaleString()+' · '+r.id.slice(0,8)}));
       }
     }
     if(live){const all=[...releases,...builtin];setOptions(all);setSelected(previous=>all.some(o=>o.id===previous)?previous:all[0]?.id||'')}
   }
   const timer=setTimeout(find,350);return()=>{live=false;clearTimeout(timer)};
 },[pack.title,pack.statement,pack.k,user,refresh]);
 useEffect(()=>{
   let live=true;setStats(null);setError('');
   if(selected)cloud.rpc('lab_problem_outcomes',{p_problem:selected}).then(({data,error})=>{
     if(!live)return;
     if(error){setError(error.message);return}
     setStats(data);
     if(easySignal(data))onSignal();
   });
   return()=>{live=false};
 },[selected,refresh]);
 const easy=stats&&easySignal(stats);
 return <section className="designerPanel"><h2>Student outcomes</h2><p>Official submissions only. Compare first attempts and solve times before deciding whether a published question needs stronger tests.</p>
 {options.length>0&&<label>Official question version<select value={selected} onChange={e=>setSelected(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>}
 {error?<p role="alert">{error}</p>:stats?<><div className="insightGrid">
 <div><span>Accepted submissions</span><b>{rate(stats.accepted,stats.attempts)}</b></div><div><span>Students correct on first attempt</span><b>{rate(stats.firstPass,stats.students)}</b></div><div><span>Solved within 10 minutes</span><b>{rate(stats.fast,stats.timed)}</b></div></div>
 <p>{easy?'This question looks easy for the observed cohort. A deeper search for inputs that expose student assumptions has been requested in the test case designer.':stats.students<10?'Too few students for a difficulty conclusion.':'The observed rates do not yet provide strong evidence that this question is easy.'}</p>
 <details><summary>How these rates are interpreted</summary><p>Each signed-in student counts once for first attempts. Timing runs from the first recorded signed-in problem open to the first accepted answer. Earlier attempts without a start time are excluded from timing. Unsolved timed attempts count after ten minutes. An easy signal needs at least ten students in the relevant group and a 95% Wilson lower bound above 60% for first-attempt or quick solves.</p></details></>:<p>{selected?'Loading official results...':'Sign in and publish an official version with this title, statement, and K to collect results for your question.'}</p>}
 <div className="toolbar"><button onClick={()=>setRefresh(v=>v+1)}>Refresh outcomes</button><button disabled={hard} onClick={onDeeper}>{hard?'Deeper search active':'Explore harder cases'}</button></div></section>
}
