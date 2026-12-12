import React,{useEffect,useState} from 'react';
import {catalog,Problem,read,statusFor,historyFor} from './catalog';
import {cloud} from '../lab/cloud';
import './platform.css';

export function Bar(){return <header className="cpbar"><a className="brand" href="/">◈ CodeMargiN</a><nav><a href="/practice">Problems</a><a href="/workbench">Setter studio</a><a href="/contests">Contests</a><a href="/#studio">Audit demo</a></nav></header>}
export function useProblems(){
 const [items,setItems]=useState<Problem[]>(catalog),[state,setState]=useState('loading');
 useEffect(()=>{let live=true;cloud.from('lab_releases').select('id,title,statement,k,examples,has_official,quality_score').order('created_at',{ascending:false}).limit(100).then(({data,error})=>{
 if(!live)return;
 if(data)setItems([...catalog,...data.map(p=>({...p,topic:'Community',difficulty:'Unrated',hints:[],editorial:''}))]);
 setState(error?'offline':'ready');
 });return()=>{live=false}},[]);
 return {items,state};
}
export default function Library({items,state}:{items:Problem[],state:string}){
 const [search,setSearch]=useState(''),[difficulty,setDifficulty]=useState('All levels'),[topic,setTopic]=useState('All topics'),[filter,setFilter]=useState('All statuses'),[saved,setSaved]=useState<string[]>(()=>read('cp-bookmarks',[])),[onlySaved,setOnlySaved]=useState(false);
 const visible=items.filter(p=>p.title.toLowerCase().includes(search.toLowerCase())&&(difficulty==='All levels'||difficulty===p.difficulty)&&(topic==='All topics'||topic===p.topic)&&(filter==='All statuses'||filter===statusFor(p.id))&&(!onlySaved||saved.includes(p.id)));
 const solved=items.filter(p=>statusFor(p.id)==='Solved').length;
 const attempts=items.flatMap(p=>historyFor(p.id).map(h=>({...h,title:p.title,id:p.id}))).sort((a,b)=>b.at.localeCompare(a.at));
 function bookmark(id:string){const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];setSaved(next);localStorage.setItem('cp-bookmarks',JSON.stringify(next))}
 return <><Bar/><main className="platform"><section className="libraryHero"><div><h1>Problem library</h1><p>Solve a problem, inspect a failing case, or take an implementation into the setter studio.</p><a className="button primary" href={'/practice?id='+(localStorage.getItem('cp-last')||catalog[0].id)}>Continue solving →</a></div><aside><small>YOUR PRACTICE PROGRESS</small><h2>{solved} / {items.length}</h2><progress value={solved} max={items.length}/><p>Problems solved on this device</p></aside></section>
 <section className="cpPanel"><div className="filters"><input aria-label="Search problems" placeholder="Search problems…" value={search} onChange={e=>setSearch(e.target.value)}/>{[[difficulty,setDifficulty,['All levels',...new Set(items.map(p=>p.difficulty))]],[topic,setTopic,['All topics',...new Set(items.map(p=>p.topic))]],[filter,setFilter,['All statuses','Untried','Attempted','Solved']]].map(([value,set,options]:any)=><select aria-label={options[0]} key={options[0]} value={value} onChange={e=>set(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select>)}<button aria-pressed={onlySaved} onClick={()=>setOnlySaved(!onlySaved)}>★ Saved ({saved.length})</button></div>
 <div className="tablewrap"><table><thead><tr><th>Status</th><th>Problem</th><th>Difficulty</th><th>Topic</th><th>Save</th></tr></thead><tbody>{visible.map(p=><tr key={p.id}><td>{statusFor(p.id)}</td><td><a href={'/practice?id='+p.id}>{p.title}</a></td><td className={'level '+p.difficulty}>{p.difficulty}</td><td>{p.topic}</td><td><button aria-label={'Bookmark '+p.title} aria-pressed={saved.includes(p.id)} onClick={()=>bookmark(p.id)}>{saved.includes(p.id)?'★':'☆'}</button></td></tr>)}</tbody></table></div>{!visible.length&&<p>No matching problems. Change a filter to see more.</p>}{state==='offline'&&<p>Community releases are unavailable. Bundled problems are ready.</p>}</section>
 <h2>Recent submissions</h2>{attempts.length?attempts.slice(0,8).map(h=><p key={h.id+h.at}><a href={'/practice?id='+h.id}>{h.title}</a> · {h.verdict} · {new Date(h.at).toLocaleString()}</p>):<p>Your first practice submission will appear here.</p>}</main></>
}

