import {makeDie} from './dice.js';
// Experimental D6 presentation trajectory. No gameplay RNG or runtime integration.
export function planDiceV4(specs, options={}) {
 const {seed=1,width=8.2,height=4.6,duration=1.55,held=[]}=options;
 if(!Array.isArray(specs)||specs.length<1||specs.length>6||!Number.isFinite(duration)||duration<1||duration>3||!Number.isFinite(width)||!Number.isFinite(height)||width<6||height<4)throw Error('V4 D6 lab: invalid configuration');
 const dt=1/120, frames=[], events=[], ids=new Set();
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mag=a=>Math.hypot(...a),unit=a=>mul(a,1/(mag(a)||1)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const qnorm=q=>{const n=Math.hypot(...q)||1;return q.map(x=>x/n)}, qm=([w,x,y,z],[a,b,c,d])=>[w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c-x*d+y*a+z*b,w*d+x*c-y*b+z*a],axis=(a,t)=>[Math.cos(t/2),...mul(unit(a),Math.sin(t/2))],rot=([w,x,y,z],a)=>{const v=[x,y,z],t=mul(cross(v,a),2);return add(a,add(mul(t,w),cross(v,t)))};
 const align=(a,b)=>{const d=dot(a,b);return d<-.999999?axis(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),Math.PI):qnorm([1+d,...cross(a,b)])};
 const normals=[[0,0,1],[1,0,0],[0,1,0],[0,-1,0],[-1,0,0],[0,0,-1]],verts=[];
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])verts.push([x,y,z]);
 const support=d=>{const q=d.q;return d.size*(Math.abs(2*(q[1]*q[3]-q[0]*q[2]))+Math.abs(2*(q[2]*q[3]+q[0]*q[1]))+Math.abs(1-2*(q[1]*q[1]+q[2]*q[2])))};
 const top=d=>{let best=0;for(let i=1;i<6;i++)if(rot(d.q,normals[i])[2]>rot(d.q,normals[best])[2])best=i;return best};
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const old=new Map(held.map(x=>[x.id,x])),cols=Math.min(specs.length,3),rows=Math.ceil(specs.length/cols);
 const ds=specs.map((s,i)=>{
   const labels=s.labels??[1,2,3,4,5,6],target=s.faceIndex??labels.indexOf(s.result),size=s.size??.40;
   if(ids.has(s.id)||(s.type??'d6')!=='d6'||!Array.isArray(labels)||labels.length!==6||!Number.isInteger(target)||target<0||target>5||!Number.isFinite(size)||size<.15||size>.43)throw Error('V4 invalid die');
   ids.add(s.id);const prev=old.get(s.id);if(prev&&(prev.target!==target||prev.size!==size||JSON.stringify(prev.labels)!==JSON.stringify(labels)))throw Error('V4 held die changed');
   const d={id:s.id,labels:[...labels],target,size,radius:size*Math.sqrt(3),held:!!prev,p:[(i%cols-(cols-1)/2)*1.54,(Math.floor(i/cols)-(rows-1)/2)*1.55,1.2+rand()*.30],q:axis([rand()-.5,rand()-.5,rand()-.5],rand()*Math.PI*2),v:[(rand()-.5)*5,(rand()-.5)*3.8,1.0+rand()*1.3],w:[(rand()-.5)*23,(rand()-.5)*23,(rand()-.5)*23],invI:1/(size*size*2/3)};
   if(prev){d.p=[...prev.p];d.q=[...prev.q];d.v=[0,0,0];d.w=[0,0,0]}return d;
 });
 const placed=ds.filter(d=>d.held);
 for(const d of ds){if(d.held)continue;const fits=(x,y)=>placed.every(o=>Math.hypot(x-o.p[0],y-o.p[1])>=d.radius+o.radius+.04);if(!fits(d.p[0],d.p[1])){let best=Infinity,pos=null;for(let y=-height/2+.8;y<=height/2-.8;y+=.35)for(let x=-width/2+.8;x<=width/2-.8;x+=.35){let cost=(x-d.p[0])**2+(y-d.p[1])**2;if(cost<best&&fits(x,y)){best=cost;pos=[x,y]}}if(!pos)throw Error('V4 insufficient launch space');d.p[0]=pos[0];d.p[1]=pos[1]}placed.push(d)}
 const total=Math.round(duration/dt),settleSteps=24, contactEvents=new Map();
 const emit=(step,kind,d,strength)=>{if(strength<.8)return;const k=kind+':'+d.id,prev=contactEvents.get(k)??-100;if(step-prev<6)return;contactEvents.set(k,step);events.push({step,kind,id:d.id,strength})};
 const impulse=(d,j,r)=>{if(d.held)return;d.v=add(d.v,j);d.w=add(d.w,mul(cross(r,j),d.invI))};
 const denom=(d,r,n)=>d.held?0:1+d.invI*dot(cross(r,n),cross(r,n));
 const floor=(d,k)=>{
   const h=support(d);if(d.p[2]>h+.012)return;d.p[2]=Math.max(h,d.p[2]);
   const rr=verts.map(v=>mul(rot(d.q,v),d.size)),low=Math.min(...rr.map(v=>v[2])),near=rr.filter(v=>v[2]<low+.035),r=mul(near.reduce(add,[0,0,0]),1/near.length),n=[0,0,1];
   let cv=add(d.v,cross(d.w,r));if(cv[2]<0){let speed=-cv[2],j=speed*(speed>1?.30+1:1)/denom(d,r,n);impulse(d,[0,0,j],r);emit(k,'floor',d,speed);cv=add(d.v,cross(d.w,r));const t=unit([cv[0],cv[1],0]),f=Math.min(mag([cv[0],cv[1],0])/denom(d,r,t),j*.60);impulse(d,mul(t,-f),r)}
   d.v[0]*=.989;d.v[1]*=.989;d.w=mul(d.w,.982);
 };
 const capture=()=>frames.push(ds.map(d=>({p:[...d.p],q:[...d.q]})));
 capture();
 for(let k=1;k<=total-settleSteps;k++){
   const brake=k>(total-settleSteps)*.72;
   for(const d of ds){if(d.held)continue;d.v[2]-=17*dt;d.p=add(d.p,mul(d.v,dt));const speed=mag(d.w);if(speed>1e-8)d.q=qnorm(qm(axis(d.w,speed*dt),d.q));floor(d,k);
     for(let a=0;a<2;a++){const lim=(a?height:width)/2-d.radius;if(Math.abs(d.p[a])>lim){const sign=Math.sign(d.p[a]);d.p[a]=sign*lim;if(d.v[a]*sign>0){const n=a===0?[-sign,0,0]:[0,-sign,0],r=mul(n,-d.size),speed=d.v[a]*sign;impulse(d,mul(n,speed*1.45),r);d.w[(a+1)%2]+=-sign*speed*.9;emit(k,'wall',d,speed)}}}
     d.v[0]*=brake?.957:.997;d.v[1]*=brake?.957:.997;d.w=mul(d.w,brake?.948:.995);
   }
   for(let pass=0;pass<3;pass++)for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){const a=ds[i],b=ds[j];if(a.held&&b.held)continue;let delta=sub(b.p,a.p),dist=mag(delta),gap=(a.size+b.size)*1.43;if(dist>=gap)continue;
     const n=dist>1e-7?mul(delta,1/dist):[1,0,0],ia=a.held?0:1,ib=b.held?0:1,over=(gap-dist+.0001)/(ia+ib);if(ia)a.p=sub(a.p,mul(n,over));if(ib)b.p=add(b.p,mul(n,over));
     const ra=mul(n,a.size),rb=mul(n,-b.size),rel=sub(add(b.v,cross(b.w,rb)),add(a.v,cross(a.w,ra))),vn=dot(rel,n);if(vn<0){const jn=-vn*1.38/(denom(a,ra,n)+denom(b,rb,n));impulse(a,mul(n,-jn),ra);impulse(b,mul(n,jn),rb);const tv=sub(rel,mul(n,vn)),t=unit(tv),jt=Math.min(mag(tv)/(denom(a,ra,t)+denom(b,rb,t)),jn*.22);impulse(a,mul(t,jt),ra);impulse(b,mul(t,-jt),rb);emit(k,'die',a,-vn)}
     for(const d of [a,b])if(!d.held){d.p[0]=clamp(d.p[0],-width/2+d.radius,width/2-d.radius);d.p[1]=clamp(d.p[1],-height/2+d.radius,height/2-d.radius);d.p[2]=Math.max(support(d),d.p[2])}
   }
   capture();
 }
 // Settle to the physically nearest face, never to the game result.
 const settling=ds.map(d=>{if(d.held)return null;const face=top(d),n=rot(d.q,normals[face]);return {face,start:[...d.q],p:[...d.p],end:qnorm(qm(align(n,[0,0,1]),d.q))}});
 const slerp=(a,b,t)=>{let d=a.reduce((v,x,i)=>v+x*b[i],0);if(d<0){b=b.map(x=>-x);d=-d}if(d>.9995)return qnorm(a.map((x,i)=>x*(1-t)+b[i]*t));const th=Math.acos(clamp(d,-1,1));return a.map((x,i)=>(x*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/Math.sin(th))};
 for(let k=1;k<=settleSteps;k++){const t=k/settleSteps,u=1-(1-t)**2;ds.forEach((d,i)=>{const s=settling[i];if(!s)return;d.q=slerp(s.start,s.end,u);d.p[2]=Math.max(support(d),s.p[2]*(1-u)+support(d)*u)});capture()}
 // A fixed local cube symmetry is applied to the entire path. Shape and contacts
 // are invariant under that rotation; the final top face is authoritative.
 ds.forEach((d,i)=>{if(d.held)return;const symmetry=align(normals[d.target],normals[settling[i].face]);for(const f of frames)f[i].q=qnorm(qm(f[i].q,symmetry));});
 return {dt,duration:total*dt,frames,events,targets:ds.map(d=>d.target),naturalFaces:settling.map((s,i)=>s?.face??ds[i].target)};
}

