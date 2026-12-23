import {cardDefinition,cardBack,cardView,cardGeometry,safeCardArt,indexCards} from '../core/card-engine.js';
export function createCardRenderer({document:doc=globalThis.document,definitions=[],backs=[],resolveArt=()=>null,acquireArt=null,numbers=null,factories={},onError=()=>{}}={}){
 if(!doc?.createElement)throw new TypeError('document required');
 const defs=indexCards(definitions,cardDefinition),backDefs=indexCards(backs,cardBack),live=new Set();let dead=false;
 const generic=cardBack({id:'common'});const report=e=>{try{onError(e);}catch{}};
 function describe(input){if(dead)throw new Error('renderer disposed');const v=cardView(input),front=v.face==='front',def=front?defs.get(v.definitionId):null;if(front&&!def)throw new TypeError('unknown front definition');const back=front?null:backDefs.get(v.backKey)||generic;const g=cardGeometry(front?def.aspect:v.aspect||back.aspect,v.rotation);return {v,front,def,back,g};}
 function validateView(input){const {g}=describe(input);if(g.aspect<.01||g.aspect>100)throw new TypeError('invalid layout card aspect');return g.aspect;}
 function render(input){
  const {v,front,def,back,g}=describe(input);
  const root=doc.createElement('div');root.className='ba-card';root.dataset.cardId=v.id;root.dataset.face=v.face;if(front&&def.material!=='none')root.dataset.material=def.material;root.style.setProperty('--ba-card-ratio',String(g.aspect));
  root.setAttribute('role','img');root.setAttribute('aria-label',front?def.label:back.label);
  const body=doc.createElement('div');body.className='ba-card-body';body.style.setProperty('--ba-card-inner-w',g.innerWidth+'%');body.style.setProperty('--ba-card-inner-h',g.innerHeight+'%');body.style.setProperty('--ba-card-rotation',g.rotation+'deg');body.setAttribute('aria-hidden','true');root.append(body);
  const fallback=doc.createElement('span');fallback.className='ba-card-fallback';fallback.textContent=front?def.fallback.label:back.label;body.append(fallback);
  const color=front?def.fallback.color:back.color;if(color)body.style.setProperty('--ba-card-color',color);
  const clean=[];let disposed=false;
  function image(ref,holder,fit,onLoad){
   if(!ref)return false;let url=null,lease=null;try{if(acquireArt){lease=acquireArt(ref);url=lease?.url;}else url=safeCardArt(resolveArt(ref),doc.baseURI);}catch(e){report(e);}if(!url){lease?.release();return false;}if(lease)clean.push(()=>lease.release());
   const im=doc.createElement('img');im.alt='';im.draggable=false;im.decoding='async';im.style.objectFit=fit;im.className='ba-card-image';
   const load=()=>{if(!disposed)onLoad?.();},error=()=>{if(!disposed){im.remove();lease?.release();}};
   im.addEventListener('load',load);im.addEventListener('error',error);clean.push(()=>{im.removeEventListener('load',load);im.removeEventListener('error',error);im.removeAttribute('src');});
   holder.append(im);im.src=url;return true;
  }
  try{
   if(!front){image(back.art,body,back.fit,()=>{fallback.hidden=true;});}
   else if(def.renderer==='image'){image(def.art,body,def.fit,()=>{fallback.hidden=true;});}
   else if(def.renderer==='layers'){
    let readable=false,artCount=0,artLoaded=0;
    for(const l of def.layers){
     const box=doc.createElement('span');box.className='ba-card-layer ba-card-layer-'+l.kind;const [x,y,w,h]=l.rect;Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});if(l.color)box.style.color=l.color;
     if(l.kind==='art'){artCount++;image(l.art,box,l.fit,()=>{artLoaded++;if(artLoaded===artCount&&!readable)fallback.hidden=true;});}
     else if(l.kind==='number'){let n;try{n=numbers?.render?.(l.value,{tier:'standard'});}catch(e){report(e);}if(n&&n.nodeType===1&&!n.parentNode)box.append(n);else box.textContent=String(l.value);readable=true;}
     else {box.textContent=l.text;if(l.text)readable=true;}
     body.append(box);
    }
    if(readable)fallback.hidden=true;
   }else{
    const fn=Object.hasOwn(factories,def.id)?factories[def.id]:null;
    if(typeof fn==='function'){const result=fn(def,v,doc);const node=result?.node??result;if(node?.nodeType===1&&!node.parentNode&&node.ownerDocument===doc){body.append(node);fallback.hidden=true;if(typeof result?.dispose==='function')clean.push(()=>result.dispose());}else throw new TypeError('factory must return a fresh local element');}
   }
  }catch(e){report(e);fallback.hidden=false;}
  const handle={element:root,view:v,aspect:g.aspect,material:front?def.material:'none',dispose(){if(disposed)return;disposed=true;for(const fn of clean.splice(0)){try{fn();}catch(e){report(e);}}root.remove();root.replaceChildren();live.delete(handle);}};
  live.add(handle);return handle;
 }
 // Motion may render standard art/layers and backs, but must not run game-specific
 // factories a second time or use their interactive nodes as ghosts.
 function renderMotion(input){if(!input)return null;const d=describe(input);if(d.front&&!['image','layers'].includes(d.def.renderer))return null;return render(input);}
 return {render,renderMotion,validateView,dispose(){if(dead)return;dead=true;for(const h of [...live])h.dispose();},get size(){return live.size;}};
}
