import {makeDie} from './dice.js';
// V4 presentation trajectory. D6 box SAT remains unchanged; opt-in D8 pair uses convex SAT.
export function planDiceV4(specs, options={}) {
 const {seed=1,width=8.2,height=4.6,duration=1.55,held=[],surface='felt'}=options;
 if(!Array.isArray(specs)||specs.length<1||specs.length>(options.largeBatch===true?12:6)||!Number.isFinite(duration)||duration<1||duration>3||!Number.isFinite(width)||!Number.isFinite(height)||width<6||height<4)throw Error('V4 lab: invalid configuration');
 const mixed=specs.some(s=>s.type==='d8');if(mixed&&specs.length>2)throw Error('V4 D8 supports at most two dice');
 const dt=1/120, frames=[], events=[], ids=new Set();
 const surfaceProfile=({felt:{bounce:.30,friction:.60,wall:.42},leather:{bounce:.37,friction:.47,wall:.48},wood:{bounce:.48,friction:.36,wall:.54}})[surface]??{bounce:.30,friction:.60,wall:.42};
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mag=a=>Math.hypot(...a),unit=a=>mul(a,1/(mag(a)||1)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const qnorm=q=>{const n=Math.hypot(...q)||1;return q.map(x=>x/n)}, qm=([w,x,y,z],[a,b,c,d])=>[w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c-x*d+y*a+z*b,w*d+x*c-y*b+z*a],axis=(a,t)=>[Math.cos(t/2),...mul(unit(a),Math.sin(t/2))],rot=([w,x,y,z],a)=>{const v=[x,y,z],t=mul(cross(v,a),2);return add(a,add(mul(t,w),cross(v,t)))};
 const align=(a,b)=>{const d=dot(a,b);return d<-.999999?axis(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),Math.PI):qnorm([1+d,...cross(a,b)])};
 const normals=[[0,0,1],[1,0,0],[0,1,0],[0,-1,0],[-1,0,0],[0,0,-1]],verts=[];
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])verts.push([x,y,z]);
 const support=d=>{const q=d.q,a=Math.abs(2*(q[1]*q[3]-q[0]*q[2])),b=Math.abs(2*(q[2]*q[3]+q[0]*q[1])),c=Math.abs(1-2*(q[1]*q[1]+q[2]*q[2]));return d.size*(d.type==='d8'?Math.max(a,b,c):a+b+c)};
 const top=d=>{let best=0;for(let i=1;i<d.normals.length;i++)if(rot(d.q,d.normals[i])[2]>rot(d.q,d.normals[best])[2])best=i;return best};
 // Proper quarter-turn rotations preserve the octahedron itself, not merely its top normal.
 const octSymmetry=(from,to)=>{
  for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let z=0;z<4;z++){
   const q=qnorm(qm(axis([0,0,1],z*Math.PI/2),qm(axis([0,1,0],y*Math.PI/2),axis([1,0,0],x*Math.PI/2))));
   if(dot(rot(q,from),to)>1-1e-9)return q;
  }
  throw Error('No octahedral symmetry');
 };
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const old=new Map(held.map(x=>[x.id,x])),cols=Math.min(specs.length,specs.length>6?4:3),rows=Math.ceil(specs.length/cols);
 const ds=specs.map((s,i)=>{
   const die=makeDie(s),{type,labels,target,size,radius}=die;
   if(ids.has(s.id))throw Error('V4 duplicate die');
   ids.add(s.id);const prev=old.get(s.id);if(prev&&((prev.type??'d6')!==type||prev.target!==target||prev.size!==size||JSON.stringify(prev.labels)!==JSON.stringify(labels)))throw Error('V4 held die changed');
   const d={id:s.id,type,shape:die.shape,normals:type==='d8'?die.shape.faces.map(f=>f.n):normals,vertices:type==='d8'?die.shape.vertices:verts,labels:[...labels],target,size,radius,held:!!prev,p:[(i%cols-(cols-1)/2)*1.54,(Math.floor(i/cols)-(rows-1)/2)*1.55,1.2+rand()*.30],q:axis([rand()-.5,rand()-.5,rand()-.5],rand()*Math.PI*2),v:[(rand()-.5)*5,(rand()-.5)*3.8,1.0+rand()*1.3],w:[(rand()-.5)*23,(rand()-.5)*23,(rand()-.5)*23],invI:1/(size*size*(type==='d8'?1/5:2/3))};
   if(prev){d.p=[...prev.p];d.q=[...prev.q];d.v=[0,0,0];d.w=[0,0,0]}return d;
 });
 const placed=ds.filter(d=>d.held);
 for(const d of ds){if(d.held)continue;const fits=(x,y)=>placed.every(o=>Math.hypot(x-o.p[0],y-o.p[1])>=d.radius+o.radius+.04);if(!fits(d.p[0],d.p[1])){let best=Infinity,pos=null;for(let y=-height/2+.8;y<=height/2-.8;y+=.35)for(let x=-width/2+.8;x<=width/2-.8;x+=.35){let cost=(x-d.p[0])**2+(y-d.p[1])**2;if(cost<best&&fits(x,y)){best=cost;pos=[x,y]}}if(!pos)throw Error('V4 insufficient launch space');d.p[0]=pos[0];d.p[1]=pos[1]}placed.push(d)}
 const total=Math.round(duration/dt),settleSteps=24, contactEvents=new Map();
 const emit=(step,kind,d,strength)=>{if(strength<.8)return;const k=kind+':'+d.id,prev=contactEvents.get(k)??-100;if(step-prev<6)return;contactEvents.set(k,step);events.push({step,kind,id:d.id,strength,x:d.p[0]/(width/2)})};
 const impulse=(d,j,r)=>{if(d.held)return;d.v=add(d.v,j);d.w=add(d.w,mul(cross(r,j),d.invI))};
 const denom=(d,r,n)=>d.held?0:1+d.invI*dot(cross(r,n),cross(r,n));
 const floor=(d,k)=>{
   const h=support(d);if(d.p[2]>h+.012)return;d.p[2]=Math.max(h,d.p[2]);
   const rr=d.vertices.map(v=>mul(rot(d.q,v),d.size)),low=Math.min(...rr.map(v=>v[2])),near=rr.filter(v=>v[2]<low+.035),r=mul(near.reduce(add,[0,0,0]),1/near.length),n=[0,0,1];
   let cv=add(d.v,cross(d.w,r));if(cv[2]<0){let speed=-cv[2],j=speed*(speed>1?surfaceProfile.bounce+1:1)/denom(d,r,n);impulse(d,[0,0,j],r);emit(k,'floor',d,speed);cv=add(d.v,cross(d.w,r));const t=unit([cv[0],cv[1],0]),f=Math.min(mag([cv[0],cv[1],0])/denom(d,r,t),j*surfaceProfile.friction);impulse(d,mul(t,-f),r)}
   d.v[0]*=.989;d.v[1]*=.989;d.w=mul(d.w,.982);
 };
 // Full oriented-box separating axis test (3+3+9 axes). Sphere is broad phase only.
 const basisCache=new WeakMap();
 const basis=d=>{let entry=basisCache.get(d);if(entry?.q===d.q)return entry.axes;const axes=[rot(d.q,[1,0,0]),rot(d.q,[0,1,0]),rot(d.q,[0,0,1])];basisCache.set(d,{q:d.q,axes});return axes};
 const extent=(axes,size,n)=>size*(Math.abs(dot(axes[0],n))+Math.abs(dot(axes[1],n))+Math.abs(dot(axes[2],n)));
 // D8 contacts use actual face normals and edge cross-products of both convex polyhedra.
 const edgeCache=new WeakMap(), geometryCache=new WeakMap();
 const edges=shape=>{if(edgeCache.has(shape))return edgeCache.get(shape);const out=[],seen=new Set();for(const f of shape.faces)for(let i=0;i<f.ids.length;i++){const a=f.ids[i],b=f.ids[(i+1)%f.ids.length],key=Math.min(a,b)+':'+Math.max(a,b);if(seen.has(key))continue;seen.add(key);const e=unit(sub(shape.vertices[b],shape.vertices[a]));if(!out.some(v=>Math.abs(dot(v,e))>1-1e-9))out.push(e)}edgeCache.set(shape,out);return out};
 const geometry=d=>{const old=geometryCache.get(d);if(old?.q===d.q)return old;const g={q:d.q,v:d.vertices.map(v=>mul(rot(d.q,v),d.size)),n:d.normals.map(n=>rot(d.q,n)),e:edges(d.shape).map(e=>rot(d.q,e))};geometryCache.set(d,g);return g};
 const polyExtent=(d,n)=>Math.max(...geometry(d).v.map(v=>Math.abs(dot(v,n))));
 const wallExtent=(d,n)=>d.type==='d8'?polyExtent(d,n):extent(basis(d),d.size,n);
 const mixedContact=(a,b,flat)=>{
   const delta=sub(b.p,a.p),bound=a.radius+b.radius;
   if(flat){ // conservative horizontal clearance after the natural-face landing
    const distance=Math.hypot(delta[0],delta[1]),depth=bound+.005-distance;
    if(depth<=0)return null;return {normal:distance>1e-9?[delta[0]/distance,delta[1]/distance,0]:[1,0,0],depth};
   }
   if(dot(delta,delta)>bound*bound+.0001)return null;
   const A=geometry(a),B=geometry(b),axes=[...A.n,...B.n];
   for(const u of A.e)for(const v of B.e){const x=cross(u,v),m=dot(x,x);if(m>1e-10)axes.push(mul(x,1/Math.sqrt(m)))}
   let depth=Infinity,normal=null;
   for(const n of axes){const gap=polyExtent(a,n)+polyExtent(b,n)-Math.abs(dot(delta,n));if(gap<=0)return null;if(gap<depth){depth=gap;normal=dot(delta,n)<0?mul(n,-1):n}}
   if(!normal)return null;
   const supportPoint=(d,g,n)=>{const max=Math.max(...g.v.map(v=>dot(v,n))),near=g.v.filter(v=>dot(v,n)>=max-.025);return add(d.p,mul(near.reduce(add,[0,0,0]),1/near.length))};
   const point=mul(add(supportPoint(a,A,normal),supportPoint(b,B,mul(normal,-1))),.5);
   return {normal,depth,ra:sub(point,a.p),rb:sub(point,b.p)};
 };
 const contact=(a,b,flat=false)=>{
   if(a.type==='d8'||b.type==='d8')return mixedContact(a,b,flat);
   const delta=sub(b.p,a.p),bound=a.radius+b.radius;
   if(dot(delta,delta)>bound*bound+.0001)return null;
   const A=basis(a),B=basis(b),axes=[...A,...B];
   for(const u of A)for(const v of B){const x=cross(u,v),m=dot(x,x);if(m>1e-10)axes.push(mul(x,1/Math.sqrt(m)))}
   let depth=Infinity,normal=null;
   for(const n of axes){const gap=extent(A,a.size,n)+extent(B,b.size,n)-Math.abs(dot(delta,n));if(gap<=0)return null;if(gap<depth&&(!flat||Math.abs(n[2])<.15)){depth=gap;normal=dot(delta,n)<0?mul(n,-1):n}}
   if(!normal)return null;
   // Approximate a single contact point from the two facing support planes.
   const closest=(d,axes,p)=>{const rel=sub(p,d.p);return axes.reduce((v,u)=>add(v,mul(u,clamp(dot(rel,u),-d.size,d.size))),d.p.slice())};
   const mid=mul(add(a.p,b.p),.5),pa=closest(a,A,mid),pb=closest(b,B,mid),point=mul(add(pa,pb),.5);
   return {normal,depth,ra:sub(point,a.p),rb:sub(point,b.p)};
 };
 const wall=(d,k)=>{
   const axes=basis(d);
   for(let i=0;i<2;i++){const outward=i===0?[1,0,0]:[0,1,0],lim=(i?height:width)/2-wallExtent(d,outward);if(Math.abs(d.p[i])<=lim)continue;
     const sign=Math.sign(d.p[i]),n=mul(outward,-sign);d.p[i]=sign*lim;
     const rr=d.vertices.map(v=>mul(rot(d.q,v),d.size)),low=Math.min(...rr.map(v=>dot(v,n))),near=rr.filter(v=>dot(v,n)<low+.035),r=mul(near.reduce(add,[0,0,0]),1/near.length);
     const cv=add(d.v,cross(d.w,r)),vn=dot(cv,n);if(vn<0){const j=-vn*(vn< -1?1+surfaceProfile.wall:1)/denom(d,r,n);impulse(d,mul(n,j),r);const tang=sub(cv,mul(n,vn)),t=unit(tang),f=Math.min(mag(tang)/denom(d,r,t),j*.28);impulse(d,mul(t,-f),r);emit(k,'wall',d,-vn)}
   }
 };
 const separate=(a,b,c,flat=false)=>{
   const ia=a.held?0:1,ib=b.held?0:1;
   let n=c.normal,depth=c.depth;if(flat){n=unit([n[0],n[1],0]);depth/=Math.max(.85,Math.hypot(c.normal[0],c.normal[1]))}
   const push=mul(n,(depth+.0001)/(ia+ib));
   if(ia)a.p=sub(a.p,mul(push,ia));if(ib)b.p=add(b.p,mul(push,ib));
 };
 const capture=()=>frames.push(ds.map(d=>({p:[...d.p],q:[...d.q]})));
 capture();
 for(let k=1;k<=total-settleSteps;k++){
   const brake=k>(total-settleSteps)*.72;
   for(const d of ds){if(d.held)continue;d.v[2]-=17*dt;d.p=add(d.p,mul(d.v,dt));const speed=mag(d.w);if(speed>1e-8)d.q=qnorm(qm(axis(d.w,speed*dt),d.q));floor(d,k);
     wall(d,k);
     d.v[0]*=brake?.957:.997;d.v[1]*=brake?.957:.997;d.w=mul(d.w,brake?.948:.995);
   }
   for(let pass=0;pass<4;pass++)for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){
     const a=ds[i],b=ds[j];if(a.held&&b.held)continue;const c=contact(a,b);if(!c)continue;
     const {normal:n,ra,rb}=c;separate(a,b,c);
     const rel=sub(add(b.v,cross(b.w,rb)),add(a.v,cross(a.w,ra))),vn=dot(rel,n);
     if(vn<0){const jn=-vn*(vn< -1?1.34:1)/(denom(a,ra,n)+denom(b,rb,n));impulse(a,mul(n,-jn),ra);impulse(b,mul(n,jn),rb);const tv=sub(rel,mul(n,vn)),t=unit(tv),jt=Math.min(mag(tv)/(denom(a,ra,t)+denom(b,rb,t)),jn*.30);impulse(a,mul(t,jt),ra);impulse(b,mul(t,-jt),rb);emit(k,'die',a,-vn)}
     for(const d of [a,b])if(!d.held){d.p[2]=Math.max(support(d),d.p[2]);wall(d,k)}
   }
   capture();
 }
 // Settle to the physically nearest face, never to the game result.
 const settling=ds.map(d=>{if(d.held)return null;const face=top(d),n=rot(d.q,d.normals[face]);const angle=Math.acos(clamp(n[2],-1,1)),drop=Math.max(0,d.p[2]-d.size);return {face,start:[...d.q],p:[...d.p],end:qnorm(qm(align(n,[0,0,1]),d.q)),steps:Math.min(settleSteps,Math.max(10,Math.round(10+angle*10+drop*8))),angle,drop}});
 const slerp=(a,b,t)=>{let d=a.reduce((v,x,i)=>v+x*b[i],0);if(d<0){b=b.map(x=>-x);d=-d}if(d>.9995)return qnorm(a.map((x,i)=>x*(1-t)+b[i]*t));const th=Math.acos(clamp(d,-1,1));return a.map((x,i)=>(x*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/Math.sin(th))};
 for(let k=1;k<=settleSteps;k++){ds.forEach((d,i)=>{const s=settling[i];if(!s)return;const t=Math.min(1,k/s.steps),u=1-(1-t)**2;d.q=slerp(s.start,s.end,u);d.p[2]=Math.max(support(d),s.p[2]*(1-u)+support(d)*u);if(k===s.steps&&s.angle>.18)events.push({step:total-settleSteps+k,kind:'settle',id:d.id,strength:Math.min(1.2,.28+s.angle*.55+s.drop*.3),x:d.p[0]/(width/2)})});
   for(let pass=0;pass<6;pass++){
     for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){const a=ds[i],b=ds[j];if(a.held&&b.held)continue;const c=contact(a,b,true);if(c)separate(a,b,c,true)}
     for(const d of ds)if(!d.held){const a=basis(d);for(let i=0;i<2;i++){const n=i===0?[1,0,0]:[0,1,0],lim=(i?height:width)/2-wallExtent(d,n);d.p[i]=clamp(d.p[i],-lim,lim)}}
   }
   capture()
 }
 // A fixed local cube symmetry is applied to the entire path. Shape and contacts
 // are invariant under that rotation; the final top face is authoritative.
 ds.forEach((d,i)=>{if(d.held)return;const symmetry=d.type==='d8'?octSymmetry(d.normals[d.target],d.normals[settling[i].face]):align(normals[d.target],normals[settling[i].face]);for(const f of frames)f[i].q=qnorm(qm(f[i].q,symmetry));});
 return {dt,duration:total*dt,frames,events,targets:ds.map(d=>d.target),naturalFaces:settling.map((s,i)=>s?.face??ds[i].target)};
}

