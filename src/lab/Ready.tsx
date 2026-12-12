import React,{useEffect,useState} from 'react';
export default function Ready(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;if('serviceWorker' in navigator) navigator.serviceWorker.ready.then(()=>{if(active)setReady(true)});return()=>{active=false}},[]);
 return <small role="status">{ready?'Offline workspace ready':'Preparing offline workspace'}</small>;
}

