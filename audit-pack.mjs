import {readFile} from 'node:fs/promises';
import {runAudit} from './src/lab/audit.mjs';
const file=await readFile(process.argv[2],'utf8');
if(file.length>250000) throw Error('File exceeds 250 KB');
const {pack,config}=JSON.parse(file);
console.log(JSON.stringify(await runAudit(pack,config),null,2));

