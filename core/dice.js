// Boardarchive dice presentation physics v0.1. No game RNG calls.
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const qm=(a,b)=>[a[0]*b[0]-dot(a.slice(1),b.slice(1)),...add(add(mul(b.slice(1),a[0]),mul(a.slice(1),b[0])),cross(a.slice(1),b.slice(1)))];
const axis=(a,t)=>[Math.cos(t/2),...mul(unit(a),Math.sin(t/2))];
export const rotate=(q,v)=>{const a=q.slice(1),t=mul(cross(a,v),2);return add(v,add(mul(t,q[0]),cross(a,t)))};
function align(a,b){const d=dot(a,b);if(d<-.999999)return axis(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),Math.PI);return unit([1+d,...cross(a,b)])}
function slerp(a,b,t){let d=dot(a,b);if(d<0){b=mul(b,-1);d=-d}if(d>.9995)return unit(add(mul(a,1-t),mul(b,t)));const x=Math.acos(clamp(d,-1,1));return add(mul(a,Math.sin((1-t)*x)/Math.sin(x)),mul(b,Math.sin(t*x)/Math.sin(x)))}
function shape(vertices,faces){return {vertices,faces:faces.map(ids=>{let v=ids.map(i=>vertices[i]),n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));if(dot(n,v[0])<0){ids=[...ids].reverse();n=mul(n,-1)}return {ids,n}})}}
const cube=shape([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[4,5,6,7],[1,2,6,5],[2,3,7,6],[0,1,5,4],[0,3,7,4],[0,1,2,3]]);
const oct=shape([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],[[0,2,4],[1,2,4],[0,3,4],[1,3,4],[0,2,5],[1,2,5],[0,3,5],[1,3,5]]);
export const shapes={d6:cube,d8:oct};
function prng(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
export function topFace(d){let best=0,z=-Infinity;d.shape.faces.forEach((f,i)=>{let a=rotate(d.q,f.n)[2];if(a>z){best=i;z=a}});return best}
export function facePose(d,index,yaw=0){return unit(qm(axis([0,0,1],yaw),align(d.shape.faces[index].n,[0,0,1])))}
function support(d){return Math.max(...d.shape.vertices.map(v=>-rotate(d.q,mul(v,d.size))[2]))}
export function makeDie(spec){const type=spec.type??'d6',shape=shapes[type];if(!shape)throw Error('Unsupported die type');const labels=spec.labels??Array.from({length:shape.faces.length},(_,i)=>i+1);if(!Array.isArray(labels)||labels.length!==shape.faces.length)throw Error('Invalid labels');const target=spec.faceIndex??labels.indexOf(spec.result);if(!Number.isInteger(target)||target<0||target>=labels.length)throw Error('Invalid authoritative face');const size=spec.size??(type==='d8'?.66:.40);if(!Number.isFinite(size)||size<.15||size>(type==='d8'?.70:.43))throw Error('Invalid size');return {id:spec.id,type,shape,labels:[...labels],target,size,radius:size*(type==='d6'?Math.sqrt(3):1),color:spec.color??'#f4eee0',ink:spec.ink??'#242424',style:spec.style??'number',p:[0,0,0],v:[0,0,0],w:[0,0,0],q:[1,0,0,0]}}
export function makeStatic(spec,yaw=0){const d=makeDie(spec);d.q=facePose(d,d.target,yaw);d.p[2]=support(d);return d}
const DT=1/120, GRAV=13;
export class DiceWorld{
 constructor(specs,{seed=1,width=10.8,height=5.8,duration=2.1,onImpact=()=>{}}={}){
  if(!Array.isArray(specs)||!specs.length||specs.length>16)throw Error('1–16 dice required');if(!Number.isFinite(width)||!Number.isFinite(height)||width<10.8||height<5.8||!Number.isFinite(duration)||duration<1||duration>5)throw Error('Invalid world dimensions/duration');
  this.width=width;this.height=height;this.duration=duration;this.time=0;this.acc=0;this.done=false;this.onImpact=onImpact;this.dice=specs.map(makeDie);this.rng=prng(seed);const r=this.rng,cols=Math.ceil(Math.sqrt(specs.length*width/height)),rows=Math.ceil(specs.length/cols);
  this.dice.forEach((d,i)=>{let x=i%cols,y=Math.floor(i/cols);d.p=[(x-(cols-1)/2)*1.53+(r()-.5)*.1,(y-(rows-1)/2)*1.53+(r()-.5)*.1,1.1+r()*.65];d.v=[(r()-.5)*5,(r()-.5)*3,1+r()*2.2];d.w=[(r()-.5)*15,(r()-.5)*15,(r()-.5)*15];d.q=axis([r()-.5,r()-.5,r()-.5],r()*Math.PI*2);d.yaw=r()*Math.PI*2});
 }
 impact(kind,d,strength){if(strength>.45)try{this.onImpact({kind,id:d.id,strength})}catch{}}
 advance(seconds){if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid time');this.acc+=Math.min(seconds,.25);while(this.acc+1e-10>=DT&&!this.done){this.step();this.acc-=DT}return this.done}
 step(){if(this.done)return;this.time+=DT;const settle=this.duration-.40;
  if(this.time>=settle){const t=clamp((this.time-settle)/.40,0,1),u=t*t*(3-2*t);for(const d of this.dice){if(!d.final){d.initial=[...d.q];d.startZ=d.p[2];d.final=facePose(d,d.target,d.yaw)}d.q=slerp(d.initial,d.final,u);d.p[2]=Math.max(support(d),d.startZ*(1-u)+support(d)*u);d.v=[0,0,0];d.w=[0,0,0]}if(t>=1-1e-9){this.done=true;for(const d of this.dice){d.q=d.final;d.p[2]=support(d)}}return}
  for(const d of this.dice){
   d.v[2]-=GRAV*DT;d.p=add(d.p,mul(d.v,DT));let w=len(d.w);if(w>1e-8)d.q=unit(qm(axis(d.w,w*DT),d.q));
   let floor=support(d);if(d.p[2]<floor){d.p[2]=floor;if(d.v[2]<0){const speed=-d.v[2];d.v[2]=speed>.4?speed*.31:0;d.v[0]*=.88;d.v[1]*=.88;d.w=add(mul(d.w,.86),[-d.v[1]*.36,d.v[0]*.36,0]);this.impact('floor',d,speed)}}
   for(let k=0;k<2;k++){const lim=(k?this.height:this.width)/2-d.radius;if(Math.abs(d.p[k])>lim){let s=Math.sign(d.p[k]);d.p[k]=s*lim;if(d.v[k]*s>0){let speed=Math.abs(d.v[k]);d.v[k]*=-.53;d.w[(k+1)%2]+=s*speed*.8;this.impact('wall',d,speed)}}}d.v[0]*=.997;d.v[1]*=.997;d.w=mul(d.w,.996);
  }
  for(let pass=0;pass<4;pass++)for(let i=0;i<this.dice.length;i++)for(let j=i+1;j<this.dice.length;j++){const a=this.dice[i],b=this.dice[j],delta=sub(b.p,a.p);delta[2]=0;const dist=len(delta),gap=a.radius+b.radius;if(dist>=gap)continue;const n=dist>1e-8?mul(delta,1/dist):[1,0,0],push=mul(n,(gap-dist+.00001)/2);a.p=sub(a.p,push);b.p=add(b.p,push);let rel=dot(sub(b.v,a.v),n);if(rel<0){const impulse=mul(n,-rel*.72);a.v=sub(a.v,impulse);b.v=add(b.v,impulse);a.w[2]-=rel*.16;b.w[2]+=rel*.16;this.impact('die',a,-rel)}for(const d of [a,b]){d.p[0]=clamp(d.p[0],-this.width/2+d.radius,this.width/2-d.radius);d.p[1]=clamp(d.p[1],-this.height/2+d.radius,this.height/2-d.radius)}}
 }
 result(){return this.dice.map(d=>({id:d.id,faceIndex:d.target,value:d.labels[d.target]}))}
}
