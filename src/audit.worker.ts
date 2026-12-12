import {audit} from './engine.mjs';
self.onmessage=e=>{try{self.postMessage({result:audit(e.data.pack,e.data.seed,e.data.budget)})}catch(error){self.postMessage({error:String(error)})}};
