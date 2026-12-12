import React from 'react';
import {threshold} from '../../supabase/functions/judge/score.mjs';
export default function Quality({result,apply}:{result:any,apply:(input:any)=>void}){
 const {baseline,names,rows,recommendations}=result;
 const label=(ids:number[])=>ids.map(i=>names[i]).join(', ')||'None';
 return <article className="cpPanel"><h2>Test suite quality · {baseline.total}/100</h2>
 <div className="qualityTrack" aria-hidden="true"><span style={{width:baseline.total+'%'}}/><i style={{left:threshold+'%'}}/></div><p><strong>{baseline.accepted?'Accepted':'Rejected'}</strong> · Minimum {threshold}/100. Detection {baseline.detection}/80 · distinct reference outputs {baseline.variety}/20.</p>
 <p>Detected {baseline.caught.length} of {names.length} modeled incorrect candidates. This score measures coverage of those implementations.</p>
 <h3>{baseline.accepted?'What your suite covers':'Why the suite falls short'}</h3>
 <p>{baseline.detection<80?'These candidates still match the reference on every submitted test: '+label(names.map((_,i)=>i).filter(i=>!baseline.caught.includes(i)))+'. Add an input where one of them gives a different answer.':'Each modeled candidate fails at least one submitted test.'} {baseline.variety<20?'All submitted inputs produce the same expected answer. Include a valid case with a different outcome.':'Your tests cover at least two distinct expected answers.'}</p>
 <details open><summary>Scores for submitted tests</summary>{rows.map((r,i)=><p key={i}><code>{JSON.stringify(r.input)}</code> · {r.individual}/100 individually · detects {label(r.caught)}. {r.duplicate?"Another test uses the identical input.":!r.caught.length?"Every modeled solution agrees on this input.":""} {r.contribution?"Removing this test lowers the suite score by "+r.contribution+" points.":"Other tests already cover its scoring contribution."}</p>)}</details>
 <h3>AI recommendations</h3><p>The local nearest-neighbor model explored {result.evaluated} inputs. Test alone scores a single input. Suite shows the total after adding it, and the number in parentheses is the improvement. Add test and rescore applies the input and recalculates the recommendations. Scores below are measured by executing each input against the reference and candidates.</p>
 {recommendations.length===0&&<p>No tested addition improved this suite. Add another plausible incorrect candidate or change the seed to explore different inputs.</p>}
 {recommendations.map(r=><section className="evidence" key={JSON.stringify(r.input)}><h3><code>{JSON.stringify(r.input)}</code></h3>
 <p>Test alone <b>{r.individual}/100</b> · Suite {baseline.total} → <b>{r.after}/100</b> (+{r.delta})</p>
 <p>Newly detected: {label(r.newlyCaught)}. {r.newOutput?'Covers a new reference output.':''}</p>
 <p>Expected {JSON.stringify(r.expected)} · {names.map((n,i)=>n+' returned '+JSON.stringify(r.actual[i])).join(' · ')}</p>
 <button onClick={()=>apply(r.input)}>Add test and rescore</button></section>)}</article>
}