/** Transfer the worker's trajectory as one exact Float64 buffer; no pose quantization. */
export function packDiceV4Plan(plan){
 const {frames,...rest}=plan,frameCount=frames.length,dieCount=plan.targets.length;
 const packedFrames=new Float64Array(frameCount*dieCount*7);
 let offset=0;
 for(const frame of frames)for(const die of frame){
  packedFrames.set(die.p,offset);packedFrames.set(die.q,offset+3);offset+=7;
 }
 return {...rest,frameCount,dieCount,packedFrames};
}

/** Playback adapter for the existing Canvas renderer. V4 is opt-in, D6 or D8 pair. */
export class DiceWorldV4 {
 constructor(specs,options={}){
  this.width=options.width??8.2;this.height=options.height??4.6;
  this.plan=options.preparedPlan??planDiceV4(specs,{...options,width:this.width,height:this.height});
  this.frameCount=this.plan.frames?.length??this.plan.frameCount;
  if(this.plan.packedFrames&&(!(this.plan.packedFrames instanceof Float64Array)||this.plan.dieCount!==specs.length||!Number.isInteger(this.frameCount)||this.frameCount<2||this.plan.packedFrames.length!==this.frameCount*specs.length*7))throw Error('Invalid packed dice trajectory');
  this.duration=this.plan.duration;this.time=0;this.done=false;this.eventIndex=0;
  this.onImpact=options.onImpact??(()=>{});
  const old=new Map((options.held??[]).map(d=>[d.id,d]));
  this.dice=specs.map(s=>({...makeDie(s),held:old.has(s.id)}));
  this.sample(0);
 }
 sample(frame){
  const packed=this.plan.packedFrames;
  if(packed){
   let k=frame*this.dice.length*7;
   for(const d of this.dice){d.p=[packed[k],packed[k+1],packed[k+2]];d.q=[packed[k+3],packed[k+4],packed[k+5],packed[k+6]];k+=7}
  }else{const f=this.plan.frames[frame];for(let i=0;i<this.dice.length;i++){this.dice[i].p=f[i].p.slice();this.dice[i].q=f[i].q.slice()}}
 }
 advance(seconds){
  if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid time');
  if(this.done)return true;
  this.time=Math.min(this.duration,this.time+seconds);
  const frame=Math.min(this.frameCount-1,Math.floor(this.time/this.plan.dt+1e-7));
  this.sample(frame);
  const recent=[];while(this.eventIndex<this.plan.events.length&&this.plan.events[this.eventIndex].step<=frame){const e=this.plan.events[this.eventIndex++];if(frame-e.step<=8)recent.push(e)}
  recent.sort((a,b)=>b.strength-a.strength);for(const impact of recent.slice(0,2))try{this.onImpact(impact)}catch{}
  this.done=frame===this.frameCount-1;return this.done;
 }
 step(){return this.advance(this.plan.dt)}
 result(){return this.dice.map(d=>({id:d.id,faceIndex:d.target,value:d.labels[d.target]}))}
}
