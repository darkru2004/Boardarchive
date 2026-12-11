// In-game background choice is local presentation state, never game or theme state.
const TEXTURES=Object.freeze([
 ['wood_walnut','월넛 원목'],['wood_oak','밝은 오크 원목'],['wood_mahogany','마호가니 원목'],
 ['felt_green','초록 펠트'],['felt_navy','남색 펠트'],['felt_burgundy','와인색 펠트'],
 ['leather_black','검정 가죽'],['leather_brown','갈색 가죽'],['linen_beige','베이지 리넨'],['parchment','양피지']
]);
// One logical background, three independent compositions. Common asset JSON imports
// use gameId:"all", images["background:bg01:phone"] (and :tablet-portrait / :tablet-landscape).
export const BACKGROUND_SETS=Object.freeze([
 ['bg01','파티'],['bg02','동화'],['bg03','자연'],['bg04','카페'],
 ['bg05','판타지'],['bg06','우주'],['bg07','레트로'],['bg08','모던']
]);
export const BACKGROUND_VARIANTS=Object.freeze(['phone','tablet-portrait','tablet-landscape']);
export function backgroundVariant(width,height){
 if(!(width>0&&height>0))return 'phone';
 return width>=height?'tablet-landscape':height/width>=1.85?'phone':'tablet-portrait';
}
export function installedBackgroundSets(app){
 const sets=[];
 for(const [id,label] of BACKGROUND_SETS){
  const variants=Object.fromEntries(BACKGROUND_VARIANTS.map(v=>[v,app.portraits?.get?.('background:'+id+':'+v)]));
  if(BACKGROUND_VARIANTS.every(v=>safeImage(variants[v])))sets.push({id:'set:'+id,label,variants});
 }
 return sets;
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
 const textures=TEXTURES.map(([id,label])=>({id:'texture:'+id,label,url:new URL('../assets/common/backgrounds/'+id+'.webp',import.meta.url).href}));
 const sets=installedBackgroundSets(app);
 const group=doc.createElement('div');group.className='ba-live-bg-controls';
 const label=doc.createElement('label');label.textContent='배경';
 const select=doc.createElement('select');select.setAttribute('aria-label','게임 배경 선택');
 const defaultOpt={id:'default',label:'기본 배경'};
 shared.sort((a,b)=>a.label.localeCompare(b.label,'ko'));own.sort((a,b)=>a.label.localeCompare(b.label,'ko'));
 const all=[defaultOpt,...sets,...own,...textures,...shared];for(const o of all)options.set(o.id,o);
 const option=(parent,o)=>{const n=doc.createElement('option');n.value=o.id;n.textContent=o.label;parent.append(n);};
 const optgroup=(name,arr)=>{if(!arr.length)return;const g=doc.createElement('optgroup');g.label=name;arr.forEach(o=>option(g,o));select.append(g);};
 option(select,defaultOpt);optgroup('신규 배경',sets);optgroup('(구) 배경',[...own,...textures,...shared]);
 label.append(select);group.append(label);
 const note=doc.createElement('small');note.setAttribute('aria-live','polite');group.append(note);
 menu.panel.append(group);menu.panel.parentElement?.setAttribute('data-ba-background-menu','true');
 const win=doc.defaultView;
 let current='default',target=null,style=null,disposed=false,painted=null,raf=0;
 try{const saved=win.localStorage.getItem(key);if(options.has(saved))current=saved;}catch{}
 function visibleVariant(node){
  const rect=node.getBoundingClientRect();
  const vw=win.innerWidth||doc.documentElement.clientWidth,vh=win.innerHeight||doc.documentElement.clientHeight;
  return backgroundVariant(Math.min(rect.width||vw,vw),Math.min(rect.height||vh,vh));
 }
 const schedule=()=>{if(!disposed&&!raf)raf=win.requestAnimationFrame(()=>{raf=0;apply();});};
 const resize=typeof win.ResizeObserver==='function'?new win.ResizeObserver(schedule):null;
 resize?.observe(host);
 win.addEventListener('resize',schedule);win.visualViewport?.addEventListener('resize',schedule);
 const orientation=win.screen?.orientation;orientation?.addEventListener?.('change',schedule);
 function clear(){if(target){if(target!==host)resize?.unobserve(target);target.removeAttribute('data-ba-live-bg');target.style.removeProperty('--ba-live-background-image');target=null;}style?.remove();style=null;painted=null;}
 function apply(){
  if(disposed)return;
  const next=surface(host,entry.id),opt=options.get(current);
  if(current==='default'||!opt){clear();if(note.textContent!=='게임 원래 배경')note.textContent='게임 원래 배경';return;}
  const variant=opt.variants?visibleVariant(next):null,url=variant?opt.variants[variant]:opt.url;
  if(!url){clear();note.textContent='등록된 배경 없음 · 기본 유지';return;}
  if(target!==next){clear();target=next;style=doc.createElement('style');style.textContent=OVERRIDE;const scope=target.getRootNode();(scope.nodeType===11?scope:doc.head).append(style);if(target!==host)resize?.observe(target);}
  // CSS override leaves the native inline background intact, including later mode changes.
  if(painted!==url){target.style.setProperty('--ba-live-background-image',imageCss(url));target.setAttribute('data-ba-live-bg','true');painted=url;}
  const variantLabel=variant?({'phone':'폰 세로','tablet-portrait':'탭 세로','tablet-landscape':'탭 가로'}[variant]+' · 자동'):'(구) 배경';
  const message=variantLabel+(target===host?' · 외곽 배경':'');if(note.textContent!==message)note.textContent=message;
 }
 select.value=current;select.addEventListener('change',()=>{current=options.has(select.value)?select.value:'default';try{doc.defaultView.localStorage.setItem(key,current);}catch{}apply();});
 // A game may replace its outer surface. Do not observe animated cards or subtrees.
 const observer=new MutationObserver(()=>{if(!disposed&&current!=='default'&&surface(host,entry.id)!==target)apply();});observer.observe(host,{childList:true});
 apply();
 return {dispose(){if(disposed)return;disposed=true;observer.disconnect();resize?.disconnect();win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);orientation?.removeEventListener?.('change',schedule);if(raf)win.cancelAnimationFrame(raf);clear();group.remove();menu.panel.parentElement?.removeAttribute('data-ba-background-menu');}};
}
