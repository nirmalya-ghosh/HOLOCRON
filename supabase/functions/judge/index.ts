import {createClient} from 'npm:@supabase/supabase-js@2.120.0';
import {RequestError, readPayload} from './request.mjs';
import {publish} from './publish.ts';
import {submit} from './submit.ts';

Deno.serve(async request => {
  const requestId = crypto.randomUUID();
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Expose-Headers': 'x-request-id',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Request-Id': requestId,
  };
  const response = (body, status = 200) => Response.json(body, {status, headers});
  if (request.method === 'OPTIONS') return new Response(null, {headers});
  if (request.method !== 'POST') return response({error:'POST required'}, 405);
  try {
    const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return response({error:'Sign in required'}, 401);
    const db = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
    const {data:{user}} = await db.auth.getUser(token);
    if (!user) return response({error:'Sign in required'}, 401);
    const payload = await readPayload(request);
    if (['publish','publish-practice'].includes(payload.action)) return await publish(db,user,payload,response);
    if (payload.action !== undefined) return response({error:'Unknown action'}, 400);
    return await submit(db,user,payload,response);
  } catch (error) {
    if (error instanceof RequestError) return response({error:error.message}, error.status);
    console.error('Judge operation failed', {requestId});
    return response({error:'Judging infrastructure unavailable',requestId},503);
  }
});
