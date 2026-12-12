import React from 'react';
export default function RunInsights({rows}:{rows:any[]}){
 if(!rows?.length)return null;
 const passed=rows.filter(r=>r.status==='Accepted').length;
 const times=rows.map(r=>r.candidateMs).filter(Number.isFinite),heaps=rows.map(r=>r.heapBytes).filter(Number.isFinite);
 return <section className="runInsights"><h3>Run insights</h3><p>Open a case to inspect its verdict and measurements. {times.length>0&&"Candidate evaluation adds up the time spent compiling and running the candidate across measured cases. "}{heaps.length>0&&"Heap shows the largest memory reading taken at the end of a measured case."}</p>
 <div className="insightGrid"><div><span>Cases passed</span><b>{passed} / {rows.length}</b></div>
 {times.length>0&&<div><span>Candidate evaluation</span><b>{times.reduce((a,b)=>a+b,0).toFixed(2)} ms</b></div>}
 {heaps.length>0&&<div><span>Largest end-of-case VM heap</span><b>{Math.round(Math.max(...heaps)/1024)} KiB</b></div>}</div>
 {rows.map((r,i)=><details className={'caseDetail '+(r.status==='Accepted'?'ok':'issue')} key={i} open={r.status!=='Accepted'||undefined}><summary>Case {i+1} · {r.status}</summary>
 {'input' in r?<div className="caseValues">{[['Input',r.input],['Expected',r.expected],['Actual',r.actual]].map(([label,value])=><div key={label}><small>{label}</small><pre>{value===undefined?'Unavailable':JSON.stringify(value)}</pre></div>)}</div>:<p>Input size {r.size} · {r.milliseconds} ms including reference and runtime setup</p>}
 {r.detail&&<p>{r.detail}</p>}</details>)}</section>;
}