/** Playback adapter for the existing Canvas renderer. V4 is opt-in, D6 only. */
export class DiceWorldV4 {
 constructor(specs,options={}){
  this.width=options.width??8.2;this.height=options.height??4.6;
  this.plan=planDiceV4(specs,{...options,width:this.width,height:this.height});
  this.duration=this.plan.duration;this.time=0;this.done=false;this.eventIndex=0;
  this.onImpact=options.onImpact??(()=>{});
  const old=new Map((options.held??[]).map(d=>[d.id,d]));
  this.dice=specs.map(s=>({...makeDie(s),held:old.has(s.id)}));
  this.sample(0);
 }
 sample(frame){const f=this.plan.frames[frame];for(let i=0;i<this.dice.length;i++){this.dice[i].p=f[i].p.slice();this.dice[i].q=f[i].q.slice()}}
 advance(seconds){
  if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid time');
  if(this.done)return true;
  this.time=Math.min(this.duration,this.time+seconds);
  const frame=Math.min(this.plan.frames.length-1,Math.floor(this.time/this.plan.dt+1e-7));
  this.sample(frame);
  let impact=null;while(this.eventIndex<this.plan.events.length&&this.plan.events[this.eventIndex].step<=frame){const e=this.plan.events[this.eventIndex++];if(!impact||e.strength>impact.strength)impact=e}
  if(impact)try{this.onImpact(impact)}catch{}
  this.done=frame===this.plan.frames.length-1;return this.done;
 }
 step(){return this.advance(this.plan.dt)}
 result(){return this.dice.map(d=>({id:d.id,faceIndex:d.target,value:d.labels[d.target]}))}
}
