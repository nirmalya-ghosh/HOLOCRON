import {cloud} from '../lab/cloud';
import React,{useEffect,useState} from 'react';

export default function TestDesigner({pack,hard,onAdd,onModel,onUse,children}:any){
 const text=(pack.title+' '+pack.statement).slice(0,3200);
 const [ranking,setRanking]=useState<any>(null);
 const semantic=ranking?.text===text?ranking.scores:undefined;
 useEffect(()=>{
   let live=true;
   if(!pack.statement.trim())return;
   const timer=setTimeout(async()=>{
     const {data,error}=await cloud.functions.invoke('assumption-rank',{body:{text}});
     if(live&&!error&&Array.isArray(data?.scores))setRanking({text,scores:data.scores});
   },850);
   return()=>{live=false;clearTimeout(timer)};
 },[text]);
 const [report,setReport]=useState<any>(null);
 useEffect(()=>{
   setReport(null);
   if(!pack.statement.trim())return;
   let worker:Worker|undefined;
   const timer=setTimeout(()=>{
     worker=new Worker(new URL('../lab/designer.worker.ts',import.meta.url),{type:'module'});
     worker.onmessage=e=>{setReport(e.data);worker?.terminate()};
     worker.onerror=()=>{setReport({error:'Analysis could not finish. Check the reference and custom problem rules.'});worker?.terminate()};
     worker.postMessage({pack,hard,semantic});
   },550);
   return ()=>{clearTimeout(timer);worker?.terminate()};
 },[pack,hard,semantic]);
 return <section className="designerPanel" aria-labelledby="designHeading"><h2 id="designHeading">Test case designer</h2>
 {children}
 <h3>Likely student assumptions</h3><p>{semantic?'Semantic AI ranks common mistakes by the meaning of your problem statement.':'Local text matching ranks common mistakes from your problem wording.'} The designer also checks boundary changes in your reference code. Each example produced different answers when executed. Keep the reference solution aligned with your statement. Scores use the candidates currently included in scoring.</p>
 {!pack.statement.trim()?<p>Enter a problem statement to generate hypotheses.</p>:!report?<p role="status">Checking assumptions against your reference solution...</p>:report.error?<p role="alert">{report.error}</p>:report.models.map(m=><details key={m.name} className="modelCard" ><summary>{m.name} <small>{m.examples.length} verified</small></summary>
 {!m.examples.length&&<p>No tested input exposed this mistake. Review whether the hypothesis fits your statement and reference.</p>}
 {m.examples.map(r=><div className="suggestionRow" key={JSON.stringify(r.input)}><code>{JSON.stringify(r.input)}</code><span>Expected <b>{JSON.stringify(r.expected)}</b> · With this mistake <b>{JSON.stringify(r.actual)}</b></span><span>{r.after==null?'Score unavailable for current scoring programs':'Test alone '+r.alone+'/100; suite '+r.after+'/100 (+'+r.gain+')'}</span><button disabled={r.inSuite||!Array.isArray(pack.cases)||pack.cases.length>=100} onClick={()=>onAdd(r.input)}>{r.inSuite?'In test suite':'Add test'}</button></div>)}
 <div className="toolbar"><button onClick={()=>onUse(m.name)}>Use as candidate assumption</button><button disabled={[pack.candidate,...(pack.alternatives||[]).map(c=>c.source)].includes(m.source)||(pack.alternatives||[]).length>=7} onClick={()=>onModel(m)}>Include this model in scoring</button></div></details>)}
 </section>
}
