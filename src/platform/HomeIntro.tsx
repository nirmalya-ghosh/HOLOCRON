import React,{useState} from 'react';
import {oracle,sliding} from '../engine.mjs';

const examples = [[2,2],[1,-1,3]];
export default function HomeIntro({replay}:{replay:()=>void}){
 const [selected,setSelected]=useState(1);
 const input=examples[selected], expected=oracle(input,3), actual=sliding(input,3);
 return <><section className="homeIntro">
  <div className="introCopy"><p className="overline">Adversarial test design</p>
   <h1>Find the case your solution misses<span>.</span></h1>
   <p>Compare implementations, reduce a failing input, and measure what each new test adds to your suite.</p>
   <div className="introActions"><a href="/workbench" className="button primary">Open Setter Studio →</a><a href="#studio" onClick={replay} className="button">Try the demo</a></div>
  </div>
  <div className="comparison"><div className="compareTitle"><span className="indicator"/>Execution comparison</div>
   <h2>Shortest Qualifying Segment</h2><p>Find the shortest segment with sum ≥ 3.</p>
   <div className="caseSwitch">{examples.map((_,i)=><button key={i} aria-pressed={i===selected} onClick={()=>setSelected(i)}>{i?'Counterexample':'Baseline'}</button>)}</div>
   <div className="arrayStrip" aria-label={'Input '+JSON.stringify(input)}>{input.map((v,i)=><span className={v<0?'negative':''} key={i}>{v}</span>)}</div>
   <div className="compareOut" aria-live="polite"><div><small>Reference</small><b>{expected}</b></div><div><small>Sliding window</small><b>{actual}</b></div><strong className={actual===expected?'positive':'negative'}>{actual===expected?'Match':'Mismatch'}</strong></div>
  </div></section>
  <div className="launchpad">{[
   ['/practice','Practice library','Solve problems and inspect your submissions.'],
   ['/workbench','Suite quality','Score tests and review suggested improvements.'],
   ['/contests','Contests','Find a round and view its standings.'],
  ].map(([url,title,description])=><a key={url} href={url}><strong>{title} ↗</strong><span>{description}</span></a>)}</div></>;
}
