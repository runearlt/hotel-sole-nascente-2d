const integer=(env,name,fallback,min,max)=>{
  if (!env[name]) return fallback;
  const value=Number(env[name]);
  if (!Number.isInteger(value) || value<min || value>max) throw new Error(`Invalid ${name} configuration.`);
  return value;
};
export function runtimeConfig(env=process.env) {
  // Adding OPENAI_API_KEY is enough to switch the AI on; an explicit ACTOR_API_MODE=offline still switches it off.
  const mode=env.ACTOR_API_MODE || (String(env.OPENAI_API_KEY||'').trim() ? 'live' : 'offline');
  if (!['offline','live'].includes(mode)) throw new Error('ACTOR_API_MODE must be offline or live.');
  return {mode,model:env.OPENAI_MODEL||'gpt-6.1-terra',
    timeoutMs:integer(env,'ACTOR_TIMEOUT_MS',15000,100,30000),
    maxOutputTokens:integer(env,'ACTOR_MAX_OUTPUT_TOKENS',800,200,1600),
    callsPerDay:integer(env,'ACTOR_MAX_CALLS_PER_DAY',400,1,100000),
    callsPerSessionMinute:integer(env,'ACTOR_CALLS_PER_SESSION_MINUTE',20,1,1000),
    callsPerIpMinute:integer(env,'ACTOR_CALLS_PER_IP_MINUTE',120,1,10000),
    concurrency:integer(env,'ACTOR_MAX_CONCURRENT_CALLS',4,1,20),
    repairAttempts:integer(env,'ACTOR_REPAIR_ATTEMPTS',1,0,2),
    authPauseMs:integer(env,'ACTOR_AUTH_PAUSE_MS',300000,0,3600000),
    // Render sets RENDER=true, where students share a proxy address, so no manual setting is needed there.
    trustProxy:env.ACTOR_TRUST_PROXY ? env.ACTOR_TRUST_PROXY==='1' : env.RENDER==='true'};
}

// A process-local hard cap on paid call attempts; failures also consume an attempt.
export class UsageControl {
  constructor(config,now=Date.now) {this.config=config;this.now=now;this.windows=new Map();this.active=0;this.day='';this.count=0;}
  reserve(session='direct',ip='direct') {
    const now=this.now(),day=new Date(now).toISOString().slice(0,10);
    if (day!==this.day) {this.day=day;this.count=0;}
    if (this.count>=this.config.callsPerDay) return {reason:'daily_limit'};
    if (this.active>=this.config.concurrency) return {reason:'concurrency_limit'};
    const entries=[[`session:${session}`,this.config.callsPerSessionMinute,'session_rate_limit'],[`ip:${ip}`,this.config.callsPerIpMinute,'ip_rate_limit']];
    for (const [key,limit,reason] of entries) {
      const recent=(this.windows.get(key)||[]).filter(t=>now-t<60000);this.windows.set(key,recent);
      if (recent.length>=limit) return {reason};
    }
    for (const [key] of entries) this.windows.get(key).push(now);
    if (this.windows.size>2000) for (const [key,times] of this.windows) if (!times.length || now-times.at(-1)>=60000) this.windows.delete(key);
    this.count++;this.active++;
    const usage=this;
    let released=false;
    // A repair attempt is a second paid call within the same permit; it still counts towards the daily cap.
    return {release:()=>{if (!released) {this.active--;released=true;}},extra:()=>{if (usage.count>=usage.config.callsPerDay) return false;usage.count++;return true;}};
  }
}

// Process-local record of recent provider outcomes, for /api/status. Contains no keys, questions or answers.
export class ProviderHealth {
  constructor(config,now=Date.now) {this.config=config;this.now=now;this.counts={};this.last=null;this.pausedUntil=0;}
  note(reason,extra={}) {
    this.counts[reason]=(this.counts[reason]||0)+1;
    this.last={outcome:reason,at:new Date(this.now()).toISOString(),...(extra.upstreamStatus?{upstreamStatus:extra.upstreamStatus}:{})};
    // Authentication and access failures will not fix themselves: stop paying latency on every question for a while.
    if (['authentication_error','api_access_denied','model_unavailable'].includes(reason)) this.pausedUntil=this.now()+this.config.authPauseMs;
    if (reason==='model') this.pausedUntil=0;
  }
  paused() {return this.now()<this.pausedUntil ? this.last?.outcome : null;}
  status() {return {lastOutcome:this.last,outcomesSinceStart:{...this.counts},pausedUntil:this.now()<this.pausedUntil?new Date(this.pausedUntil).toISOString():null};}
}
