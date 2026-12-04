import {createLayout} from '../src/layout-engine.js';
function integrationTest({createLayout}){
 let count=0;const assert=(x,msg)=>{if(!x)throw Error(msg);count++};
 const q=new Map();let id=0,rev=1,subs=new Set(),errors=[];
 const win={requestAnimationFrame(fn){q.set(++id,fn);return id},cancelAnimationFrame(i){q.delete(i)}};
 const doc={defaultView:win,getElementById(){return null},activeElement:null};
 class E{
  constructor(name){this.name=name;this.ownerDocument=doc;this.parentElement=null;this.children=[];this.attrs=new Map();const props=new Map();this.style={getPropertyValue:k=>props.get(k)?.[0]??"",getPropertyPriority:k=>props.get(k)?.[1]??"",setProperty:(k,v,p="")=>props.set(k,[v,p]),removeProperty:k=>props.delete(k)};}
  get id(){return this.getAttribute("id")??""}getAttribute(k){return this.attrs.get(k)??null}setAttribute(k,v){this.attrs.set(k,String(v))}removeAttribute(k){this.attrs.delete(k)}
  appendChild(e){e.parentElement=this;this.children.push(e);return e}contains(e){return this===e||this.children.includes(e)}addEventListener(){}focus(){doc.activeElement=this}remove(){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null}querySelector(){return this.children[0]??null}
 }
 doc.createElement=()=>new E("button");
 const root=new E("root");const board=root.appendChild(new E("board")),market=root.appendChild(new E("market")),actions=root.appendChild(new E("actions"));
 board.style.setProperty("overflow","visible");
 let v={width:1280,height:800,orientation:"landscape",mode:"tablet-landscape",revision:rev};
 const viewport={getSnapshot:()=>v,subscribe(fn){subs.add(fn);return()=>subs.delete(fn)},refresh(){}};
 const flush=()=>{for(let i=0;q.size&&i<10;i++){const c=[...q.values()];q.clear();for(const f of c)f()}assert(q.size===0,"frame bounded")};
 const layout=createLayout({root,viewport,preset:"workbench",zones:{board:{required:true,minHeight:180},market:{required:true},actions:{required:true}},onError:e=>errors.push(e)});
 const events=[];layout.subscribe(e=>events.push(e.type));layout.registerZone("board",board);layout.registerZone("market",market);layout.registerZone("actions",actions);flush();
 let p=layout.getSnapshot().plan;assert(p.kind==="split","split");assert(p.boxes.find(b=>b.id==="board").width<800,"workbench ratio");assert(p.boxes.find(b=>b.id==="market").height>=160,"preset default");
 assert(board===root.children[0],"node identity");
 v={width:390,height:844,orientation:"portrait",mode:"portrait",revision:++rev};for(const f of subs)f();flush();
 p=layout.getSnapshot().plan;assert(p.kind==="stack","rotation");assert(p.boxes.find(b=>b.id==="market").height>=104,"mode recomputed");
 layout.updateZone("market",{minHeight:170});flush();assert(layout.getSnapshot().plan.boxes.find(b=>b.id==="market").height>=170,"override");
 assert(events.every((x,i)=>x===(i%2?"after-layout":"before-layout")),"event pairing");
 layout.dispose();layout.dispose();assert(subs.size===0,"unsubscribe");assert(board.style.getPropertyValue("overflow")==="visible","style restore");assert(root.getAttribute("data-ba-layout")===null,"root restore");assert(errors.length===0,"no errors");return count;
}
console.log('LAYOUT PRESET INTEGRATION PASS',integrationTest({createLayout}),'assertions');
