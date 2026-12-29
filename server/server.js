import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareActorRequest, extractActorReply } from './actor-api.js';
import { runtimeConfig, UsageControl, ProviderHealth } from './runtime-config.js';
import { Conversations } from './conversations.js';

const root = resolve(fileURLToPath(new URL('../public/', import.meta.url)));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const defaults=runtimeConfig();
const defaultUsage=new UsageControl(defaults);
const defaultHealth=new ProviderHealth(defaults);
const json = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };

export async function converse(body, options={}) {
  const config=options.config||defaults,mode=options.mode||config.mode;
  const key=String((Object.hasOwn(options,'key')?options.key:process.env.OPENAI_API_KEY)||'').trim();
  const model=options.model||config.model,fetcher=options.fetcher||fetch;
  const prepared = prepareActorRequest(body,{history:options.history||[]});
  if (prepared.immediate) return {...prepared.immediate,source:'boundary',reason:'student_work_rule'};
  const backup=(reason,extra={})=>({...prepared.fallback,source:'fallback',reason,...extra});
  if (mode==='offline') return backup('offline_mode');
  if (!['live','mock'].includes(mode)) throw new Error('Invalid actor runtime mode.');
  if (mode==='mock' && typeof options.fetcher!=='function') throw new Error('Mock mode requires an injected test transport.');
  if (mode==='live' && !key) return backup('missing_api_key');
  const health=options.health||defaultHealth;
  const paused=mode==='live' && health.paused();
  if (paused) return backup(paused,{paused:true});
  const permit=(options.usage||defaultUsage).reserve(options.sessionId,options.ip);
  if (permit.reason) return backup(permit.reason);
  const signal=AbortSignal.timeout(config.timeoutMs);
  let requestId=null,rejection=null,draft=null;
  const call=async instructions=>{
    const response=await fetcher('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({model,instructions,input:prepared.input,max_output_tokens:config.maxOutputTokens,text:{format:prepared.format,...(model==='gpt-5-mini'?{verbosity:'low'}:{})},...(model==='gpt-5-mini'?{reasoning:{effort:'minimal'}}:{}),store:false}),
      signal
    });
    requestId=response.headers?.get?.('x-request-id')||null;
    return response;
  };
  try {
    for (let attempt=0; attempt<=(config.repairAttempts??0); attempt++) {
      if (attempt>0 && (signal.aborted || !permit.extra?.())) break;
      // A repair attempt shows the model its own rejected draft and the rule it broke; the guards are unchanged.
      const instructions=attempt===0?prepared.instructions:`${prepared.instructions}\nYour previous draft was rejected by the case rules. Rule broken: ${rejection}. Rejected draft: ${JSON.stringify(draft||'')}. Write a corrected reply that follows every rule above.`;
      const response=await call(instructions);
      if (!response.ok) {
        const reason=({401:'authentication_error',403:'api_access_denied',404:'model_unavailable',429:'quota_or_rate_limit'})[response.status]||'upstream_error';
        health.note(reason,{upstreamStatus:response.status});
        return backup(reason,{upstreamStatus:response.status,requestId});
      }
      let body=null;
      try {
        body=await response.json();
        const reply={...extractActorReply(body,prepared),source:mode==='mock'?'mock':'model',model,requestId,...(attempt?{repaired:true}:{})};
        health.note('model');
        return reply;
      } catch (error) {
        if (signal.aborted) throw error;
        rejection=String(error?.message||'Invalid output').slice(0,160);
        try {draft=JSON.parse(body?.output?.flatMap(item=>item?.content||[]).filter(item=>item?.type==='output_text').map(item=>item.text).join('')||'null')?.answer?.slice(0,800)||null;} catch {draft=null;}
      }
    }
    health.note('model_output_rejected');
    return backup('model_output_rejected',{requestId,rejection});
  } catch (error) {
    const reason=signal.aborted || error.name==='TimeoutError'?'api_timeout':'upstream_network_error';
    health.note(reason);
    return backup(reason,{requestId});
  }
  finally {permit.release();}
}

export function createGameServer({converseFn=converse,config=defaults,conversations=new Conversations()}={}) {
  const usage=new UsageControl(config),health=new ProviderHealth(config);
  // Behind Render's proxy every student shares the proxy's socket address; with ACTOR_TRUST_PROXY=1 the proxy-appended client address is used for the per-IP limit.
  const clientIp=req=>{const forwarded=config.trustProxy?String(req.headers['x-forwarded-for']||'').split(',').map(v=>v.trim()).filter(Boolean).at(-1):null;return forwarded||req.socket.remoteAddress||'unknown';};
  const commit=/^[a-f0-9]{40}$/i.test(process.env.RENDER_GIT_COMMIT||'')?process.env.RENDER_GIT_COMMIT:null;
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','same-origin');
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'");
    if (req.method==='GET' && req.url==='/api/status') return json(res,200,{version:'actor-cards-v1',commit,mode:config.mode,apiConfigured:Boolean(process.env.OPENAI_API_KEY?.trim()),model:config.model,providerVerified:false,provider:health.status()});
    if (req.method === 'POST' && req.url === '/api/actor') {
      try {
        let raw = '',bytes=0;
        for await (const chunk of req) {
          bytes+=chunk.length;
          if (bytes>6000) return json(res,413,{error:'Question is too long.',reason:'invalid_request'});
          raw+=chunk;
        }
        const parsed=JSON.parse(raw);
        if (!parsed || typeof parsed.personId!=='string' || typeof parsed.question!=='string') throw new Error('Invalid actor or question.');
        const body={personId:parsed.personId,question:parsed.question,conversationId:parsed.conversationId};
        const sessionId=conversations.session(req,res);
        const reply=await converseFn(body,{history:conversations.history(sessionId,body),sessionId,ip:clientIp(req),config,usage,health});
        conversations.record(sessionId,body,reply);
        return json(res,200,reply);
      } catch (error) {
        const invalid = error instanceof SyntaxError || error.message.startsWith('Invalid actor');
        return json(res, invalid ? 400 : 503, { error: invalid ? 'Please check your question.' : 'Conversation service unavailable. Please try again.', reason: invalid ? 'invalid_request' : error.reason || (error.name === 'TimeoutError' ? 'api_timeout' : 'upstream_network_error'), upstreamStatus: error.upstreamStatus || null, requestId: error.requestId || null });
      }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed.' });
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (path !== root && !path.startsWith(root + sep)) return json(res, 404, { error: 'Not found.' });
      const info = await stat(path);
      if (!info.isFile()) return json(res, 404, { error: 'Not found.' });
      const ext=extname(path),etag=`W/"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
      // Images change name when they change; code and pages revalidate on every load (cheap with the ETag).
      const headers={ 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': ['.webp','.png','.ico','.woff2'].includes(ext) ? 'public, max-age=86400' : 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
      if (req.headers['if-none-match']===etag) { res.writeHead(304, headers); return res.end(); }
      let body=await readFile(path);
      if (['.html','.js','.css','.json','.svg'].includes(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding']||'')) && body.length>1024) { body=gzipSync(body); headers['Content-Encoding']='gzip'; }
      headers['Content-Length']=body.length;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      res.end(body);
    } catch { json(res, 404, { error: 'Not found.' }); }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createGameServer().listen(Number(process.env.PORT || 8174), '0.0.0.0');
}
