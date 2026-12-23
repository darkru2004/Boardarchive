/* Presentation-only effects; use the existing Archive FX implementation via an injected scope. */
export function createTokenEffects(root,{fx,resolveDefinition,resolveArt,flightProfile,soundOwner=resolveArt?'game':'token'}={}){
 const doc=root.ownerDocument,NS='http://www.w3.org/2000/svg';
 let host=null,scope=null,dropPortal=null,dead=false,generation=0;
 const ghosts=new Set(),hidden=new Map();
 function reveal(n,record){if(hidden.get(n)!==record)return;hidden.delete(n);n.style.visibility=record.value;}
 function hide(n){if(!n?.style||hidden.has(n))return null;const r={value:n.style.visibility};hidden.set(n,r);n.style.visibility='hidden';return ()=>reveal(n,r);}
 function cancel(){
  generation++;
  if(scope&&scope!==fx)scope.cancelFlights?.();
  for(const g of ghosts){try{for(const a of g.getAnimations?.()||[])a.cancel();}catch{}g.remove();}
  ghosts.clear();for(const [n,r] of hidden)reveal(n,r);
 }
 function dispose(){if(dead)return;dead=true;cancel();if(scope&&scope!==fx)scope.releaseScope?.();dropPortal?.();dropPortal=null;host?.remove();host=null;scope=null;}
 function getScope(){
  if(!fx||dead)return null;
  if(scope&&host?.isConnected!==false){const parent=doc.fullscreenElement||doc.body;if(parent&&host.parentNode!==parent)parent.appendChild(host);return scope;}
  if(host){if(scope!==fx)scope?.releaseScope?.();dropPortal?.();dropPortal=null;host.remove();host=null;scope=null;}
  // Use an owned HTML subtree. Do not skip/destroy a shared game FX scope.
  if(root.isConnected===false)return null;
  const parent=doc.fullscreenElement||doc.body;
  if(!parent||!fx.scope)return null;
  host=doc.createElement('div');host.setAttribute('class','ba-token-fx-host');host.setAttribute('aria-hidden','true');host.inert=true;host.style.cssText='position:fixed!important;inset:0!important;width:0!important;height:0!important;pointer-events:none!important;overflow:visible!important;';parent.appendChild(host);dropPortal=fx.ownPortal?.(host);
  try{scope=fx.scope(host);}catch{dropPortal?.();dropPortal=null;host.remove();host=null;return null;}if(!scope){dropPortal?.();dropPortal=null;host.remove();host=null;}return scope;
 }
 function rect(r){
  if(!r)return null;
  const x=r.left??r.x,y=r.top??r.y,w=r.width??r.w,h=r.height??r.h;
  return [x,y,w,h].every(Number.isFinite)&&w>0&&h>0?{x,y,w,h}:null;
 }
 function ghost(event){
  const d=resolveDefinition(event.type);if(!d)return null;
  const g=doc.createElement('div');g.setAttribute('class','ba-token-flight');g.setAttribute('aria-hidden','true');
  g.style.setProperty('--ba-flight-color',d.fallback.color);
  g.textContent=d.fallback.glyph;
  // Opt-in artwork is resolved by the token renderer's existing safeArt gate.
  // Only the public definition is used, never a private DOM node or identity.
  const src=d.artKey&&resolveArt?.(d.artKey);if(src){g.textContent='';g.setAttribute('data-flight-art','true');Object.assign(g.style,{backgroundImage:'url('+JSON.stringify(src)+')',backgroundColor:'transparent',backgroundSize:'contain',backgroundPosition:'center',backgroundRepeat:'no-repeat',border:'0',borderRadius:'0',textShadow:'none'});}
  // Flight uses a neutral, single-piece visual derived only from the public definition.
  // The actual group's DOM (including owner/count/IDs) is never cloned.
  return g;
 }
 function play(events,before,after,{speed=1,quality='normal',motion=true,origins,phases,beforePhase}={},destinations){
  if(dead||!events.length||doc.hidden)return Promise.resolve();
  const api=getScope();if(!api)return Promise.resolve();const epoch=generation;const animate=motion&&api.on!==false&&typeof api.fly==='function'&&!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const phaseOf=e=>phases?.get?.(e.id)??0;const groups=[...new Set(events.map(phaseOf))].sort((a,b)=>a-b);const pendingHides=new Map();
  if(animate&&resolveArt&&groups.length>1)for(const e of events){if(phaseOf(e)>groups[0]&&e.toId&&e.samples===1){const restore=hide(destinations?.get(e.toId));if(restore)pendingHides.set(e.id,restore);}}
  async function runPhase(phase){const jobs=[];for(const e of events.filter(e=>phaseOf(e)===phase)){
   if(dead||epoch!==generation)break;
   if(soundOwner==='token')try{api.sfx?.(e.kind==='move'?'tile.place':e.kind==='consume'?'chip.one':e.quantity>1?'chip.many':'chip.one',{eventId:e.id,subject:'token'});}catch{}
   if(!animate)continue;
   let a=rect(before.get(e.fromId)),b=rect(after.get(e.toId));
   if(e.kind==='gain'&&b)a=rect(origins?.get?.(e.id))||{...b,y:b.y-32};
   if(e.kind==='consume'&&a)b={...a,y:a.y-32};
   if(!a||!b)continue;
   if(api.claimMotion&&!api.claimMotion(e.id,'token:'+(e.toId??e.fromId)))continue;
   const count=quality==='low'?1:e.samples;
   for(let i=0;i<count&&ghosts.size<8;i++){
    const g=ghost(e);if(!g)continue;
    const art=!!resolveArt&&g.getAttribute('data-flight-art')==='true';
    const size=art?Math.max(16,Math.min(60,a.w,a.h)):Math.max(16,Math.min(48,a.w,a.h,b.w,b.h));
    const clamp=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
    let profile={};if(art)try{profile=flightProfile?.(e)||{}}catch{}
    const restore=art&&count===1&&e.toId?(pendingHides.get(e.id)||hide(destinations?.get(e.toId))):null;
    const cleanup=()=>{restore?.();ghosts.delete(g);g.remove()};
    ghosts.add(g);
    try{
     // No delayed FX jobs, no destination hiding, no shared skip(), no trail RAF.
     const job=api.fly({from:{...a,x:a.x+i*3},to:{...b,x:b.x+i*3},node:g,size:{w:size,h:size},dur:Math.round((art?clamp(profile.duration,200,650,440):360)/Math.max(.5,Math.min(2,speed))),arc:art?clamp(profile.arc,.02,.5,.22):e.kind==='move'?.12:.22,spin:art?clamp(profile.spin,-35,35,0):e.kind==='move'?0:45,hide:false,trail:art&&quality!=='low'&&/^#[0-9a-f]{6}$/i.test(profile.trail||'')?profile.trail:false,land:false,fade:e.kind==='consume',...(art?{scale:Math.max(.45,Math.min(1.5,Math.min(b.w,b.h)/size))}:{})});
     jobs.push(Promise.resolve(job).catch(()=>{}).then(cleanup));
    }catch{cleanup();}
   }
   // The art-flight host owns its event-specific audio (no doubled landing).

  }await Promise.allSettled(jobs);}
  return (async()=>{try{for(const phase of groups){if(dead||epoch!==generation)break;if(beforePhase)await beforePhase(phase);if(dead||epoch!==generation)break;await runPhase(phase);}}finally{for(const restore of pendingHides.values())restore();}})();
 }
 return {play,cancel,dispose,stats:()=>({ghosts:ghosts.size})};
}
