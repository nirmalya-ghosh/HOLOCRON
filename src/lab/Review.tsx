import React,{useState} from 'react';
import {cloud} from './cloud';
export default function Review({project}:{project:string}){
 const [reviewer,setReviewer]=useState(''),[body,setBody]=useState(''),[comments,setComments]=useState<any[]>([]),[status,setStatus]=useState('');
 async function read(){const {data,error}=await cloud.from('lab_reviews').select('id,author,body,created_at').eq('project_id',project).order('created_at');if(error)setStatus(error.message);else{setComments(data);setStatus(data.length+' review comments')}}
 async function invite(){const {error}=await cloud.from('lab_reviewers').insert({project_id:project,reviewer_id:reviewer});setStatus(error?.message||'Reviewer added')}
 async function post(){const {error}=await cloud.from('lab_reviews').insert({project_id:project,body});if(error)setStatus(error.message);else{setBody('');await read()}}
 return <details><summary>Review this snapshot</summary><p>Enter the reviewer’s account ID from their signed-in workspace to grant access to this snapshot. Use comments to record feedback and read the discussion.</p><label>Reviewer account ID<input value={reviewer} onChange={e=>setReviewer(e.target.value)}/></label><button onClick={invite}>Grant review access</button><label>Review comment<textarea value={body} maxLength={2000} onChange={e=>setBody(e.target.value)}/></label><button disabled={!body.trim()} onClick={post}>Add comment</button> <button onClick={read}>Read comments</button><p>{status}</p>{comments.map(c=><blockquote key={c.id}>{c.body}<small> · {c.author}</small></blockquote>)}</details>
}

