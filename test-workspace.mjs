import assert from 'node:assert/strict';
import {compare,runAudit} from './src/lab/audit.mjs';
import {oracle,sliding} from './src/engine.mjs';
const pack={title:'Flagship',reference:oracle.toString().replace('oracle','solve'),candidate:sliding.toString().replace('sliding','solve'),k:3,cases:[[2,2]]};
const config={seed:42,budget:10,strategy:'signed'};
const run=await runAudit(pack,config);
assert.equal(run.baseline[0].status,'Accepted');
assert.equal(run.reduced.status,'Wrong answer');
assert.deepEqual(run,await runAudit(run.pack,run.config));
assert.equal((await compare({...pack,candidate:'function solve(){while(true){}}'},[1])).status,'Timeout');
assert.equal((await compare({...pack,reference:'function solve(){throw 1}'},[1])).status,'Inconclusive');
assert.equal((await compare({...pack,candidate:'function solve(){return typeof fetch}'},[1])).actual,'undefined');
console.log('Passed workspace replay, isolation, timeout, reference failure and suite checks');

