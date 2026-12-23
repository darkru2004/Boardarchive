// Shared illustrated button FX: presentation only. Use a game-scoped FX instance.
import {indexedArt} from '../core/art-slot.js';
export function createButtonArtFX(ctx,fx,doc=globalThis.document){
 const groups={tap:'ui-click-flash',confirm:'ui-confirm-ring'};
 const images={};const active=new Set();let dead=false;
 for(const [key,group] of Object.entries(groups)){
  const src=indexedArt(ctx,group,1)[0];if(!src||!doc)continue;
  const im=doc.createElement('img');im.src=src;im.alt='';images[key]=im;
 }
 function play(el,kind='tap',event){
  const source=images[kind];if(dead||!fx?.on||!source?.complete||!source.naturalWidth||!el?.isConnected||el.disabled||el.getAttribute('aria-disabled')==='true'||doc.hidden||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return false;
  const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;
  const point=kind==='tap'&&event?.detail>0&&event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom;
  const x=point?event.clientX:r.left+r.width/2,y=point?event.clientY:r.top+r.height/2;
  const size=kind==='confirm'?Math.max(90,Math.min(180,r.width*1.55)):Math.max(52,Math.min(94,r.height*1.8));
  const im=source.cloneNode();im.setAttribute('aria-hidden','true');
  Object.assign(im.style,{position:'fixed',left:x+'px',top:y+'px',width:size+'px',height:size+'px',objectFit:'contain',pointerEvents:'none',zIndex:'14000',margin:'0',opacity:'0',transform:'translate(-50%,-50%) scale(.5)'});
  while(active.size>=4)active.values().next().value();
  doc.body.append(im);
  const release=fx.ownPortal?.(im);let finished=false;
  const clear=()=>{if(finished)return;finished=true;active.delete(clear);release?.();im.remove();};active.add(clear);
  const frames=kind==='confirm'?[{transform:'translate(-50%,-50%) scale(.55)',opacity:.15},{transform:'translate(-50%,-50%) scale(.94)',opacity:.85,offset:.24},{transform:'translate(-50%,-50%) scale(1.45)',opacity:0}]:[{transform:'translate(-50%,-50%) scale(.35)',opacity:.3},{transform:'translate(-50%,-50%) scale(.9)',opacity:.92,offset:.22},{transform:'translate(-50%,-50%) scale(1.22)',opacity:0}];
  try{Promise.resolve(fx.anim(im,frames,{duration:kind==='confirm'?300:150,easing:'ease-out',composite:'replace'})).finally(clear).catch(()=>{});}catch{clear();}
  return true;
 }
 return {play,dispose(){dead=true;for(const clear of [...active])clear();}};
}
