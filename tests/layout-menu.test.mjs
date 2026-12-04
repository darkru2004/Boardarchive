import {sanitizeLayoutPreferences,mergeLayoutPreferences,createLayoutPreferences,createFullscreenController,createLayoutMenu} from '../src/layout-panels.js';
async function verifyPanels({sanitizeLayoutPreferences,mergeLayoutPreferences,createLayoutPreferences,createFullscreenController,createLayoutMenu}){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const rec={density:"comfortable",preferredOrientation:"landscape",panels:{log:"collapsed"}};
 const a=createLayoutPreferences({storage,gameId:"uno",scope:"user1",recommendation:rec});
 ok(a.get().density==="comfortable","recommendation");ok(a.setGlobal({density:"compact",panels:{log:"expanded"}}),"global save");
 ok(a.setGame({preferredOrientation:"portrait",panels:{log:"auto"}}),"game save");
 ok(a.get().density==="compact"&&a.get().preferredOrientation==="portrait"&&a.get().panels.log==="auto","priority");
 const reload=createLayoutPreferences({storage,gameId:"uno",scope:"user1",recommendation:rec});ok(JSON.stringify(a.get())===JSON.stringify(reload.get()),"reload");
 const other=createLayoutPreferences({storage,gameId:"azul",scope:"user1",recommendation:rec});ok(other.get().preferredOrientation==="landscape"&&other.get().density==="compact","game separation");
 const user2=createLayoutPreferences({storage,gameId:"uno",scope:"user2",recommendation:rec});ok(user2.get().density==="comfortable","user separation");
 ok(a.resetGame(),"reset");ok(a.get().panels.log==="expanded"&&a.get().preferredOrientation==="landscape","reset fallback");
 ok(!createLayoutPreferences({gameId:"solo"}).setGame({density:"compact"}),"missing storage");
 let errors=[];const bad=createLayoutPreferences({storage:{getItem(){return "{bad"},setItem(){throw Error("quota")},removeItem(){throw Error("denied")}},gameId:"a",onError:e=>errors.push(e)});
 ok(bad.get().density==="auto","corrupt fallback");ok(!bad.setGame({density:"compact"})&&bad.get().density==="compact","memory fallback");ok(!bad.resetGame(),"reset error");ok(errors.length===4,"errors reported");
 const sanitized=sanitizeLayoutPreferences(JSON.parse('{"density":"invalid","preferredOrientation":"portrait","panels":{"log":"auto","__proto__":"expanded","x-test-z":"collapsed","board":"wrong"},"state":{"secret":2}}'));
 ok(!("density" in sanitized)&&sanitized.preferredOrientation==="portrait","valid keys");ok(Object.keys(sanitized.panels).length===2&&!Object.hasOwn(sanitized.panels,"__proto__"),"panel validation");ok(!Object.hasOwn(sanitized,"state"),"no gameplay persisted");
 class Target{
  constructor(){this.listeners=new Map()}addEventListener(k,f){if(!this.listeners.has(k))this.listeners.set(k,new Set());this.listeners.get(k).add(f)}removeEventListener(k,f){this.listeners.get(k)?.delete(f)}async fire(k,e={}){for(const f of this.listeners.get(k)??[])await f(e)}
 }
 const doc=new Target();doc.fullscreenEnabled=true;doc.fullscreenElement=null;
 let req=0,exit=0,notices=[],fail=false,confirm=true;
 const target={async requestFullscreen(){req++;if(fail)throw Error("denied");if(confirm){doc.fullscreenElement=target;await doc.fire("fullscreenchange");}}};
 doc.exitFullscreen=async()=>{exit++;doc.fullscreenElement=null;await doc.fire("fullscreenchange")};
 const fs=createFullscreenController({doc,target,onChange:s=>notices.push(s),onError:e=>errors.push(e)});
 ok(fs.getState().supported&&!fs.getState().active,"supported");ok((await fs.toggle()).ok&&fs.getState().active&&req===1,"enter");
 ok((await fs.toggle()).ok&&!fs.getState().active&&exit===1,"exit");
 doc.fullscreenElement={};ok((await fs.toggle()).reason==="other-owner"&&exit===1,"foreign owner");doc.fullscreenElement=null;
 fail=true;ok((await fs.toggle()).reason==="rejected","rejected");fail=false;confirm=false;
 ok((await fs.toggle()).reason==="not-confirmed","no false success");confirm=true;
 doc.fullscreenEnabled=false;ok((await fs.toggle()).reason==="unsupported","unsupported");doc.fullscreenEnabled=true;
 let resolve;target.requestFullscreen=()=>new Promise(r=>{resolve=()=>{doc.fullscreenElement=target;r()}});
 const pending=fs.toggle();ok(fs.getState().pending,"pending");ok((await fs.toggle()).reason==="pending","double request");resolve();ok((await pending).ok,"settle");
 fs.dispose();fs.dispose();ok((await fs.toggle()).reason==="disposed"&&doc.listeners.get("fullscreenchange").size===0,"dispose");
 // Minimal DOM fixture: test public menu wiring, node identity, keyboard and cleanup.
 class El extends Target{
  constructor(tag){super();this.tagName=tag;this.children=[];this.attrs=new Map();this.ownerDocument=doc;this.parent=null;this.hidden=false;this.value="";this.textContent="";}
  appendChild(e){e.parent=this;this.children.push(e);return e}setAttribute(k,v){this.attrs.set(k,String(v))}getAttribute(k){return this.attrs.get(k)??null}
  contains(e){return this===e||this.children.some(c=>c.contains(e))}remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}focus(){doc.activeElement=this}
 }
 const mount=new El("main");doc.createElement=t=>new El(t);doc.getElementById=()=>null;
 let prefs=mergeLayoutPreferences(),sub=new Set(),calls=[];
 let boxes=[{id:"board",canCollapse:false,label:"Board",collapsed:false},{id:"log",canCollapse:true,label:"Log",collapsed:false},{id:"opponents",canCollapse:true,label:"Opponents",collapsed:true}];
 const layout={getPreferences:()=>prefs,getSnapshot:()=>({plan:{boxes}}),subscribe(fn){sub.add(fn);return()=>sub.delete(fn)},setPreferences(p){prefs=mergeLayoutPreferences(prefs,p);calls.push(p)},setPanelState(id,state){this.setPreferences({panels:{[id]:state}});return true}};
 const menu=createLayoutMenu({layout,mount,onError:e=>errors.push(e)});
 const root=mount.children[0],toggle=root.children[0],panel=root.children[1],rows=panel.children[2];
 ok(panel.hidden&&toggle.getAttribute("aria-expanded")==="false","initial closed");await toggle.fire("click");ok(!panel.hidden&&toggle.getAttribute("aria-expanded")==="true","open");
 ok(rows.children.length===2,"only collapsible");
 const row=rows.children[0],sel=row.children[1];sel.value="collapsed";await sel.fire("change");ok(prefs.panels.log==="collapsed","panel changes");
 const density=panel.children[0].children[0];density.value="compact";await density.fire("change");ok(prefs.density==="compact","density changes");
 boxes=boxes.map(b=>b.id==="log"?{...b,collapsed:true}:b);for(const f of sub)f({type:"after-layout"});
 ok(rows.children[0]===row&&row.children[2].textContent==="접힘","effective status no remount");
 await root.fire("keydown",{key:"Escape",preventDefault(){},stopPropagation(){}});ok(panel.hidden&&doc.activeElement===toggle,"escape and focus");
 menu.open();ok(!panel.hidden,"open API");menu.dispose();menu.dispose();ok(!mount.children.length&&!sub.size,"menu dispose");ok(calls.length===2,"no extra actions");
 return n;
}
console.log('LAYOUT MENU PASS',await verifyPanels({sanitizeLayoutPreferences,mergeLayoutPreferences,createLayoutPreferences,createFullscreenController,createLayoutMenu}),'assertions');
