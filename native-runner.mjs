import {spawn} from 'node:child_process';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

const languages={
 python:{image:'python:3.12-alpine',file:'main.py',command:['python','-I','/source/main.py']},
 cpp:{image:'gcc:14',file:'main.cpp',command:['sh','-c','g++ -std=c++17 -O2 /source/main.cpp -o /tmp/program && exec /tmp/program']}
};
async function run(language,source,input){
 const adapter=languages[language];
 if(!adapter||typeof source!=='string'||source.length>32000)throw Error('Expected python or cpp source, at most 32 KB');
 const directory=await mkdtemp(join(tmpdir(),'counterexample-'));
 const name='counterexample-'+randomUUID();
 try {
   await writeFile(join(directory,adapter.file),source);
   return await new Promise((resolve,reject)=>{
     const args=['run','--pull=never','--rm','--name',name,'-i','--network=none','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534','--pids-limit=32','--memory=256m','--memory-swap=256m','--cpus=1','--ulimit','fsize=16777216:16777216','--tmpfs','/tmp:rw,exec,size=64m','--mount','type=bind,source='+directory+',target=/source,readonly',adapter.image,...adapter.command];
     const child=spawn('docker',args,{stdio:'pipe',windowsHide:true});
     let stdout='',stderr='',failure='';
     function terminate(reason){
       if(failure)return;
       failure=reason;
       const cleanup=spawn('docker',['rm','-f',name],{stdio:'ignore',windowsHide:true});
       cleanup.on('error',()=>{});
       child.kill();
     }
     const timer=setTimeout(()=>terminate('Timeout'),language==='cpp'?15000:3000);
     child.on('error',e=>{clearTimeout(timer);reject(e)});
     child.stdout.on('data',buf=>{if(stdout.length+buf.length>4096)terminate('Output limit');else stdout+=buf});
     child.stderr.on('data',buf=>{if(stderr.length+buf.length>4096)terminate('Output limit');else stderr+=buf});
     child.stdin.on('error',()=>{});child.stdin.end(input);
     child.on('close',code=>{clearTimeout(timer);resolve({status:failure||(code===0?'Completed':code===125?'Infrastructure failure':'Compilation or runtime error'),stdout:stdout.trim(),stderr})});
   });
 }finally {await rm(directory,{recursive:true,force:true})}
}
const path=process.argv[2];
if(!path)throw Error('Usage: node native-runner.mjs pack.json');
const pack=JSON.parse(await readFile(path,'utf8'));
if(!Array.isArray(pack.inputs)||pack.inputs.length>100||!pack.inputs.every(x=>typeof x==='string'&&x.length<=8192))throw Error('Provide up to 100 stdin strings');
for(const input of pack.inputs){
 const reference=await run(pack.reference.language,pack.reference.source,input);
 const candidate=await run(pack.candidate.language,pack.candidate.source,input);
 console.log(JSON.stringify({input,reference,candidate,verdict:reference.status!=='Completed'?'Inconclusive':candidate.status!=='Completed'?candidate.status:reference.stdout===candidate.stdout?'Accepted':'Wrong answer'}));
}

