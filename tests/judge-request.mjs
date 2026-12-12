import assert from 'node:assert/strict';
import {checkDisclosure,readPayload,verifyRetry} from '../supabase/functions/judge/request.mjs';

const post = body => new Request('https://example.test/judge', {method:'POST',body});
assert.deepEqual(await readPayload(post('{"problem":"segment-v1"}')), {problem:'segment-v1'});
for (const value of ['null','[]','{invalid']) {
  await assert.rejects(readPayload(post(value)), {status:400});
}
await assert.rejects(readPayload(post('é'.repeat(21000))), {status:413});
const prior = {code:'return 0',problem:'p',contest:null,verdict:'Accepted'};
assert.deepEqual(verifyRetry(prior,{code:'return 0',problem:'p'}), {verdict:'Accepted'});
for (const change of [{code:'return 1'},{problem:'q'},{contest:'round-2'}]) {
  assert.throws(()=>verifyRetry(prior,{...prior,...change}), {status:409});
}
assert.throws(()=>checkDisclosure([[2,2]],[[2,2]]), {status:422});
checkDisclosure([[2,2]],[[1,-1,3]]);
console.log('Passed request bounds, JSON validation, retry identity and hidden-test separation.');
