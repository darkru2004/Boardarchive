/* Board Interaction v0.6 — scoped pointer and keyboard drag module. */
const BoardDrag = (function dragFactory(){'use strict';
const point=e=>({x:e.clientX,y:e.clientY});
const inside=(p,r)=>p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function edge(p,r,margin=42,speed=480){const v=(n,a,b)=>n<a+margin?-speed*clamp((a+margin-n)/margin,0,1):n>b-margin?speed*clamp((n-b+margin)/margin,0,1):0;return inside(p,r)?{x:v(p.x,r.left,r.right),y:v(p.y,r.top,r.bottom)}:{x:0,y:0};}
function mount(root,opts={}){
 if(!root||typeof opts.source!=='function'||typeof opts.target!=='function'||typeof opts.validate!=='function'||typeof opts.commit!=='function')throw TypeError('Missing drag adapter');
 // Optional input enhancement: a document without a browsing context (e.g. a
 // detached document or click-contract DOM harness) must retain native clicks.
 // Do not install listeners or create a live region without a real window.
 const doc=root.ownerDocument,win=doc?.defaultView;
 if(!win){const noop=()=>{};return {cancel:noop,transform:()=>false,refresh:noop,reconcile:noop,get pending(){return false},get needsSync(){return false},get active(){return false},get dragging(){return false},destroy:noop};}
 const ab=new AbortController();let active=null,raf=0,dead=false,suppress=0,returnGhost=null,returnTimer=0,sequence=0,pending=null,needsSync=false;
 const listen=(n,k,f,o={})=>n.addEventListener(k,f,{...o,signal:ab.signal});
 const allowed=()=>!dead&&!pending&&!needsSync&&(opts.enabled?.()??true);const status=doc.createElement('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';root.append(status);
 function announce(s){if(status.isConnected===false&&root.isConnected)root.append(status);status.textContent=s;opts.announce?.(s);}
 function clearReturn(){clearTimeout(returnTimer);returnGhost?.remove();returnGhost=null;}
 function safe(fn,...args){try{return fn?.(...args)}catch(e){opts.onError?.(e);return undefined}}
 function current(s){return allowed()&&(opts.revision?.()??null)===s.revision&&s.el.isConnected;}
 function createGhost(s){const g=doc.createElement('div');g.setAttribute('aria-hidden','true');g.className='ba-drag-ghost';g.style.cssText='position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000;opacity:.94;will-change:transform;filter:drop-shadow(0 6px 9px #0008);';let child=safe(opts.ghost,s.data,s.el);if(!child){child=s.el.cloneNode(true);for(const n of [child,...child.querySelectorAll('*')]){n.removeAttribute('id');n.removeAttribute('name');n.removeAttribute('tabindex');}child.style.margin='0';child.style.width='100%';child.style.height='100%';}g.inert=true;g.append(child);(doc.fullscreenElement||doc.body).append(g);s.ghost=g;}
 function aim(s){return {x:s.p.x,y:s.p.y-s.lift};}
 function hitPoint(s){const a=aim(s),p=safe(opts.hitPoint,{...a},s.data,s);return Number.isFinite(p?.x)&&Number.isFinite(p?.y)?p:a;}
 function feedback(type,s,extra={}){safe(opts.feedback,type,s.data,{session:s.seq,...extra});}
 function control(e){if(!opts.controlSelector)return false;for(const n of e.composedPath?.()||[e.target]){const el=n?.closest?.(opts.controlSelector);if(el&&root.contains(el))return true;}return false;}
 function check(s,t){if(t==null)return {ok:false,reason:'놓을 위치 없음'};const r=safe(opts.validate,s.data,t);return {ok:r===true||r?.ok===true,reason:r?.reason||''};}
 function updateTargets(s,force=false){if(!opts.highlightTargets)return;const rev=opts.targetRevision?.()??opts.revision?.()??null;if(!force&&s.targetRev===rev)return;s.targetRev=rev;const ts=safe(opts.targets,s.data)||[];safe(opts.highlightTargets,s.data,ts.map(target=>({target,...check(s,target)})));}
 function position(s,a){if(!s.ghost)return;const size=safe(opts.ghostSize,s.data,s.target)||{width:s.rect.width,height:s.rect.height};const w=clamp(Number(size.width)||s.rect.width,12,1000),h=clamp(Number(size.height)||s.rect.height,12,1000);const v=safe(opts.presentation,s.data,s.verdict,s)||{},reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;const scale=reduced?1:clamp(Number.isFinite(v.scale)?v.scale:1,.75,1.25),tilt=reduced?0:clamp(Number.isFinite(v.tilt)?v.tilt:0,-12,12);const opacity=clamp(Number.isFinite(v.opacity)?v.opacity:(s.verdict?.ok ? .96 : .65),0,1);const css=s.ghost.style;css.width=w+'px';css.height=h+'px';css.transformOrigin=`${s.grab.x*100}% ${s.grab.y*100}%`;css.transform=`translate3d(${a.x-w*s.grab.x}px,${a.y-h*s.grab.y}px,0)`+(scale!==1||tilt!==0?` rotate(${tilt}deg) scale(${scale})`:'');css.opacity=String(opacity);}
 function paint(s,dt=0){if(active!==s||!s.live)return;if(!current(s)){finish('stale');return;}updateTargets(s);const a=aim(s);if(dt)safe(opts.autoPan,s.data,a,dt);s.target=s.keyboard?s.keyboardTarget:safe(opts.target,hitPoint(s),s.data,s);s.verdict=check(s,s.target);position(s,a);const key=s.target==null?'':String(safe(opts.key,s.target)??s.target.id??JSON.stringify(s.target));const sig=key+'|'+s.verdict.ok+'|'+s.verdict.reason;if(sig!==s.last){s.last=sig;safe(opts.preview,s.data,s.target,s.verdict);if(s.keyboard)announce(s.verdict.ok?'놓을 수 있음':s.verdict.reason||'놓을 수 없음');}}
 function requestPaint(){if(!raf&&active?.live&&!active.keyboard)raf=win.requestAnimationFrame(tick);}
 function tick(t){raf=0;const s=active;if(!s?.live||s.keyboard)return;const dt=Math.min(.05,Math.max(0,(t-s.time)/1000));s.time=t;paint(s,dt);if(active===s&&opts.autoPan)requestPaint();}
 function begin(s){if(!current(s)||safe(opts.begin,s.data,s.el)===false){finish('blocked');return false;}s.live=true;s.el.classList.add('ba-drag-source');s.el.setAttribute('aria-grabbed','true');if(!s.keyboard){createGhost(s);try{s.el.setPointerCapture(s.id)}catch{}s.time=win.performance.now();requestPaint();}updateTargets(s,true);feedback('pickup',s);announce('들기 · '+(s.data.label||s.data.id||''));return true;}
 function complete(s,ok,why,{animate=true}={}){
 if(s.ghost){const reduce=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;if(!ok&&animate&&s.el.isConnected&&!reduce){clearReturn();const r=s.el.getBoundingClientRect(),g=s.ghost;returnGhost=g;g.style.transition='transform 150ms ease-out,opacity 150ms';g.style.transform=`translate3d(${r.left}px,${r.top}px,0)`;g.style.opacity='.12';returnTimer=win.setTimeout(clearReturn,170);}else s.ghost.remove();}
 if(!dead&&why!=='stale'&&why!=='destroy')feedback(ok?'accepted':why==='rejected'?'rejected':'cancel',s,{reason:why});safe(opts.end,s.data,{ok,reason:why,session:s.seq,motionPresented:ok&&!s.keyboard});announce(ok?'배치 완료':'이동 종료 · '+why);if(s.keyboard&&s.el.isConnected)s.el.focus({preventScroll:true});return ok;
 }
 function settle(p,ok,why,uncertain=false){if(pending!==p)return;pending=null;win.clearTimeout(p.timer);if(!ok)p.abort.abort();needsSync=uncertain;if(p.async)safe(opts.onPending,false,{session:p.s.seq,reason:why,needsSync});complete(p.s,ok,why,{animate:!uncertain});}
 function submit(s,t){const abort=new AbortController();let result;
 const p={s,abort,timer:0};pending=p;
 try{result=opts.commit(s.data,t,{session:s.seq,revision:s.revision,signal:abort.signal,motionPresented:!s.keyboard&&!!s.ghost});}catch(e){safe(opts.onError,e);settle(p,false,'commit-error',true);return false;}
 if(pending!==p)return false;
 if(!result||typeof result.then!=='function'){settle(p,result===true,result===true?'accepted':'rejected');return result===true;}
 s.ghost?.remove();s.ghost=null;p.async=true;
 p.timer=win.setTimeout(()=>settle(p,false,'timeout · 상태 재동기화 필요',true),Math.max(100,opts.ackTimeoutMs??12000));safe(opts.onPending,true,{session:s.seq});if(pending===p)announce('승인 대기');
 Promise.resolve(result).then(value=>settle(p,value===true,value===true?'accepted':'rejected'),e=>{if(pending!==p)return;safe(opts.onError,e);settle(p,false,'ack-error · 상태 재동기화 필요',true);});return false;
 }
 function finish(reason,e){const s=active;if(!s)return;active=null;if(raf)win.cancelAnimationFrame(raf);raf=0;if(s.live&&!s.keyboard)suppress=win.performance.now()+400;
 let target=null,verdict=null;if(reason==='drop'&&s.live&&current(s)){if(e)s.p=point(e);target=s.keyboard?s.keyboardTarget:safe(opts.target,hitPoint(s),s.data,s);verdict=check(s,target);}
 if(s.live){safe(opts.preview,s.data,null,{ok:false,reason:''});safe(opts.highlightTargets,s.data,[]);s.el.classList.remove('ba-drag-source');s.el.removeAttribute('aria-grabbed');try{if(s.el.hasPointerCapture(s.id))s.el.releasePointerCapture(s.id)}catch{}
 if(verdict?.ok&&current(s))return submit(s,target);
 return complete(s,false,verdict?.reason||reason,{animate:reason!=='destroy'&&reason!=='stale'});
 }else if(reason==='drop'&&current(s))safe(opts.tap,s.data,s.el);return false;
 }
 function source(e){const el=e.target.closest?.(opts.selector||'[data-drag]');if(!el||!root.contains(el)||el.disabled||el.getAttribute('aria-disabled')==='true')return null;const data=safe(opts.source,el,e);return data==null?null:{el,data};}
 function session(found,p,id,keyboard=false,type='mouse'){const r=found.el.getBoundingClientRect(),center=opts.anchor==='center'||type==='touch';return {...found,seq:++sequence,id,keyboard,p,start:p,rect:r,revision:opts.revision?.()??null,lift:type==='touch'?(opts.touchLift??34):0,grab:center?{x:.5,y:.5}:{x:clamp((p.x-r.left)/Math.max(1,r.width),0,1),y:clamp((p.y-r.top)/Math.max(1,r.height),0,1)},live:false,last:null,target:null};}
 listen(root,'pointerdown',e=>{if(!active)suppress=0;if(active||!allowed()||e.button!==0||e.isPrimary===false)return;const found=source(e);if(!found)return;clearReturn();active=session(found,point(e),e.pointerId,false,e.pointerType);});
 listen(win,'pointerdown',e=>{if(active&&!active.keyboard&&e.pointerId!==active.id&&!control(e))finish('multitouch');},{capture:true});
 listen(win,'pointermove',e=>{const s=active;if(!s||s.keyboard||e.pointerId!==s.id)return;s.p=point(e);if(!s.live&&Math.hypot(s.p.x-s.start.x,s.p.y-s.start.y)>=(opts.threshold??7)){if(!begin(s))return;}if(s.live){if(e.cancelable)e.preventDefault();requestPaint();}}, {passive:false});
 listen(win,'pointerup',e=>{if(active&&!active.keyboard&&e.pointerId===active.id)finish('drop',e);});
 for(const k of ['pointercancel','lostpointercapture'])listen(win,k,e=>{if(active&&!active.keyboard&&e.pointerId===active.id&&(k!=='lostpointercapture'||(e.composedPath?.()[0]||e.target)===active.el))finish(k);});
 listen(win,'blur',()=>finish('blur'));listen(doc,'visibilitychange',()=>{if(doc.hidden)finish('hidden');});
 listen(root,'dragstart',e=>{if(source(e))e.preventDefault();});
 listen(root,'click',e=>{if((win.performance.now()<suppress||((pending||needsSync)&&e.target.closest?.((opts.selector||'[data-drag]')+', [data-drop]')))&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}}, {capture:true});
 function transformActive(key){const s=active;if(!s?.live||!opts.transform||!current(s)||!['r','f'].includes(key))return false;if(safe(opts.transform,s.data,key)===false||active!==s)return false;if(!s.keyboard){s.ghost?.remove();createGhost(s);}s.last=null;updateTargets(s,true);if(s.keyboard){const ts=keyboardTargets(s);s.index=Math.max(0,Math.min(s.index??0,ts.length-1));s.keyboardTarget=ts[s.index]??null;}paint(s);feedback('transform',s,{key});return active===s;}
 function keyboardTargets(s){return safe(opts.targets,s.data)||[];}
 function keyboardMove(s,step){const ts=keyboardTargets(s);if(!ts.length)return;s.index=((s.index??-1)+step+ts.length)%ts.length;s.keyboardTarget=ts[s.index];safe(opts.reveal,s.keyboardTarget);paint(s);}
 listen(root,'keydown',e=>{if(opts.keyboard===false)return;if(active?.keyboard){const s=active;if(e.key==='Tab'){finish('focus-exit');}else if(e.key==='Escape'){e.preventDefault();finish('escape');}else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)finish('drop');}else if(opts.transform&&['r','f'].includes(e.key.toLowerCase())&&!e.repeat){e.preventDefault();transformActive(e.key.toLowerCase());}else if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();keyboardMove(s,e.key==='ArrowLeft'||e.key==='ArrowUp'||e.shiftKey?-1:1);}return;}if((e.key===' '||e.key==='Enter')&&!e.repeat&&!active&&allowed()){const f=source(e);if(!f||!opts.targets)return;e.preventDefault();const r=f.el.getBoundingClientRect();active=session(f,{x:r.left+r.width/2,y:r.top+r.height/2},-1,true);if(begin(active))keyboardMove(active,1);}});
 listen(win,'keydown',e=>{if(!active?.live||active.keyboard)return;if(e.key==='Escape'){e.preventDefault();finish('escape');}else if(opts.transform&&['r','f'].includes(e.key.toLowerCase())&&!e.repeat){e.preventDefault();transformActive(e.key.toLowerCase());}});
 return {cancel:()=>finish('cancel'),transform:transformActive,refresh(){if(active&&!current(active))finish('stale');else if(active?.live){updateTargets(active,true);paint(active);}},reconcile(){if(pending)settle(pending,false,'resync',false);needsSync=false;},get pending(){return !!pending;},get needsSync(){return needsSync;},get active(){return !!active||!!pending||needsSync;},get dragging(){return !!active?.live;},destroy(){if(dead)return;dead=true;finish('destroy');if(pending)settle(pending,false,'destroy',false);ab.abort();clearReturn();status.remove();}};
}
// Snapshot the visible card once: ghost is portaled outside game-scoped styles.
function visualClone(node){
 if(!node)return null;const copy=node.cloneNode(true),win=node.ownerDocument.defaultView;
 const props=['display','position','inset','top','right','bottom','left','width','height','min-width','min-height','max-width','max-height','aspect-ratio','box-sizing','padding','margin','border','border-radius','box-shadow','background','background-image','background-size','background-position','background-repeat','color','font','font-family','font-size','font-weight','line-height','text-align','white-space','text-shadow','letter-spacing','opacity','visibility','overflow','object-fit','object-position','transform','transform-origin','filter','z-index','align-items','justify-content','place-items','place-content','flex-direction','flex-wrap','gap','grid-template-columns','grid-template-rows','pointer-events'];
 const from=[node,...node.querySelectorAll('*')],to=[copy,...copy.querySelectorAll('*')];
 for(let i=0;i<from.length;i++){const target=to[i],cs=win.getComputedStyle(from[i]);for(const key of props){const v=cs.getPropertyValue(key);if(v)target.style.setProperty(key,v)}for(const key of ['id','name','tabindex','aria-grabbed'])target.removeAttribute(key);}
 Object.assign(copy.style,{position:'relative',inset:'auto',width:'100%',height:'100%',minWidth:'0',minHeight:'0',maxWidth:'none',maxHeight:'none',margin:'0',transform:'none',opacity:'1',pointerEvents:'none'});
 return copy;
}
function hitDOM(root,p,selector='[data-drop]'){const scope=root.getRootNode?.()||root.ownerDocument;const hit=typeof scope?.elementFromPoint==='function'?scope.elementFromPoint(p.x,p.y):root.ownerDocument.elementFromPoint(p.x,p.y);const el=hit?.closest(selector);return el&&root.contains(el)?el:null;}
function scrollAt(el,p,dt){const v=edge(p,el.getBoundingClientRect());el.scrollLeft+=v.x*dt;el.scrollTop+=v.y*dt;return v;}
function nearest(p,candidates,maxDistance=22){let best=null,d=maxDistance;for(const c of candidates){if(!Number.isFinite(c.x)||!Number.isFinite(c.y))continue;const n=Math.hypot(c.x-p.x,c.y-p.y);if(n<=d&&(best===null||n<d)){best=c;d=n;}}return best;}
// Guest-only drop acknowledgement: transport send is not authority acceptance.
// Match the game's public action evidence, never an unrelated newer revision.
function confirmView(net,send,accepts,signal){
 if(net?.role!=='guest'||signal?.aborted)return Promise.resolve(false);
 const before=net.rev;
 return new Promise((resolve,reject)=>{
  const off=[];let done=false;
  const finish=(ok,error)=>{if(done)return;done=true;signal?.removeEventListener('abort',abort);for(const f of off)try{f?.()}catch{}if(error)reject(error);else resolve(ok);};
  const abort=()=>finish(false);
  const add=(kind,fn)=>{const f=net.on(kind,fn);if(done)f?.();else off.push(f);};
  signal?.addEventListener('abort',abort,{once:true});
  try{
   add('view',(v,rev)=>{if(rev<=before)return;try{if(accepts(v,rev))finish(true);}catch(e){finish(false,e);}});
   add('reject',()=>finish(false));
   add('lost',()=>finish(false));
   add('end',()=>finish(false,new Error('Game ended before drop confirmation')));
   if(!done&&!send())finish(false);
  }catch(e){finish(false,e);}
 });
}
// After an indeterminate timeout, request a fresh authority view. Never replay a move.
function recoveryOptions(net){return {onPending:(active,info)=>{if(!active&&info?.needsSync&&net?.role==='guest')net.sync?.();}};}
function watchRecovery(net,drag){if(net?.role!=='guest')return ()=>{};return net.on('view',()=>{if(drag.needsSync)drag.reconcile();});}
return {mount,hitDOM,edge,scrollAt,inside,nearest,visualClone,confirmView,recoveryOptions,watchRecovery,frameSource:()=> '('+dragFactory.toString()+')()'};
})();
export {BoardDrag};
export default BoardDrag;
