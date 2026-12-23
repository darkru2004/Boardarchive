// Pure serializable state machine. Rules adapters are trusted code, input actions are not.
const clone=x=>JSON.parse(JSON.stringify(x));
const nat=x=>Number.isSafeInteger(x)&&x>=0;
function plain(x){if(x===null||typeof x==='string'||typeof x==='boolean')return true;if(typeof x==='number')return Number.isFinite(x);if(Array.isArray(x))return x.every(plain);return x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).every(k=>!['__proto__','constructor','prototype'].includes(k)&&plain(x[k]));}
function check(x){if(!plain(x))throw Error('NON_JSON_STATE');return x;}
function canonical(x){return JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);}
function effects(x){if(x===undefined)return [];if(!Array.isArray(x)||x.some(e=>!plain(e)||typeof e?.op!=='string'||!e.op))throw Error('INVALID_EFFECT_QUEUE');return clone(x);}
function actorOK(x){return x===0||x===1;}
function validateChoice(c){if(!plain(c)||!actorOK(c.seat)||typeof c.kind!=='string'||!Array.isArray(c.options)||!c.options.length||c.options.some(o=>typeof o!=='string'||!o)||new Set(c.options).size!==c.options.length)throw Error('INVALID_CHOICE');}
export function createTransactionEngine(adapter,{maxEffects=256}={}){
  for(const k of ['actor','legalActions','startAction','applyEffect','resolveChoice','finishAction','terminal','observe'])if(typeof adapter[k]!=='function')throw Error('MISSING_ADAPTER_'+k);
  if(!nat(maxEffects)||maxEffects===0)throw Error('INVALID_LIMIT');
  function init(game){check(game);const s={version:1,revision:0,game:clone(game),flow:null,result:null};finishIfTerminal(s);return restore(s);}
  function restore(saved){check(saved);const s=clone(saved);if(s.version!==1||!nat(s.revision)||!Object.hasOwn(s,'game')||!Object.hasOwn(s,'flow')||!Object.hasOwn(s,'result'))throw Error('INVALID_SAVE');if(s.result!==null&&(typeof s.result!=='object'||Array.isArray(s.result)||s.flow!==null))throw Error('INVALID_RESULT');if(s.flow!==null){const f=s.flow;if(!actorOK(f.actor)||typeof f.finished!=='boolean'||!Array.isArray(f.queue)||!f.choice||!Object.hasOwn(f,'continuation'))throw Error('INVALID_FLOW');effects(f.queue);validateChoice(f.choice);}if(s.result===null&&!actorOK(getActor(s)))throw Error('INVALID_ACTOR');if(adapter.validateState)adapter.validateState(s.game);return s;}
  function getActor(state){return state.result?null:state.flow?.choice?.seat??adapter.actor(clone(state.game));}
  function legal(state,seat){if(!actorOK(seat)||state.result||getActor(state)!==seat)return [];const a=state.flow?.choice?state.flow.choice.options.map(option=>({kind:'choose',option})):adapter.legalActions(clone(state.game),seat);if(!Array.isArray(a)||a.some(x=>!plain(x)||typeof x?.kind!=='string')||new Set(a.map(canonical)).size!==a.length)throw Error('INVALID_LEGAL_ACTIONS');return clone(a);}
  function finishIfTerminal(s){const r=adapter.terminal(s.game);if(r==null)return false;if(typeof r!=='object'||Array.isArray(r))throw Error('INVALID_RESULT');s.result=clone(check(r));s.flow=null;return true;}
  function applyOutcome(s,r={}){if(!r||typeof r!=='object')throw Error('INVALID_EFFECT_RESULT');const f=s.flow;f.queue=[...effects(r.effects),...f.queue];if(r.choice){validateChoice(r.choice);f.choice=clone(r.choice);}if(r.continuation!==undefined)f.continuation=clone(check(r.continuation));}
  function drain(s){let count=0;while(s.flow){if(finishIfTerminal(s))return;if(s.flow.choice)return;const f=s.flow;if(++count>maxEffects)throw Error('EFFECT_LIMIT');if(f.queue.length){const e=f.queue.shift();applyOutcome(s,adapter.applyEffect(s.game,e,f.actor));continue;}if(!f.finished){f.finished=true;applyOutcome(s,adapter.finishAction(s.game,f.actor,f.continuation));continue;}s.flow=null;finishIfTerminal(s);}}
  function dispatch(state,{seat,revision,action}={}){
    if(!nat(state?.revision)||revision!==state.revision)return {ok:false,error:'STALE_REVISION',state};if(!actorOK(seat)||getActor(state)!==seat)return {ok:false,error:'WRONG_ACTOR',state};
    if(!plain(action)||!legal(state,seat).some(a=>canonical(a)===canonical(action)))return {ok:false,error:'ILLEGAL_ACTION',state};
    const s=clone(state);if(s.revision===Number.MAX_SAFE_INTEGER)throw Error('REVISION_OVERFLOW');
    if(s.flow?.choice){const c=s.flow.choice;s.flow.choice=null;applyOutcome(s,adapter.resolveChoice(s.game,c,action.option,s.flow.actor));}
    else{s.flow={actor:seat,queue:[],choice:null,continuation:null,finished:false};applyOutcome(s,adapter.startAction(s.game,clone(action),seat));}
    drain(s);s.revision++;check(s);return {ok:true,state:s};
  }
  function view(state,seat){if(!actorOK(seat))throw Error('INVALID_SEAT');const c=state.flow?.choice;const publicGame=check(adapter.observe(clone(state.game),seat,{selectable:!state.result&&!c&&getActor(state)===seat}));return {version:1,revision:state.revision,actor:getActor(state),result:clone(state.result),game:clone(publicGame),pending:c?{seat:c.seat,kind:c.kind,...(c.seat===seat?{options:[...c.options]}:{})}:null,legalActions:legal(state,seat)};}
  return {init,restore,actor:getActor,legalActions:legal,dispatch,view};
}
