// Stage 04: opt-in root lifecycle. Existing game/host untouched.
import {normalizeZone,planPanels} from '../core/layout-panel-plan.js';
import {createViewport} from './layout-viewport.js';
import {resolveLayoutPreset,applyPresetZones} from './layout-presets.js';
export function createLayout({root,gameId="",preset="board",preferredOrientation="auto",zones={},preferences={},onPreferenceChange=()=>{},onError=()=>{},profile={},viewport,viewportRoot=root,viewportOptions={}}={}){
 if(!root?.style||!root.ownerDocument)throw new TypeError("layout root required");
 const doc=root.ownerDocument,win=doc.defaultView,report=e=>{try{onError(e)}catch{}};
 resolveLayoutPreset(preset,"portrait",profile);
 const declared=(id,s)=>{normalizeZone(id,s);return Object.freeze({...s});};
 const specs=new Map(Object.entries(zones).map(([id,s])=>[id,declared(id,s)])),nodes=new Map(),listeners=new Set(),rootUndo=new Map();
 let dead=false,pending=null,snapshot=null,reason="mount",serial=0,generation=0,applied=-1,revision=0;
 const validPrefs=p=>{
  const density=p.density??"auto",orientation=p.preferredOrientation??preferredOrientation,panels=Object.create(null);
  if(!["auto","compact","comfortable"].includes(density)||!["auto","portrait","landscape"].includes(orientation))throw new TypeError("invalid layout preference");
  for(const [id,s] of Object.entries(p.panels??{})){normalizeZone(id);if(!["auto","collapsed","expanded"].includes(s))throw new TypeError("invalid panel state");panels[id]=s;}
  return {density,preferredOrientation:orientation,panels};
 };
 let prefs=validPrefs(preferences);
 const vp=viewport??createViewport({...viewportOptions,root:viewportRoot,onError:report});
 const style=(el,k,v,undo)=>{if(!undo.has("s:"+k))undo.set("s:"+k,[el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);el.style.setProperty(k,v)};
 const attr=(el,k,v,undo)=>{if(!undo.has("a:"+k))undo.set("a:"+k,el.getAttribute(k));if(v===null)el.removeAttribute(k);else el.setAttribute(k,v)};
 function restoreOne(el,undo,key){
  if(!undo.has(key))return;const v=undo.get(key),k=key.slice(2);
  if(key.startsWith("s:")){if(v[0])el.style.setProperty(k,v[0],v[1]);else el.style.removeProperty(k);}
  else if(v===null)el.removeAttribute(k);else el.setAttribute(k,v);
  undo.delete(key);
 }
 function restore(el,undo){for(const k of [...undo.keys()])restoreOne(el,undo,k)}
 function emit(e){for(const fn of [...listeners]){if(dead)break;try{fn(e)}catch(err){report(err)}}}
 function schedule(why="refresh"){if(dead)return;reason=why;if(pending!==null)return;pending=win.requestAnimationFrame(()=>{pending=null;try{commit()}catch(e){report(e)}});}
 function grid(el,b,undo){
  for(const [k,v] of Object.entries({"grid-column":b.column.join(" / "),"grid-row":b.row.join(" / "),"min-width":"0","min-height":"0","max-width":"100%","box-sizing":"border-box","align-self":"stretch","justify-self":"stretch"}))style(el,k,v,undo);
 }
 function focus(el){try{el?.focus?.({preventScroll:true})}catch{}}
 function control(id,n,b){
  if(!n.button){
   const btn=doc.createElement("button");btn.type="button";btn.setAttribute("data-ba-layout-reopen",id);
   if(!n.el.id){let id;do{id="ba-layout-"+gameId.replace(/[^a-z0-9-]/gi,"")+"-"+(++serial)}while(doc.getElementById(id));attr(n.el,"id",id,n.undo)}
   btn.setAttribute("aria-controls",n.el.id);btn.addEventListener("click",()=>setPanelState(id,"expanded"));root.appendChild(btn);n.button=btn;n.buttonUndo=new Map();
  }
  const btn=n.button;btn.textContent=b.label+" 열기";btn.setAttribute("aria-expanded","false");grid(btn,b,n.buttonUndo);
  btn.style.setProperty("min-height","44px");btn.style.setProperty("overflow-wrap","anywhere");
  return btn;
 }
 function uncollapse(n){
  restoreOne(n.el,n.undo,"a:hidden");restoreOne(n.el,n.undo,"s:display");
  if(n.button){
   const wasFocused=doc.activeElement===n.button;n.button.setAttribute("aria-expanded","true");
   if(wasFocused){let target=n.focus&&n.el.contains(n.focus)?n.focus:n.el.querySelector?.("button:not([disabled]),a[href],input:not([disabled]),[tabindex='0']");if(!target){attr(n.el,"tabindex","-1",n.undo);target=n.el;}focus(target);}
   n.button.remove();n.button=null;n.focus=null;n.buttonUndo=null;
  }
 }
 function commit(){
  if(dead)return;const v=vp.getSnapshot();if(!v)return;
  const active=Object.fromEntries([...nodes].filter(([,n])=>n.el.parentElement===root).map(([id])=>[id,specs.get(id)]));
  const effectiveProfile=resolveLayoutPreset(preset,v.mode,profile);
  const effectiveZones=applyPresetZones(preset,v.mode,active);
  const plan=planPanels({...v,zones:effectiveZones,panels:prefs.panels,density:prefs.density,profile:effectiveProfile});if(!plan)return;
  if(snapshot&&applied===generation&&snapshot.viewport===v&&JSON.stringify(snapshot.plan)===JSON.stringify(plan)&&snapshot.preferredOrientation===prefs.preferredOrientation)return;
  const epoch=generation,previous=snapshot,next=Object.freeze({viewport:v,plan,revision:revision+1,preset,gameId,preferredOrientation:prefs.preferredOrientation}),why=reason;
  emit({type:"before-layout",previous,current:next,reason:why});
  if(dead)return;if(epoch!==generation){schedule("changed-during-layout");return;}
  if(!plan.boxes.length){restore(root,rootUndo);}
  else{
   for(const [k,val] of Object.entries({"display":"grid","grid-template-columns":plan.columns.map(x=>x+"px").join(" "),"grid-template-rows":plan.rows.map(x=>x+"px").join(" "),"gap":"0","align-content":"start","justify-content":"start","min-width":"0","max-width":"100%","box-sizing":"border-box"}))style(root,k,val,rootUndo);
   attr(root,"data-ba-layout",preset,rootUndo);attr(root,"data-ba-layout-mode",v.mode,rootUndo);attr(root,"data-ba-layout-kind",plan.kind,rootUndo);
   const byId=new Map(plan.boxes.map(b=>[b.id,b]));
   for(const [id,n] of nodes){
    const b=byId.get(id);if(!b)continue;const el=n.el;
    attr(el,"data-ba-zone",id,n.undo);grid(el,b,n.undo);
    style(el,"overflow",b.scroll==="none"?"visible":b.scroll==="x"?"auto hidden":b.scroll==="y"?"hidden auto":"auto",n.undo);
    if(b.collapsed){
     const btn=control(id,n,b);if(el.contains(doc.activeElement)){n.focus=doc.activeElement;focus(btn);}
     attr(el,"hidden","",n.undo);style(el,"display","none",n.undo);
    }else uncollapse(n);
   }
  }
  snapshot=next;revision++;applied=epoch;emit({type:"after-layout",previous,current:next,reason:why});
 }
 const off=vp.subscribe(()=>schedule("viewport"));
 function setPreferences(partial={}){
  if(dead)return;const next=validPrefs({...prefs,...partial,panels:{...prefs.panels,...partial.panels}});
  if(JSON.stringify(next)===JSON.stringify(prefs))return;prefs=next;generation++;
  try{onPreferenceChange({...prefs,panels:{...prefs.panels}}, {...partial,...(partial.panels?{panels:{...partial.panels}}:{})})}catch(e){report(e)}schedule("preferences");
 }
 function setPanelState(id,state){if(dead)return false;if(!specs.has(id))throw new TypeError("unknown panel: "+id);if(!["auto","expanded","collapsed"].includes(state))throw new TypeError("invalid panel state");if(state==="collapsed"&&!specs.get(id).collapsible)return false;setPreferences({panels:{[id]:state}});return true;}
 function unregister(id,n){
  if(nodes.get(id)!==n)return;nodes.delete(id);uncollapse(n);restore(n.el,n.undo);generation++;schedule("unregister");
 }
 schedule("mount");
 return Object.freeze({
  registerZone(id,el){
   if(dead)throw new Error("layout disposed");if(!el||el.parentElement!==root||!el.style)throw new TypeError("zone must be a direct child of layout root");
   const prior=nodes.get(id);if(prior){if(prior.el!==el)throw new Error("duplicate zone "+id);return prior.unregister;}
   if([...nodes.values()].some(n=>n.el===el))throw new Error("element already registered");
   if(!specs.has(id))specs.set(id,declared(id,{}));const n={el,undo:new Map(),button:null,focus:null};n.unregister=()=>unregister(id,n);nodes.set(id,n);generation++;schedule("register");return n.unregister;
  },
  updateZone(id,partial){if(dead)return;if(!specs.has(id))throw new TypeError("unknown zone");specs.set(id,declared(id,{...specs.get(id),...partial}));generation++;schedule("zone");},
  getZoneRect(id){
   if(dead||!snapshot)return null;
   const n=nodes.get(id),b=snapshot.plan.boxes.find(b=>b.id===id);
   if(!n||!b||b.collapsed||n.el.parentElement!==root||n.el.hidden||n.el.isConnected===false)return null;
   const el=n.el,r=el.getBoundingClientRect(),s=win.getComputedStyle(el),px=v=>Math.max(0,parseFloat(v)||0);
   if(s.display==="none"||s.visibility==="hidden"||s.visibility==="collapse")return null;
   const left=px(s.paddingLeft),right=px(s.paddingRight),top=px(s.paddingTop),bottom=px(s.paddingBottom);
   const width=Math.max(0,el.clientWidth-left-right),height=Math.max(0,el.clientHeight-top-bottom);
   if(!width||!height)return null;
   return Object.freeze({x:r.left+el.clientLeft+left,y:r.top+el.clientTop+top,width,height});
  },
  getPreferences:()=>Object.freeze({...prefs,panels:Object.freeze({...prefs.panels})}),
  getSnapshot:()=>snapshot,
  subscribe(fn){if(typeof fn!=="function")throw new TypeError("subscriber required");if(dead)return ()=>{};listeners.add(fn);return ()=>listeners.delete(fn);},
  setPreferences,setPanelState,refresh(){if(dead)return;vp.refresh();schedule("refresh");},
  dispose(){if(dead)return;dead=true;if(pending!==null)win.cancelAnimationFrame(pending);pending=null;off();if(!viewport)vp.dispose();for(const n of nodes.values()){uncollapse(n);restore(n.el,n.undo);}nodes.clear();restore(root,rootUndo);listeners.clear();}
 });
}
