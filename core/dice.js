// Boardarchive dice presentation physics v0.3. No game RNG calls.
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const qm=([w,x,y,z],[a,b,c,d])=>[w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c-x*d+y*a+z*b,w*d+x*c-y*b+z*a];
const axis=(a,t)=>[Math.cos(t/2),...mul(unit(a),Math.sin(t/2))];
const rotate=([w,x,y,z],[a,b,c])=>{const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a);return [a+w*i+y*k-z*j,b+w*j+z*i-x*k,c+w*k+x*j-y*i]};
function align(a,b){const d=dot(a,b);if(d<-.999999)return axis(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),Math.PI);return unit([1+d,...cross(a,b)])}
function slerp(a,b,t){let d=dot(a,b);if(d<0){b=mul(b,-1);d=-d}if(d>.9995)return unit(add(mul(a,1-t),mul(b,t)));const x=Math.acos(clamp(d,-1,1));return add(mul(a,Math.sin((1-t)*x)/Math.sin(x)),mul(b,Math.sin(t*x)/Math.sin(x)))}
function shape(vertices,faces){return {vertices,faces:faces.map(ids=>{let v=ids.map(i=>vertices[i]),n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));if(dot(n,v[0])<0){ids=[...ids].reverse();n=mul(n,-1)}return {ids,n}})}}
const cube=shape([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[4,5,6,7],[1,2,6,5],[2,3,7,6],[0,1,5,4],[0,3,7,4],[0,1,2,3]]);
const oct=shape([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],[[0,2,4],[1,2,4],[0,3,4],[1,3,4],[0,2,5],[1,2,5],[0,3,5],[1,3,5]]);
const shapes={d6:cube,d8:oct};
function prng(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function topFace(d){let best=0,z=-Infinity;d.shape.faces.forEach((f,i)=>{let a=rotate(d.q,f.n)[2];if(a>z){best=i;z=a}});return best}
function facePose(d,index,yaw=0){return unit(qm(axis([0,0,1],yaw),align(d.shape.faces[index].n,[0,0,1])))}
function support(d){const [w,x,y,z]=d.q,a=Math.abs(2*(x*z-w*y)),b=Math.abs(2*(y*z+w*x)),c=Math.abs(1-2*(x*x+y*y));return d.size*(d.type==='d6'?a+b+c:Math.max(a,b,c))}
function makeDie(spec){const type=spec.type??'d6',shape=shapes[type];if(!shape)throw Error('Unsupported die type');const labels=spec.labels??Array.from({length:shape.faces.length},(_,i)=>i+1);if(!Array.isArray(labels)||labels.length!==shape.faces.length)throw Error('Invalid labels');const target=spec.faceIndex??labels.indexOf(spec.result);if(!Number.isInteger(target)||target<0||target>=labels.length)throw Error('Invalid authoritative face');const size=spec.size??(type==='d8'?.66:.40);if(!Number.isFinite(size)||size<.15||size>(type==='d8'?.70:.43))throw Error('Invalid size');return {id:spec.id,type,shape,labels:[...labels],target,size,radius:size*(type==='d6'?Math.sqrt(3):1),color:spec.color??'#f4eee0',ink:spec.ink??'#242424',style:spec.style??'number',material:spec.material??'resin',held:false,p:[0,0,0],v:[0,0,0],w:[0,0,0],q:[1,0,0,0]}}
function makeStatic(spec,yaw=0){const d=makeDie(spec);d.q=facePose(d,d.target,yaw);d.p[2]=support(d);return d}
const DT=1/120, GRAV=13;
const surfaces={felt:{bounce:.25,friction:.85,wall:.42},leather:{bounce:.36,friction:.90,wall:.53},wood:{bounce:.48,friction:.94,wall:.62}};
class DiceWorld{
 constructor(specs,{seed=1,width=10.8,height=5.8,duration=2.1,onImpact=()=>{},surface='felt',throwVector=null,held=[]}={}){
  if(!Array.isArray(specs)||!specs.length||specs.length>16)throw Error('1–16 dice required');if(!Number.isFinite(width)||!Number.isFinite(height)||width<(specs.length<=2?6:specs.length<=6?8.2:10.8)||height<(specs.length<=2?4:specs.length<=6?4.6:5.8)||!Number.isFinite(duration)||duration<1||duration>5)throw Error('Invalid world dimensions/duration');
  this.surface=surfaces[surface]??surfaces.felt;this.width=width;this.height=height;this.duration=duration;this.time=0;this.acc=0;this.done=false;this.onImpact=onImpact;this.dice=specs.map(makeDie);this.rng=prng(seed);const r=this.rng,cols=Math.ceil(Math.sqrt(specs.length*width/height)),rows=Math.ceil(specs.length/cols);
  this.dice.forEach((d,i)=>{let x=i%cols,y=Math.floor(i/cols);d.p=[(x-(cols-1)/2)*1.53+(r()-.5)*.1,(y-(rows-1)/2)*1.53+(r()-.5)*.1,1.1+r()*.65];d.v=[(r()-.5)*5,(r()-.5)*3,1+r()*2.2];d.w=[(r()-.5)*15,(r()-.5)*15,(r()-.5)*15];d.q=axis([r()-.5,r()-.5,r()-.5],r()*Math.PI*2);d.yaw=r()*Math.PI*2;if(throwVector&&Number.isFinite(throwVector.x)&&Number.isFinite(throwVector.y)){d.v[0]+=clamp(throwVector.x,-6,6);d.v[1]+=clamp(throwVector.y,-5,5);d.w[0]+=clamp(-throwVector.y,-5,5);d.w[1]+=clamp(throwVector.x,-6,6)}});
  const heldMap=new Map(held.map(d=>[d.id,d]));for(const d of this.dice){const old=heldMap.get(d.id);if(!old)continue;if(old.target!==d.target||old.type!==d.type||old.size!==d.size||JSON.stringify(old.labels)!==JSON.stringify(d.labels))throw Error('Held die changed');d.held=true;d.p=[...old.p];d.q=[...old.q];d.v=[0,0,0];d.w=[0,0,0]}
  const placed=this.dice.filter(d=>d.held);for(const d of this.dice){if(d.held)continue;const fits=p=>placed.every(o=>Math.hypot(o.p[0]-p[0],o.p[1]-p[1])>=o.radius+d.radius+.02);if(!fits(d.p)){let choices=[];for(let y=-height/2+.75;y<=height/2-.75;y+=1.48)for(let x=-width/2+.75;x<=width/2-.75;x+=1.48)if(fits([x,y]))choices.push([x,y]);choices.sort((a,b)=>Math.hypot(a[0]-d.p[0],a[1]-d.p[1])-Math.hypot(b[0]-d.p[0],b[1]-d.p[1]));if(choices.length){d.p[0]=choices[0][0];d.p[1]=choices[0][1]}}placed.push(d)}
 }
 impact(kind,d,strength){if(strength>.45)try{this.onImpact({kind,id:d.id,strength})}catch{}}
 advance(seconds){if(!Number.isFinite(seconds)||seconds<0)throw Error('Invalid time');this.acc+=Math.min(seconds,.25);while(this.acc+1e-10>=DT&&!this.done){this.step();this.acc-=DT}return this.done}
 step(){if(this.done)return;this.time+=DT;const settle=this.duration-.40;
  if(this.time>=settle){if(!this.settlePositions){const placed=this.dice.filter(d=>d.held);for(const d of this.dice){if(d.held)continue;d.startXY=d.p.slice(0,2);const fits=p=>placed.every(o=>Math.hypot((o.endXY??o.p)[0]-p[0],(o.endXY??o.p)[1]-p[1])>=o.radius+d.radius+.002);let p=d.startXY;if(!fits(p)){let best=Infinity;for(let y=-this.height/2+d.radius;y<=this.height/2-d.radius;y+=.24)for(let x=-this.width/2+d.radius;x<=this.width/2-d.radius;x+=.24){let dist=(x-p[0])**2+(y-p[1])**2;if(dist<best&&fits([x,y])){best=dist;d.endXY=[x,y]}}}d.endXY??=p;placed.push(d)}this.settlePositions=true}const t=clamp((this.time-settle)/.40,0,1),u=t*t*(3-2*t);for(const d of this.dice){if(d.held)continue;if(!d.final){d.initial=[...d.q];d.startZ=d.p[2];d.final=unit(qm(align(rotate(d.q,d.shape.faces[d.target].n),[0,0,1]),d.q))}d.q=slerp(d.initial,d.final,u);d.p[0]=d.startXY[0]*(1-u)+d.endXY[0]*u;d.p[1]=d.startXY[1]*(1-u)+d.endXY[1]*u;d.p[2]=Math.max(support(d),d.startZ*(1-u)+support(d)*u);d.v=[0,0,0];d.w=[0,0,0]}if(t>=1-1e-9){this.done=true;for(const d of this.dice){if(d.held)continue;d.q=d.final;d.p[2]=support(d)}}return}
  for(const d of this.dice){
   if(d.held)continue;d.v[2]-=GRAV*DT;d.p=add(d.p,mul(d.v,DT));let w=len(d.w);if(w>1e-8)d.q=unit(qm(axis(d.w,w*DT),d.q));
   let floor=support(d);if(d.p[2]<floor){d.p[2]=floor;if(d.v[2]<0){const speed=-d.v[2];d.v[2]=speed>.4?speed*this.surface.bounce:0;d.v[0]*=this.surface.friction;d.v[1]*=this.surface.friction;d.w=add(mul(d.w,.86),[-d.v[1]*.36,d.v[0]*.36,0]);this.impact('floor',d,speed)}}
   for(let k=0;k<2;k++){const lim=(k?this.height:this.width)/2-d.radius;if(Math.abs(d.p[k])>lim){let s=Math.sign(d.p[k]);d.p[k]=s*lim;if(d.v[k]*s>0){let speed=Math.abs(d.v[k]);d.v[k]*=-this.surface.wall;d.w[(k+1)%2]+=s*speed*.8;this.impact('wall',d,speed)}}}d.v[0]*=.997;d.v[1]*=.997;d.w=mul(d.w,.996);if(this.time>settle-.3){d.v[0]*=.94;d.v[1]*=.94;d.w=mul(d.w,.96)}
  }
  for(let pass=0;pass<4;pass++)for(let i=0;i<this.dice.length;i++)for(let j=i+1;j<this.dice.length;j++){const a=this.dice[i],b=this.dice[j];if(a.held&&b.held)continue;const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],gap=a.radius+b.radius,ds=dx*dx+dy*dy;if(ds>=gap*gap)continue;const dist=Math.sqrt(ds),n=dist>1e-8?[dx/dist,dy/dist,0]:[1,0,0],push=mul(n,(gap-dist+.00001)/(a.held||b.held?1:2));if(!a.held)a.p=sub(a.p,push);if(!b.held)b.p=add(b.p,push);let rel=dot(sub(b.v,a.v),n);if(rel<0){const impulse=mul(n,-rel*.72);if(!a.held){a.v=sub(a.v,impulse);a.w[2]-=rel*.16}if(!b.held){b.v=add(b.v,impulse);b.w[2]+=rel*.16}this.impact('die',a,-rel)}for(const d of [a,b]){d.p[0]=clamp(d.p[0],-this.width/2+d.radius,this.width/2-d.radius);d.p[1]=clamp(d.p[1],-this.height/2+d.radius,this.height/2-d.radius)}}
 }
 result(){return this.dice.map(d=>({id:d.id,faceIndex:d.target,value:d.labels[d.target]}))}
}
export {DiceWorld,rotate,makeStatic,topFace,makeDie,surfaces,shapes,facePose};
