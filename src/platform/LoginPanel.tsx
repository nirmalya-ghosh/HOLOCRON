import React,{useRef,useState} from 'react';
import {cloud} from '../lab/cloud';

export default function LoginPanel(){
 const [email,setEmail]=useState(''),[notice,setNotice]=useState(''),[invalid,setInvalid]=useState(false),[sending,setSending]=useState(false);
 const field=useRef<HTMLInputElement>(null),pending=useRef(false);
 async function submit(e:React.FormEvent){
   e.preventDefault();
   if(pending.current)return;
   const address=email.trim();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)){
     setInvalid(true);setNotice(address?'Enter a complete email address.':'Enter your email address to receive a sign-in link.');
     field.current?.focus();return;
   }
   pending.current=true;setSending(true);setInvalid(false);setNotice('');
   try{
     const {error}=await cloud.auth.signInWithOtp({email:address,options:{emailRedirectTo:location.origin+'/workbench'}});
     if(error)throw error;
     setNotice('Check your inbox for the sign-in link.');
   }catch(error){setNotice(error instanceof Error?error.message:'Unable to send the link. Please try again.')}
   finally{pending.current=false;setSending(false)}
 }
 return <form onSubmit={submit} noValidate className="loginCard">
  <h3>Sign in to save a private snapshot</h3>
  <label htmlFor="snapshot-email">Email address</label><div className="loginRow"><input id="snapshot-email" ref={field} type="email" autoComplete="email" required value={email} placeholder="you@example.com" disabled={sending} aria-invalid={invalid} aria-describedby="login-feedback" onChange={e=>{setEmail(e.target.value);setInvalid(false);setNotice('')}}/>
  <button type="submit" className="primary" disabled={sending}>{sending?'Sending…':'Email sign-in link'}</button></div>
  <p id="login-feedback" role="status">{notice}</p></form>;
}
