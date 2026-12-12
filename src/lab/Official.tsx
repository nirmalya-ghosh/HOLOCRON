import React,{useEffect,useRef,useState} from 'react';
import {cloud} from './cloud';

export default function Official({problem,code}:{problem:string,code:string}){
 const [round,setRound]=useState<any>(),[enter,setEnter]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[board,setBoard]=useState<any[]>([]),[history,setHistory]=useState<any[]>([]);
 const request=useRef({key:'',id:''});
 useEffect(()=>{cloud.from('lab_contests').select('*').order('starts',{ascending:false}).limit(1).maybeSingle().then(({data})=>setRound(data))},[]);
 useEffect(()=>{
   let active=true;
   cloud.auth.getSession().then(({data})=>{if(active&&data.session)void cloud.rpc('lab_mark_problem_open',{p_problem:problem}).then(()=>{})});
   return()=>{active=false};
 },[problem]);
 async function standings(){
   const {data,error}=await cloud.rpc('lab_standings',{round_id:round.id});
   if(error){setStatus(error.message);return}
   setBoard(data);setStatus(data.length+' scoring entrants');
 }
 async function submit(){
   setBusy(true);
   try{
     const {data}=await cloud.auth.getSession();
     if(!data.session)throw Error('Sign in from the setter workspace to submit officially.');
     const key=JSON.stringify([problem,code,enter&&round?.id,data.session.user.id]);
     if(request.current.key!==key) request.current={key,id:crypto.randomUUID()};
     const res=await cloud.functions.invoke('judge',{body:{id:request.current.id,problem,code,contest:enter?round?.id:null}});
     if(res.error)throw Error('Official judge unavailable or contest closed. Retry with the same submission.');
     if(typeof res.data?.verdict!=='string')throw Error('Missing official verdict');
     setStatus('Official verdict · '+res.data.verdict);
     const {data:rows,error}=await cloud.from('lab_verdicts').select('id,problem,verdict,submitted').order('submitted',{ascending:false}).limit(20);
     if(!error)setHistory(rows||[]);
   }catch(e){setStatus(String(e))}finally{setBusy(false)}
 }
 return <fieldset><legend>Official judging</legend>{round&&['segment-v1','distinct-v1'].includes(problem)&&<><h3>{round.title}</h3><p>{new Date(round.starts).toLocaleString()} – {new Date(round.ends).toLocaleString()}</p><label><input type="checkbox" checked={enter} onChange={e=>setEnter(e.target.checked)}/> Enter submission in this round</label><p>First accepted submission per problem earns one point. Earlier final acceptance wins ties. Leave the round unchecked for upsolving.</p><button onClick={standings}>Refresh standings</button><ol>{board.map(r=><li key={r.entrant}>{r.entrant} · {r.solved} solved</li>)}</ol></>}
 <button disabled={busy} onClick={submit}>Submit to official suite</button><p role="status">{status}</p>{history.map(r=><p key={r.id}>{r.problem} · {r.verdict} · {new Date(r.submitted).toLocaleString()}</p>)}</fieldset>;
}

