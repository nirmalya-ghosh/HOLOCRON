const headers = {
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type',
  'Cache-Control':'no-store'
};
import {topics} from './topics.mjs';
const model = new Supabase.ai.Session('gte-small');
const vector = (text:string)=>model.run(text,{mean_pool:true,normalize:true});
let known:Promise<number[][]>|undefined;
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{headers});
  const reply=(body:any,status=200)=>Response.json(body,{status,headers});
  if(req.method!=='POST')return reply({error:'POST required'},405);
  const keys=Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}'));
  if(!keys.includes(req.headers.get('apikey')))return reply({error:'Project API key required'},401);
  try{
    const {text}=await req.json();
    if(typeof text!=='string'||!text.trim()||text.length>3200)return reply({error:'Invalid statement'},400);
    known??=Promise.all(topics.map(vector)).catch(e=>{known=undefined;throw e});
    const [query,prototypes]=await Promise.all([vector(text),known]);
    const scores=prototypes.map(v=>v.reduce((n,x,i)=>n+x*query[i],0));
    return reply({scores});
  }catch{return reply({error:'Semantic ranking unavailable'},503)}
});
