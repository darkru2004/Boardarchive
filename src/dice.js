// Offline Canvas 3D projection. Art and materials are deliberately provisional.
import {DiceWorld,rotate,makeStatic} from '../core/dice.js';
const pips={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const camera=[0,-.6,.8], light=[-.35,-.45,.82];
function shade(hex,f){if(!/^#[0-9a-f]{6}$/i.test(hex))return hex;return '#'+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('')}
export class DiceCanvas{
 constructor(canvas,{reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false}={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas 2D unavailable');this.reducedMotion=reducedMotion;this.frame=0;this.active=null;this.world=null;this.disposed=false;
  this.resize=()=>this.draw();this.observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(this.resize):null;this.observer?.observe(canvas);
 }
 draw(){
  if(this.disposed)return;const c=this.canvas,g=this.ctx,rect=c.getBoundingClientRect(),dpr=Math.min(2,globalThis.devicePixelRatio||1),w=Math.max(1,rect.width),h=Math.max(1,rect.height);
  if(c.width!==Math.round(w*dpr))c.width=Math.round(w*dpr);if(c.height!==Math.round(h*dpr))c.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const ww=this.world?.width??10.8,hh=this.world?.height??5.8,s=Math.min((w-16)/ww,(h-16)/(hh*.8+3.2));if(s<=0)return;
  const project=p=>[w/2+p[0]*s,h*.61-(p[1]*.8+p[2]*.6)*s];
  const path=points=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()};
  const corners=[[-ww/2,-hh/2,0],[ww/2,-hh/2,0],[ww/2,hh/2,0],[-ww/2,hh/2,0]].map(project);path(corners);g.fillStyle='#163b36';g.fill();g.strokeStyle='#8e6643';g.lineWidth=5;g.lineJoin='round';g.stroke();
  const ds=this.world?.dice??[];
  for(const d of ds){let p=project([d.p[0],d.p[1],0]);g.beginPath();g.ellipse(p[0],p[1],d.radius*s*.85,d.radius*s*.48,0,0,Math.PI*2);g.fillStyle='rgba(0,0,0,'+Math.max(.07,.3-d.p[2]*.07)+')';g.fill()}
  const faces=[];
  for(const d of ds){let vs=d.shape.vertices.map(v=>add(d.p,rotate(d.q,mul(v,d.size))));for(let i=0;i<d.shape.faces.length;i++){let f=d.shape.faces[i],n=rotate(d.q,f.n);if(dot(n,camera)<=0)continue;let v=f.ids.map(j=>vs[j]),center=mul(v.reduce(add,[0,0,0]),1/v.length);faces.push({d,i,v,n,depth:dot(center,camera),center})}}
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {d,i,v,n,center} of faces){
   const pts=v.map(project);path(pts);g.fillStyle=shade(d.color,.60+.4*Math.max(0,dot(n,light)));g.fill();g.strokeStyle=shade(d.color,.52);g.lineWidth=.85;g.stroke();
   // Affine face-local artwork; clipping prevents glyphs spilling across an edge.
   g.save();path(pts);g.clip();let u=sub(v[1],v[0]),vv=v.length===4?sub(v[3],v[0]):sub(v[2],v[0]);let o=project(center),a=project(add(center,u)),b=project(add(center,vv));g.transform(a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],o[0],o[1]);g.fillStyle=d.ink;
   const label=d.labels[i];if(d.style==='pips'&&v.length===4&&pips[label]){for(const [x,y] of pips[label]){g.beginPath();g.arc(x*.255,y*.255,.067,0,Math.PI*2);g.fill()}}else{
    // Flip the local y axis when required to avoid mirrored text on outward faces.
    if((a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])<0)g.scale(1,-1);
    g.font='bold '+(v.length===3?.31:.53)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(label),0,0,v.length===3?.48:.78);
   }g.restore();
  }
 }
 show(specs){if(this.disposed)throw Error('Disposed');this.cancel();const w=new DiceWorld(specs);w.dice.forEach((d,i)=>{const a=makeStatic(specs[i]);a.p[0]=d.p[0];a.p[1]=d.p[1];w.dice[i]=a});w.done=true;this.world=w;this.draw();return w.result()}
 roll(specs,options={}){
  if(this.disposed)return Promise.reject(Error('Disposed'));if(this.active)return Promise.reject(Error('Roll already active'));
  let w;try{w=new DiceWorld(specs,options)}catch(e){return Promise.reject(e)}
  if(this.reducedMotion||options.instant){this.world=w;w.dice.forEach((d,i)=>{const a=makeStatic(specs[i],d.yaw);a.p[0]=d.p[0];a.p[1]=d.p[1];w.dice[i]=a});w.done=true;this.draw();return Promise.resolve({status:'settled',results:w.result()})}
  this.world=w;return new Promise(resolve=>{let prev=null;this.active=resolve;const tick=t=>{if(!this.active||this.disposed)return;if(prev!==null)w.advance((t-prev)/1000);prev=t;this.draw();if(w.done){this.frame=0;this.active=null;resolve({status:'settled',results:w.result()})}else this.frame=requestAnimationFrame(tick)};this.frame=requestAnimationFrame(tick)})
 }
 cancel(){if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;if(this.active){const resolve=this.active;this.active=null;resolve({status:'cancelled',results:[]})}}
 dispose(){this.cancel();this.disposed=true;this.observer?.disconnect()}
}
