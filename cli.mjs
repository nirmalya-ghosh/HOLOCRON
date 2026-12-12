import {audit} from './src/engine.mjs';console.log(JSON.stringify(audit(process.argv[2]||'segment',Number(process.argv[3]||42)),null,2));
