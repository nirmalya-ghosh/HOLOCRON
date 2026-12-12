export async function archive(action:'save'|'list',report?:unknown):Promise<any[]>{
 const db=await new Promise<IDBDatabase>((ok,fail)=>{
  const req=indexedDB.open('counterexample-runs',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('runs',{keyPath:'id',autoIncrement:true});
  req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
 });
 try{
  return await new Promise((ok,fail)=>{
   const tx=db.transaction('runs',action==='save'?'readwrite':'readonly'),store=tx.objectStore('runs');
   let rows:any[]=[];
   if(action==='save')store.add({at:new Date().toISOString(),report});
   else {const req=store.openCursor(null,'prev');req.onsuccess=()=>{const c=req.result;if(c&&rows.length<30){rows.push(c.value);c.continue()}}}
   tx.oncomplete=()=>ok(rows);tx.onerror=()=>fail(tx.error);tx.onabort=()=>fail(tx.error);
  });
 }finally{db.close()}
}

