// Stage 07: opt-in settings, accessible menu and fullscreen adapter.
export function sanitizeLayoutPreferences(value={}){
 const source=value&&typeof value==="object"&&!Array.isArray(value)?value:{};
 const out={};
 if(["auto","compact","comfortable"].includes(source.density))out.density=source.density;
 if(["auto","portrait","landscape"].includes(source.preferredOrientation))out.preferredOrientation=source.preferredOrientation;
 const panels=Object.create(null);
 if(source.panels&&typeof source.panels==="object"&&!Array.isArray(source.panels))for(const [id,v] of Object.entries(source.panels)){
  if(/^(status|board|market|hand|opponents|inventory|actions|deck|objectives|log|dialogue|overlay|x-[a-z0-9-]+)$/.test(id)&&["auto","expanded","collapsed"].includes(v))panels[id]=v;
 }
 if(Object.keys(panels).length)out.panels=panels;
 return out;
}

export function mergeLayoutPreferences(...sources){
 const result={density:"auto",preferredOrientation:"auto",panels:Object.create(null)};
 for(const source of sources){const p=sanitizeLayoutPreferences(source);if(p.density)result.density=p.density;if(p.preferredOrientation)result.preferredOrientation=p.preferredOrientation;Object.assign(result.panels,p.panels??{});}
 return result;
}

export function createLayoutPreferences({storage,gameId,scope="default",recommendation={},onError=()=>{}}={}){
 if(typeof gameId!=="string"||!gameId||typeof scope!=="string"||!scope)throw new TypeError("gameId/scope required");
 const prefix="layout:v1:"+encodeURIComponent(scope)+":",globalKey=prefix+"global",gameKey=prefix+"game:"+encodeURIComponent(gameId);
 const report=e=>{try{onError(e)}catch{}};
 const read=key=>{try{const raw=storage?.getItem(key);if(raw==null)return {};const parsed=JSON.parse(raw);return parsed?.version===1?sanitizeLayoutPreferences(parsed.preferences):{};}catch(e){report(e);return {};}};
 let global=read(globalKey),game=read(gameKey);
 const save=(key,p)=>{try{if(!storage)return false;storage.setItem(key,JSON.stringify({version:1,preferences:p}));return true;}catch(e){report(e);return false;}};
 return Object.freeze({
  get:()=>mergeLayoutPreferences(recommendation,global,game),
  getOverrides:()=>({global:sanitizeLayoutPreferences(global),game:sanitizeLayoutPreferences(game)}),
  setGame(partial){const p=sanitizeLayoutPreferences(partial);game={...game,...p,panels:{...game.panels,...p.panels}};return save(gameKey,game);},
  setGlobal(partial){const p=sanitizeLayoutPreferences(partial);global={...global,...p,panels:{...global.panels,...p.panels}};return save(globalKey,global);},
  resetGame(){game={};try{if(!storage)return false;storage.removeItem(gameKey);return true;}catch(e){report(e);return false;}}
 });
}

export function createFullscreenController({doc,target,onChange=()=>{},onError=()=>{}}={}){
 if(!doc||!target)throw new TypeError("fullscreen document and target required");
 let dead=false,pending=false;
 const report=e=>{try{onError(e)}catch{}};
 const getState=()=>Object.freeze({supported:doc.fullscreenEnabled!==false&&typeof target.requestFullscreen==="function"&&typeof doc.exitFullscreen==="function",active:doc.fullscreenElement===target,other:!!doc.fullscreenElement&&doc.fullscreenElement!==target,pending});
 const notify=()=>{if(!dead)try{onChange(getState())}catch(e){report(e)}};
 doc.addEventListener?.("fullscreenchange",notify);
 async function toggle(){
  if(dead)return {ok:false,reason:"disposed"};
  const state=getState();if(pending)return {ok:false,reason:"pending"};
  if(!state.supported)return {ok:false,reason:"unsupported"};
  if(state.other)return {ok:false,reason:"other-owner"};
  pending=true;notify();
  try{
   // Called directly from the click handler. No asynchronous preflight before browser request.
   if(state.active)await doc.exitFullscreen();else await target.requestFullscreen();
   if(dead)return {ok:false,reason:"disposed"};
   const now=getState();
   return now.active!==state.active?{ok:true,active:now.active}:{ok:false,reason:"not-confirmed"};
  }catch(e){report(e);return {ok:false,reason:"rejected"};}
  finally{pending=false;notify();}
 }
 return Object.freeze({getState,toggle,dispose(){if(dead)return;dead=true;doc.removeEventListener?.("fullscreenchange",notify);}});
}

