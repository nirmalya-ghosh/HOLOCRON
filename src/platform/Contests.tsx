import React,{useEffect,useState} from 'react';
import {cloud} from '../lab/cloud';
import {Bar} from './Library';
import {catalog} from './catalog';

export default function Contests(){
 const [rounds,setRounds]=useState<any[]>([]),[id,setId]=useState(''),[board,setBoard]=useState<any[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(true),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;cloud.from('lab_contests').select('id,title,starts,ends').order('starts',{ascending:false}).then(({data,error})=>{if(!live)return;setBusy(false);if(error)setError('Could not load contests. Check your connection.');else{setError('');setRounds(data);setId(prev=>data.some(x=>x.id===prev)?prev:data[0]?.id||'')}});return()=>{live=false}},[refresh]);
 useEffect(()=>{if(!id)return;let live=true;setBoard([]);cloud.rpc('lab_standings',{round_id:id}).then(({data,error})=>{if(!live)return;if(error)setError('Standings unavailable. Retry to refresh.');else setBoard(data)});return()=>{live=false}},[id,refresh]);
 const round=rounds.find(r=>r.id===id);
 return <><Bar/><main className="platform"><h1>Contests</h1><p>Compete on the official suites, then revisit problems for upsolving.</p>
 <div className="filters"><select aria-label="Contest" value={id} onChange={e=>setId(e.target.value)}>{rounds.map(r=><option value={r.id} key={r.id}>{r.title}</option>)}</select><button onClick={()=>setRefresh(n=>n+1)}>Refresh standings</button></div><p role="status">{error||(busy?'Loading contests…':'')}</p>
 {round&&<section className="cpPanel"><h2>{round.title}</h2><p>{Date.now()<Date.parse(round.starts)?'Upcoming':Date.now()<Date.parse(round.ends)?'Open for entries':'Finished'} · {new Date(round.starts).toLocaleString()} – {new Date(round.ends).toLocaleString()}</p><p>One point per solved problem. Earlier final acceptance breaks ties. Submit while signed in and select the contest option in official judging.</p>{catalog.slice(0,2).map(p=><p key={p.id}><a href={'/practice?id='+p.id}>{p.title} →</a></p>)}<h3>Standings</h3>{board.length?<table><thead><tr><th>Rank</th><th>Entrant</th><th>Solved</th><th>Last acceptance</th></tr></thead><tbody>{board.map((r,i)=><tr key={r.entrant}><td>{i+1}</td><td>{r.entrant}</td><td>{r.solved}</td><td>{new Date(r.last_accept).toLocaleString()}</td></tr>)}</tbody></table>:!error&&<p>No scoring entries loaded.</p>}</section>}
 {!busy&&!error&&!round&&<p>No contests have been published.</p>}</main></>
}

