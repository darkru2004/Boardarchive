/* Presentation-only effects; use the existing Archive FX implementation via an injected scope. */
export function createTokenEffects(root,{fx,resolveDefinition,resolveArt,safeArt}={}){
 const doc=root.ownerDocument,NS='http://www.w3.org/2000/svg';
 let host=null,scope=null,dead=false;
 const ghosts=new Set();
 function cancel(){
  for(const g of ghosts){try{for(const a of g.getAnimations?.()||[])a.cancel();}catch{}g.remove();}
  ghosts.clear();
 }
 function dispose(){if(dead)return;dead=true;cancel();host?.remove();host=null;scope=null;}
 function getScope(){
  if(!fx||fx.on===false||dead)return null;
  if(scope&&host?.isConnected!==false)return scope;
  if(host){host.remove();host=null;scope=null;}
  // Use an owned HTML subtree. Do not skip/destroy a shared game FX scope.
  if(root.isConnected===false)return null;
  const parent=root.namespaceURI===NS?doc.body:root;
  if(!parent||!fx.scope)return null;
  host=doc.createElement('div');host.setAttribute('class','ba-token-fx-host');host.setAttribute('aria-hidden','true');parent.appendChild(host);
  try{scope=fx.scope(host);}catch{host.remove();host=null;return null;}if(!scope){host.remove();host=null;}return scope;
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
  // Flight uses a neutral, single-piece visual derived only from the public definition.
  // The actual group's DOM (including owner/count/IDs) is never cloned.
  return g;
 }
 function play(events,before,after,{speed=1,quality='normal'}={}){
  if(dead||!events.length||doc.hidden||doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const api=getScope();if(!api||api.on===false||typeof api.fly!=='function')return;
  for(const e of events){
   let a=rect(before.get(e.fromId)),b=rect(after.get(e.toId));
   if(e.kind==='gain'&&b)a={...b,y:b.y-32};
   if(e.kind==='consume'&&a)b={...a,y:a.y-32};
   if(!a||!b)continue;
   const count=quality==='low'?1:e.samples;
   for(let i=0;i<count&&ghosts.size<8;i++){
    const g=ghost(e);if(!g)continue;
    const size=Math.max(16,Math.min(48,a.w,a.h,b.w,b.h));
    ghosts.add(g);
    try{
     // No delayed FX jobs, no destination hiding, no shared skip(), no trail RAF.
     const job=api.fly({from:{...a,x:a.x+i*3},to:{...b,x:b.x+i*3},node:g,size:{w:size,h:size},dur:Math.round(360/Math.max(.5,Math.min(2,speed))),arc:e.kind==='move'?.12:.22,spin:e.kind==='move'?0:45,hide:false,trail:false,land:false,fade:e.kind==='consume'});
     Promise.resolve(job).catch(()=>{}).then(()=>{ghosts.delete(g);g.remove();});
    }catch{ghosts.delete(g);g.remove();}
   }
   try{api.sfx?.(e.kind==='move'?'place':e.kind==='consume'?'chip':e.quantity>1?'chips':'chip');}catch{}
  }
 }
 return {play,cancel,dispose,stats:()=>({ghosts:ghosts.size})};
}
