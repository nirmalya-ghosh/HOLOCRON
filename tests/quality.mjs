import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {reviewQuality} from '../src/lab/quality.mjs';
import {score} from '../supabase/functions/judge/score.mjs';

const reference=await readFile(new URL('../src/lab/reference.js',import.meta.url),'utf8');
const candidate=await readFile(new URL('../src/lab/candidate.js',import.meta.url),'utf8');
const pack={title:'Shortest qualifying segment',reference,candidate,k:3,cases:[[2,2]]};
const review=await reviewQuality(pack);
assert.equal(review.baseline.total,10);
assert.equal(review.baseline.accepted,false);
assert.ok(review.recommendations.length);
for(const rec of review.recommendations){
  const next=await reviewQuality({...pack,cases:[...pack.cases,rec.input]});
  assert.equal(next.baseline.total,rec.after);
  assert.equal(next.baseline.total-review.baseline.total,rec.delta);
}
const best=review.recommendations[0];
assert.ok(best.after>=75);
assert.equal(score([...review.rows,...review.rows],1).total,10);
assert.equal(score([{caught:[0,1,2],expected:1}],4).accepted,false);
assert.equal(score([{caught:[0,1,2],expected:1},{caught:[],expected:2}],4).accepted,true);
console.log(JSON.stringify({baseline:review.baseline.total,input:best.input,testScore:best.individual,gain:best.delta,newSuite:best.after}));
const {designTests}=await import('../src/lab/designer.mjs');
const designer=await designTests({...pack,statement:'Return the shortest segment with sum at least K.'});
const sample=designer.find(m=>m.name.includes('Shrinking')).examples[0];
assert.ok(sample);
assert.notEqual(sample.expected,sample.actual);
assert.equal((await reviewQuality({...pack,cases:[...pack.cases,sample.input]})).baseline.total,sample.after);
const repeated=await reviewQuality({...pack,cases:[[2,2],[2,2]]});
assert.ok(repeated.rows.every(r=>r.duplicate&&r.contribution===0));
