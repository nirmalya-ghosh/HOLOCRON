import {defineConfig} from 'vite';
import {readdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export default defineConfig({
  worker:{format:'es'},
  plugins:[{name:'cache-offline-workbench',async closeBundle(){
    const assets=(await readdir('dist/assets')).map(name=>'/assets/'+name);
    const version=createHash('sha256').update(assets.join()+(await readFile('dist/index.html','utf8'))).digest('hex').slice(0,16);
    await writeFile('dist/sw.js',`
const name='counterexample-'+${JSON.stringify(version)};
const paths=${JSON.stringify(['/index.html','/favicon.ico','/codemargin-tab-32.png',...assets])};
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(paths)).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('counterexample-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
self.onfetch=e=>{
  const url=new URL(e.request.url);
  if(url.origin!==location.origin||e.request.method!=='GET')return;
  if(e.request.mode==='navigate'&&['/','/workbench','/practice','/contests'].includes(url.pathname)){e.respondWith(caches.open(name).then(c=>c.match('/index.html')));return}
  if(paths.includes(url.pathname))e.respondWith(caches.open(name).then(c=>c.match(url.pathname)).then(hit=>hit||fetch(e.request)));
};`);
  }}]
});

