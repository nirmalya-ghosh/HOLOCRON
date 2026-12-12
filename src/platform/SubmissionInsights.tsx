import React from 'react';

export default function SubmissionInsights({attempts}:{attempts:any[]}){
 if(!attempts.length)return null;
 const accepted=attempts.filter(a=>a.verdict==='Accepted').length;
 const totals=new Map<string,number>();
 for(const a of attempts)totals.set(a.verdict,(totals.get(a.verdict)||0)+1);
 const [latest,previous]=attempts;
 const passCount=a=>a.rows.filter(row=>row.status==='Accepted').length;
 const comparable=previous && latest.version===previous.version &&
   JSON.stringify(latest.rows.map(r=>r.input))===JSON.stringify(previous.rows.map(r=>r.input));
 return <section className="runInsights"><div className="insightGrid">
  <div><span>Saved submissions</span><b>{attempts.length}</b></div>
  <div><span>Your acceptance rate</span><b>{Math.round(accepted/attempts.length*100)}%</b></div>
 </div><p>{[...totals].map(([verdict,count])=>verdict+' · '+count).join('　')}</p>
 {comparable&&<p>Cases passed on the same suite: {passCount(previous)} → {passCount(latest)} of {latest.rows.length}.</p>}
 </section>;
}
