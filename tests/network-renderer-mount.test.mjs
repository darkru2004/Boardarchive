import assert from 'node:assert/strict';
import {mountNetworkRenderer} from '../sdk/src/network-renderer.js';
function runMountTests(mount,assert){
  let count=0;const t=(name,f)=>{try{f();count++}catch(e){throw Error(name+': '+e.message)}};
  function fake(){
    const ns='http://www.w3.org/2000/svg',doc={activeElement:null},listeners=new Map(),styles=new Map();let writes=0;
    const root={style:{setProperty:(k,v)=>styles.set(k,v)},setAttribute(){},addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k),contains:x=>x?.root===root,querySelectorAll:()=>[],remove(){this.removed=true},set innerHTML(v){writes++;this.markup=v},get innerHTML(){return this.markup}};
    doc.createElementNS=()=>root;const svg={namespaceURI:ns,ownerDocument:doc,appendChild(n){this.child=n}};
    return {svg,root,listeners,styles,writes:()=>writes};
  }
  const input={routes:[{id:'pipe',points:[[0,0],[40,0]],amount:3}]};
  t('FX preference and stable repaint',()=>{const d=fake(),prefs={motion:true,level:2,speed:1},m=mount(d.svg,{fx:()=>prefs});assert(m.render(input).animated===1);const w=d.writes();m.render(input);assert(d.writes()===w);prefs.motion=false;assert(m.render(input).animated===0);assert(d.writes()===w+1);prefs.speed=2;m.render(input);assert(d.styles.get('--ba-network-flow-duration')==='0.625s');m.destroy()});
  t('delegated click and keyboard',()=>{const d=fake(),selected=[],m=mount(d.svg,{onSelect:id=>selected.push(id)});m.render(input);const hit={root:d.root,getAttribute:()=> 'pipe'},target={closest:()=>hit};d.listeners.get('click')({type:'click',target});d.listeners.get('keydown')({type:'keydown',key:'Enter',target,preventDefault(){}});d.listeners.get('keydown')({type:'keydown',key:'x',target});assert(selected.join(',')==='pipe,pipe');m.destroy();assert(d.listeners.size===0&&d.root.removed)});
  t('clear and cleanup',()=>{const d=fake(),m=mount(d.svg);m.render(input);m.clear();assert(m.scene===null&&d.root.innerHTML==='');m.destroy();m.destroy();let threw=false;try{m.render(input)}catch{threw=true}assert(threw)});
  return count;
}
console.log('network-renderer mount: '+runMountTests(mountNetworkRenderer,assert)+' tests passed');
