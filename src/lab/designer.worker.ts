import {designTests} from './designer.mjs';
self.onmessage=async ({data})=>{
  try{self.postMessage({models:await designTests(data.pack,data.hard,data.semantic)})}
  catch(e){self.postMessage({error:String(e)})}
};
