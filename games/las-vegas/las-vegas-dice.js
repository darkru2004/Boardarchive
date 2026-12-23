// Local adapter: V4 visuals and audio. The gameplay RNG is never called here.
import {DiceCanvas} from '../../sdk/src/dice.js';
import {makeDiceImpactV4} from '../../sdk/src/dice-fx.js';
import {presentationSeed,resolveDiceFinish,applyDiceFinish} from '../../sdk/src/dice-presenter.js';
import {makeStatic,rotate} from '../../sdk/core/dice.js';
const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
const ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const shade=(c,f)=>'#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(c.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('');
const project=([x,y,z])=>[24+11*(x-y),26+5*(x+y)-15*z];
const sprites=new Map();
export function boardDie(face,color,big=false){
 face=Number.isInteger(face)&&face>=1&&face<=6?face:1;
 const key=face+':'+color;let base=sprites.get(key);
 if(!base){base=svg('svg',{viewBox:'0 0 48 48','aria-hidden':'true'});base.append(svg('ellipse',{cx:24,cy:39,rx:16,ry:5,fill:'#0005'}));
 const d=makeStatic({id:0,type:'d6',result:face,color,ink:'#fff',style:'pips'},.18);
 const vertices=d.shape.vertices.map(v=>rotate(d.q,v));
 const faces=d.shape.faces.map((f,i)=>({i,n:rotate(d.q,f.n),vs:f.ids.map(j=>vertices[j])})).filter(f=>f.n[0]+f.n[1]+f.n[2]*1.4>0.001).sort((a,b)=>a.n[2]-b.n[2]);
 for(const f of faces){const points=f.vs.map(project),top=f.n[2]>.9;const light=top?1.24:(f.n[0]>f.n[1]?.92:.72);
 const center=points.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);const inset=points.map(p=>p.map((v,i)=>center[i]+(v-center[i])*.94));
 base.append(svg('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:shade(color,light*.82),stroke:'#0006','stroke-width':.6,'stroke-linejoin':'round'}));
 base.append(svg('polygon',{points:inset.map(p=>p.join(',')).join(' '),fill:shade(color,light),stroke:top?'#ffffff65':'#ffffff20','stroke-width':.6,'stroke-linejoin':'round'}));
 const [a,b,c,e]=points;for(const [x,y] of P[d.labels[f.i]]||[]){const u=.5+x*.25,v=.5+y*.25,p=[0,1].map(k=>(1-u)*(1-v)*a[k]+u*(1-v)*b[k]+u*v*c[k]+(1-u)*v*e[k]);base.append(svg('ellipse',{cx:p[0],cy:p[1]+.45,rx:2.2,ry:top?1.25:1.75,fill:'#0005'}));base.append(svg('ellipse',{cx:p[0],cy:p[1],rx:1.9,ry:top?1.1:1.5,fill:'#fff5e8'}));}
 }
 sprites.set(key,base);}
 const node=document.createElement('span');node.className='lv-board-die'+(big?' lv-big':'');node.dataset.face=face;node.setAttribute('role','img');node.setAttribute('aria-label',(big?'대형 ':'')+'주사위 '+face);const graphic=base.cloneNode(true);graphic.style.cssText='display:block;width:100%;height:100%';node.append(graphic);return node;
}
export function createVegasDice({ctx,fx}){
 let renderer=null,canvas=null,wrap=null,key=null,gen=0,dead=false,failed=false,fallback=null;
 const finishStyle=resolveDiceFinish(ctx),impact=makeDiceImpactV4({fx,surface:()=>finishStyle.surface,material:()=>finishStyle.material??'resin'});
 function attach(next,specs,{key:nextKey,animate=false,label='',onSettled=()=>{}}={}){
  if(dead||failed||!next?.parentNode)return false;fallback=next;
  specs=applyDiceFinish(specs,finishStyle);
  if(!specs.length){gen++;renderer?.cancel();wrap?.remove();key=null;return false;}
  try{
   if(!renderer){wrap=document.createElement('div');wrap.className='ba-dice-presenter lv-dice-v4';canvas=document.createElement('canvas');canvas.className='lv-dice-canvas';canvas.setAttribute('aria-hidden','true');wrap.append(canvas);renderer=new DiceCanvas(canvas,{surface:finishStyle.surface,visualProfile:'v4',fps:60,maxDpr:1.25,diceSpeed:ctx.diceSpeed});}
   if(wrap.parentNode!==next.parentNode)next.parentNode.insertBefore(wrap,next);wrap.setAttribute('aria-label',label);wrap.setAttribute('role','img');
   if(nextKey!==key){key=nextKey;const id=++gen;renderer.cancel();
    // Explicit opt-in to the shared V4 large-batch planner (all Vegas rolls, up to 12 D6).
    const engine='v4';canvas.dataset.lvPhysics=engine;delete canvas.dataset.dicePlanner;
    if(animate&&!ctx.fast&&fx?.on!==false){renderer.roll(specs,{engine,largeBatch:true,seed:presentationSeed(nextKey),duration:1.55,onImpact:impact}).then(out=>{if(out.status!=='settled'&&!dead&&id===gen){canvas.dataset.lvPhysics='static-fallback';renderer.show(specs);}}).catch(()=>{if(!dead&&id===gen){try{canvas.dataset.lvPhysics='static-fallback';renderer.show(specs)}catch{failed=true;wrap.remove();next.style.display='';}}}).finally(()=>{if(!dead&&id===gen)onSettled();});}
    else renderer.show(specs);
   }else if(!renderer.active)renderer.draw();
   next.style.display='none';return true;
  }catch{failed=true;renderer?.dispose();wrap?.remove();next.style.display='';return false;}
 }
 return {attach,get active(){return !!renderer?.active},destroy(){dead=true;gen++;renderer?.dispose();wrap?.remove();if(fallback)fallback.style.display='';}};
}
