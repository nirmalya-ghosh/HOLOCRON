import {reviewQuality} from './quality.mjs';
import {coverage} from './coverage.mjs';
import {stress} from './stress.mjs';
import {compare,runAudit,validate} from './audit.mjs';
self.onmessage=async ({data})=>{
  try {
    validate(data.pack);
    const result=data.mode==='quality'?await reviewQuality(data.pack,data.config.seed,progress=>self.postMessage({progress})):['matrix','coverage'].includes(data.mode)?await coverage(data.pack,data.config,progress=>self.postMessage({progress}),data.mode==='matrix'):data.mode==='stress' ? await stress(data.pack) : data.mode==='audit'
      ? await runAudit(data.pack,data.config,progress=>self.postMessage({progress}))
      : await Promise.all((data.mode==='suite'?data.pack.cases:[data.input]).map(async input=>{const metrics={};return {...await compare(data.pack,input,metrics),...metrics}}));
    self.postMessage({result});
  } catch(e){self.postMessage({error:String(e)})}
};