export function createLayoutMenu({layout,mount,fullscreenTarget,onError=()=>{},onStatus=()=>{}}={}){
 if(!layout||typeof layout.getPreferences!=="function"||!mount?.ownerDocument)throw new TypeError("layout and independent menu mount required");
 const doc=mount.ownerDocument,report=e=>{try{onError(e)}catch{}};
 let dead=false,opened=false;
 const el=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const root=el("div");root.setAttribute("data-ba-layout-menu","");
 const toggle=el("button","화면 설정");toggle.type="button";toggle.setAttribute("aria-expanded","false");
 const panel=el("div");panel.hidden=true;panel.setAttribute("data-ba-layout-menu-content","");panel.setAttribute("role","group");panel.setAttribute("aria-label","화면 설정");
 let serial=0,id;do{id="ba-layout-menu-"+(++serial)}while(doc.getElementById(id));panel.id=id;toggle.setAttribute("aria-controls",id);
 const density=el("select"),orientation=el("select");
 function option(select,value,label){const o=el("option",label);o.value=value;select.appendChild(o);}
 for(const [v,t] of [["auto","자동"],["compact","촘촘하게"],["comfortable","넉넉하게"]])option(density,v,t);
 for(const [v,t] of [["auto","자동"],["portrait","세로 권장"],["landscape","가로 권장"]])option(orientation,v,t);
 function label(text,input){const l=el("label",text);l.appendChild(input);panel.appendChild(l);}
 label("배치 밀도",density);label("화면 방향 (권장)",orientation);
 const rows=el("div");rows.setAttribute("data-ba-layout-panel-controls","");panel.appendChild(rows);
 const fs=el("button","전체화면");fs.type="button";panel.appendChild(fs);
 const status=el("div");status.setAttribute("role","status");status.setAttribute("aria-live","polite");panel.appendChild(status);
 const close=el("button","닫기");close.type="button";panel.appendChild(close);
 root.appendChild(toggle);root.appendChild(panel);mount.appendChild(root);
 const controls=new Map();
 function announce(text){status.textContent=text;try{onStatus(text)}catch(e){report(e)}}
 function setOpen(next,restoreFocus=true){if(dead)return;opened=!!next;panel.hidden=!opened;toggle.setAttribute("aria-expanded",String(opened));if(opened)render();else if(restoreFocus)toggle.focus?.();}
 function renderFullscreen(s){fs.disabled=!s.supported||s.other||s.pending;fs.textContent=s.active?"전체화면 종료":"전체화면";fs.setAttribute("aria-pressed",String(s.active));}
 const full=fullscreenTarget?createFullscreenController({doc,target:fullscreenTarget,onChange:renderFullscreen,onError:report}):null;
 if(full)renderFullscreen(full.getState());else fs.hidden=true;
 function render(){
  if(dead)return;const p=layout.getPreferences();density.value=p.density;orientation.value=p.preferredOrientation;
  const boxes=layout.getSnapshot()?.plan?.boxes??[];
  const eligible=boxes.filter(b=>b.canCollapse),ids=new Set(eligible.map(b=>b.id));
  for(const [id,c] of controls)if(!ids.has(id)){if(c.row.contains(doc.activeElement))toggle.focus?.();c.row.remove();controls.delete(id);}
  for(const b of eligible){
   let c=controls.get(b.id);
   if(!c){
    const row=el("label"),name=el("span"),select=el("select"),effective=el("span");
    for(const [v,t] of [["auto","자동"],["expanded","펼치기"],["collapsed","접기"]])option(select,v,t);
    select.addEventListener("change",()=>{try{layout.setPanelState(b.id,select.value);render()}catch(e){report(e)}});
    row.appendChild(name);row.appendChild(select);row.appendChild(effective);rows.appendChild(row);c={row,name,select,effective};controls.set(b.id,c);
   }
   c.name.textContent=b.label;c.select.setAttribute("aria-label",b.label+" 패널 설정");c.select.value=p.panels[b.id]??"auto";c.effective.textContent=b.collapsed?"접힘":"펼쳐짐";
  }
 }
 toggle.addEventListener("click",()=>setOpen(!opened));
 close.addEventListener("click",()=>setOpen(false));
 root.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened){e.preventDefault();e.stopPropagation();setOpen(false);}});
 density.addEventListener("change",()=>{try{layout.setPreferences({density:density.value});render()}catch(e){report(e)}});
 orientation.addEventListener("change",()=>{try{layout.setPreferences({preferredOrientation:orientation.value});render()}catch(e){report(e)}});
 fs.addEventListener("click",async()=>{if(!full||dead)return;const r=await full.toggle();if(!dead&&!r.ok)announce("전체화면을 변경하지 못했어.");else if(!dead)announce(r.active?"전체화면 켜짐":"전체화면 종료");});
 const off=layout.subscribe(e=>{if(e.type==="after-layout")render();});render();
 return Object.freeze({open:()=>setOpen(true),close:()=>setOpen(false),refresh:render,dispose(){if(dead)return;setOpen(false,root.contains(doc.activeElement));dead=true;off();full?.dispose();root.remove();}});
}
