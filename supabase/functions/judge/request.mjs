export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function readPayload(request) {
  const limit = 40000;
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, 'A JSON request body is required.');
  const decoder = new TextDecoder();
  let size = 0, text = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new RequestError(413, 'Request exceeds 40,000 bytes.');
      }
      text += decoder.decode(value, {stream:true});
    }
    text += decoder.decode();
  } finally { reader.releaseLock(); }

  let payload;
  try { payload = JSON.parse(text); }
  catch { throw new RequestError(400, 'Invalid JSON request.'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new RequestError(400, 'Expected a JSON object.');
  }
  return payload;
}

export function verifyRetry(previous, submitted) {
  if (previous.code !== submitted.code || previous.problem !== submitted.problem ||
      previous.contest !== (submitted.contest ?? null)) {
    throw new RequestError(409, 'Submission ID already belongs to a different request.');
  }
  return {verdict: previous.verdict};
}

export function checkDisclosure(samples, hidden) {
  const visible = new Set(samples.map(input => JSON.stringify(input)));
  if (hidden.some(input => visible.has(JSON.stringify(input)))) {
    throw new RequestError(422, 'Hidden inputs must differ from the public samples.');
  }
}
