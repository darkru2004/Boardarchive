import {createLayout} from '../src/layout-engine.js';
import {createZoneLayouts} from '../src/layout-zones.js';
function verifyZoneIntegration({createLayout,createZoneLayouts}){
 let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 const frames=new Map();let serial=0;
 const win={requestAnimationFrame(f){frames.set(++serial,f);return serial},cancelAnimationFrame(i){frames.delete(i)},getComputedStyle(){return {display:"block",visibility:"visible",paddingLeft:"5px",paddingRight:"5px",paddingTop:"4px",paddingBottom:"4px"}}};
 const doc={defaultView:win};
 class El{
  constructor(){this.parentElement=null;this.ownerDocument=doc;this.attrs=new Map();this.clientWidth=310;this.clientHeight=120;this.clientLeft=2;this.clientTop=3;const p=new Map();this.style={setProperty:(k,v,pr="")=>p.set(k,[v,pr]),getPropertyValue:k=>p.get(k)?.[0]??"",getPropertyPriority:k=>p.get(k)?.[1]??"",removeProperty:k=>p.delete(k)}}
  getAttribute(k){return this.attrs.get(k)??null}setAttribute(k,v){this.attrs.set(k,v)}removeAttribute(k){this.attrs.delete(k)}
  getBoundingClientRect(){return {left:20,top:30,width:314,height:126}}
 }
 const root=new El(),hand=new El(),opponents=new El();hand.parentElement=opponents.parentElement=root;
 let view={width:844,height:390,orientation:"landscape",mode:"compact-landscape"},subs=new Set(),errors=[];
 const vp={getSnapshot:()=>view,subscribe(f){subs.add(f);return()=>subs.delete(f)},refresh(){}};
 const layout=createLayout({root,viewport:vp,preset:"hand",zones:{hand:{required:true},opponents:{required:true}},onError:e=>errors.push(e)});
 const flush=()=>{for(let i=0;frames.size&&i<10;i++){const f=[...frames.values()];frames.clear();for(const a of f)a()}};
 ok(layout.getZoneRect("hand")===null,"before commit");
 const unregister=layout.registerZone("hand",hand);layout.registerZone("opponents",opponents);flush();
 const rect=layout.getZoneRect("hand");ok(rect.x===27&&rect.y===37&&rect.width===300&&rect.height===112,"content rect");
 const a=createZoneLayouts({layout});ok(a.hand({count:10}).width===300,"hand integration");ok(a.opponents({seats:[0,1,2,3],localSeat:0}).seats.length===3,"seat integration");
 hand.hidden=true;ok(a.hand({count:2})===null,"hidden");hand.hidden=false;
 unregister();flush();ok(layout.getZoneRect("hand")===null,"unregister");layout.dispose();ok(layout.getZoneRect("opponents")===null,"dispose");ok(errors.length===0,"no errors");return n;
}
console.log('LAYOUT ZONE INTEGRATION PASS',verifyZoneIntegration({createLayout,createZoneLayouts}),'assertions');
