// In-game background choice is local presentation state, never game or theme state.
const TEXTURES=Object.freeze([
 ['wood_walnut','월넛 원목'],['wood_oak','밝은 오크 원목'],['wood_mahogany','마호가니 원목'],
 ['felt_green','초록 펠트'],['felt_navy','남색 펠트'],['felt_burgundy','와인색 펠트'],
 ['leather_black','검정 가죽'],['leather_brown','갈색 가죽'],['linen_beige','베이지 리넨'],['parchment','양피지']
]);
// Representatives by material/brightness. Keep every original asset available in the full list.
const FEATURED_TEXTURES=new Set(['wood_walnut','wood_oak','felt_navy','leather_black','linen_beige','parchment']);
// A small in-memory cache avoids decoding the same installed image on every game entry.
const fingerprints=new Map();
async function fingerprint(doc,opt){
 if(!/^(data:image\/|blob:)/i.test(opt.url))return null; // no remote image reads or CORS requests
 const cached=fingerprints.get(opt.id);if(cached?.url===opt.url)return cached.value;
 const value=await new Promise(resolve=>{
  const img=new doc.defaultView.Image();let done=false;
  const finish=v=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(v);};
  const timer=setTimeout(()=>finish(null),2500);
  img.onerror=()=>finish(null);img.onload=()=>{try{
   const canvas=doc.createElement('canvas');canvas.width=canvas.height=16;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx||!img.naturalWidth||!img.naturalHeight)return finish(null);
   ctx.fillStyle='#808080';ctx.fillRect(0,0,16,16);ctx.drawImage(img,0,0,16,16);
   const data=ctx.getImageData(0,0,16,16).data,pixels=[],gray=[];
   for(let i=0;i<data.length;i+=4){pixels.push(data[i],data[i+1],data[i+2]);gray.push(data[i]*.299+data[i+1]*.587+data[i+2]*.114);}
   const edges=[];for(let y=0;y<16;y++)for(let x=0;x<15;x++)edges.push(gray[y*16+x+1]-gray[y*16+x]);
   finish({ratio:img.naturalWidth/img.naturalHeight,pixels,edges});
  }catch{finish(null);}};img.src=opt.url;
 });
 if(value){fingerprints.set(opt.id,{url:opt.url,value});while(fingerprints.size>96)fingerprints.delete(fingerprints.keys().next().value);}
 return value;
}
function nearDuplicate(a,b){
 if(!a||!b||Math.abs(Math.log(a.ratio/b.ratio))>.09)return false;
 let delta=0,large=0,edges=0;
 for(let i=0;i<a.pixels.length;i++){const n=Math.abs(a.pixels[i]-b.pixels[i]);delta+=n;if(n>24)large++;}
 for(let i=0;i<a.edges.length;i++){const x=a.edges[i],y=b.edges[i];if(Math.abs(x)>8&&Math.abs(y)>8&&Math.sign(x)!==Math.sign(y))edges++;}
 // Conservative same-composition detection, not speculative semantic similarity.
 return delta/a.pixels.length<=7&&large/a.pixels.length<=.025&&edges<=5;
}
const ART_KEY=/^art:([a-z0-9-]+):(bg|table|background|bg-portrait|bg-landscape|bg-vengeance):([0-9]+)$/;
const safeImage=v=>typeof v==='string'&&/^(?:data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$|blob:[^"\s<>]+|https?:\/\/[^"\s<>]+)$/i.test(v);
const imageCss=url=>'url('+JSON.stringify(url)+')';
// Explicit outer surface; never query into card, map, tile, zone or panel descendants.
function surface(host,id){
 const children=Array.from(host.children).filter(n=>!['STYLE','LINK','SCRIPT','TEMPLATE'].includes(n.tagName));
 if(id==='bohnanza'){const main=children.find(n=>n.shadowRoot?.querySelector('main'))?.shadowRoot?.querySelector('main');if(main)return main;}
 const known=children.find(n=>n.classList.contains('g-'+id)||(id==='nothanks'&&n.classList.contains('g-nt'))||(id==='ohanami'&&n.classList.contains('ohanami-v2')));
 if(known)return known;
 // Some legacy games use a shortened g-* class. Only an outer direct child can qualify.
 return children.find(n=>Array.from(n.classList).some(c=>/^g-[a-z0-9-]+$/.test(c))&&!n.matches('[data-ui-role], [data-zone], [data-board]'))||host;
}
const OVERRIDE='[data-ba-live-bg]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background-image:var(--ba-live-background-image)!important;background-size:cover!important;background-position:center center!important;background-repeat:no-repeat!important;background-blend-mode:normal!important;background-attachment:scroll!important}';
export function attachLiveBackground({app,entry,host,menu}){
 if(!host||!menu?.panel)return null;
 const doc=host.ownerDocument,key='ba-live-bg:'+entry.id,options=new Map();
 const games=new Map((app.games||[]).map(g=>[g.id,g.name||g.id]));
 const own=[],shared=[];
 for(const k of app.portraits?.keys?.()||[]){
  if(typeof k!=='string')continue;
  const m=ART_KEY.exec(k),url=m&&app.portraits.get(k);if(!m||!safeImage(url))continue;
  const [,id,group,slot]=m;
  // Only explicitly declared decorative background slots; never borrow board/map artwork.
  const item=(app.games||[]).find(g=>g.id===id);
  if(!item?.art?.groups?.some(g=>g.id===group))continue;
  const label=(games.get(id)||id)+(group==='bg-vengeance'?' · 복수 모드':group==='bg-portrait'?' · 세로':group==='bg-landscape'?' · 가로':'')+(Number(slot)>1?' #'+Number(slot):'');
  const opt={id:k,label,url};(id===entry.id?own:shared).push(opt);
 }
 const textures=TEXTURES.map(([id,label])=>({id:'texture:'+id,label,url:new URL('../assets/common/backgrounds/'+id+'.webp',import.meta.url).href,featured:FEATURED_TEXTURES.has(id)}));
 const group=doc.createElement('div');group.className='ba-live-bg-controls';
 const label=doc.createElement('label');label.textContent='배경';
 const select=doc.createElement('select');select.setAttribute('aria-label','게임 배경 선택');
 const defaultOpt={id:'default',label:'기본 배경'};
 shared.sort((a,b)=>a.label.localeCompare(b.label,'ko'));own.sort((a,b)=>a.label.localeCompare(b.label,'ko'));
 const all=[defaultOpt,...own,...textures,...shared];for(const o of all)options.set(o.id,o);
 const hidden=new Set(textures.filter(o=>!o.featured).map(o=>o.id)),seen=new Set();
 for(const o of [...own,...shared]){if(seen.has(o.url))hidden.add(o.id);else seen.add(o.url);}
 const toggle=doc.createElement('button');toggle.type='button';toggle.className='ba-live-bg-expand';toggle.setAttribute('aria-expanded','false');
 label.append(select);group.append(label,toggle);
 const note=doc.createElement('small');note.setAttribute('aria-live','polite');group.append(note);
 menu.panel.append(group);menu.panel.parentElement?.setAttribute('data-ba-background-menu','true');
 let current='default',target=null,style=null,disposed=false,showAll=false,scanning=false,scanned=false;
 try{const saved=doc.defaultView.localStorage.getItem(key);if(options.has(saved))current=saved;}catch{}
 function refreshList(){
  const option=(parent,o)=>{const n=doc.createElement('option');n.value=o.id;n.textContent=o.label+(hidden.has(o.id)&&o.id===current&&!showAll?' · 현재 사용':'');parent.append(n);};
  const optgroup=(name,arr)=>{const visible=arr.filter(o=>showAll||!hidden.has(o.id)||o.id===current);if(!visible.length)return;const g=doc.createElement('optgroup');g.label=name;visible.forEach(o=>option(g,o));select.append(g);};
  select.replaceChildren();option(select,defaultOpt);optgroup('이 게임의 등록 배경',own);optgroup('공용 배경',textures);optgroup('다른 게임의 등록 배경',shared);
  select.value=current;toggle.textContent=showAll?'대표 배경만 보기':'숨긴 배경 '+hidden.size+'개 보기';toggle.setAttribute('aria-expanded',String(showAll));
 }
 toggle.addEventListener('click',()=>{showAll=!showAll;refreshList();});
 refreshList();
 // Installed images live on the device. Compare them there when the menu is opened;
 // don't transmit artwork or delay the game mount. Current saved choices remain visible.
 async function scan(){
  if(disposed||scanning||scanned)return;scanning=true;
  const reps=[],candidates=[...own,...shared].filter(o=>!hidden.has(o.id));
  try{
   for(let i=0;i<candidates.length&&!disposed;i+=3){
    const batch=candidates.slice(i,i+3),values=await Promise.all(batch.map(o=>fingerprint(doc,o)));
    if(disposed)return;
    batch.forEach((o,j)=>{const fp=values[j];if(fp&&reps.some(r=>nearDuplicate(r,fp)))hidden.add(o.id);else if(fp)reps.push(fp);});
   }
   if(!disposed){scanned=true;refreshList();}
  }finally{scanning=false;}
 }
 const menuNode=menu.panel.parentElement;
 const menuObserver=new MutationObserver(()=>{if(menuNode?.classList.contains('open'))void scan().catch(()=>{});});
 if(menuNode)menuObserver.observe(menuNode,{attributes:true,attributeFilter:['class']});
 if(menuNode?.classList.contains('open'))void scan().catch(()=>{});
 function clear(){if(target){target.removeAttribute('data-ba-live-bg');target.style.removeProperty('--ba-live-background-image');target=null;}style?.remove();style=null;}
 function apply(){
  if(disposed)return;
  const next=surface(host,entry.id),opt=options.get(current);
  if(current==='default'||!opt?.url){clear();note.textContent='게임 원래 배경';return;}
  if(target!==next){clear();target=next;style=doc.createElement('style');style.textContent=OVERRIDE;const scope=target.getRootNode();(scope.nodeType===11?scope:doc.head).append(style);}
  // CSS override leaves the native inline background intact, including later mode changes.
  target.style.setProperty('--ba-live-background-image',imageCss(opt.url));target.setAttribute('data-ba-live-bg','true');
  note.textContent=target===host?'외곽 배경 · 게임판 유지':'현재 선택은 이 게임에 저장';
 }
 select.value=current;select.addEventListener('change',()=>{current=options.has(select.value)?select.value:'default';try{doc.defaultView.localStorage.setItem(key,current);}catch{}apply();refreshList();});
 // A game may replace its outer surface. Do not observe animated cards or subtrees.
 const observer=new MutationObserver(()=>{if(!disposed&&current!=='default'&&surface(host,entry.id)!==target)apply();});observer.observe(host,{childList:true});
 apply();
 return {dispose(){if(disposed)return;disposed=true;observer.disconnect();menuObserver.disconnect();clear();group.remove();menu.panel.parentElement?.removeAttribute('data-ba-background-menu');}};
}
