import {compare,runAudit,validate} from './audit.mjs';
self.onmessage=async ({data})=>{
  try {
    validate(data.pack);
    const result=data.mode==='audit'
      ? await runAudit(data.pack,data.config,progress=>self.postMessage({progress}))
      : await Promise.all((data.mode==='suite'?data.pack.cases:[data.input]).map(input=>compare(data.pack,input)));
    self.postMessage({result});
  } catch(e){self.postMessage({error:String(e)})}
};

