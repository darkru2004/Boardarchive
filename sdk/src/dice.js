import {normalizeDiceSpeed} from '../core/presentation-options.js';
import {DiceWorld,rotate,makeStatic,topFace} from '../core/dice.js';
import {DiceWorldV4} from '../core/dice-v4-lab.js';
import {createFrameGate} from '../core/render-budget.js';
// Offline 3D geometry projected to Canvas; procedural art, no image assets required.

const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[-1,0],[-1,1],[1,-1],[1,0],[1,1]]};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],avg=v=>mul(v.reduce(add,[0,0,0]),1/v.length);
const camera=[0,-.45,Math.sqrt(1-.45*.45)],light=unit([-.45,-.55,1]),halfLight=unit(add(light,camera));
const v4Camera=[0,-.32,Math.sqrt(1-.32*.32)],v4HalfLight=unit(add(light,v4Camera));
// A fixed projection for the whole roll. No zoom when the die stops or is held.
function v4Projection(w,h,ww,hh){
 const headroom=3.2*v4Camera[1]*-1,vertical=v4Camera[2],tilt=-v4Camera[1];
 const scale=Math.min((w-30)/ww,(h-30)/(hh*vertical+headroom)),origin=h/2+headroom*scale/2;
 return {scale,vertical,tilt,origin};
}
const materials={resin:{gloss:.48,bevel:.12},ivory:{gloss:.24,bevel:.13},wood:{gloss:.10,bevel:.09},metal:{gloss:.75,bevel:.10},stone:{gloss:.13,bevel:.08},crystal:{gloss:.88,bevel:.16}};
const trays={felt:{base:'#28483e',edge:'#78513a',rim:'#bd9570',grain:0},leather:{base:'#40333d',edge:'#312327',rim:'#a77761',grain:1},wood:{base:'#83583a',edge:'#482e20',rim:'#bd8958',grain:2}};
const shade=(hex,f)=>/^#[0-9a-f]{6}$/i.test(hex)?'#'+[1,3,5].map(i=>Math.round(Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join(''):hex;
const meshCache=new WeakMap(),simpleCache=new WeakMap();
const paletteCache=new Map(),pipCache=new Map(),faceSheenCache=new Map();
function fastShade(color,light){let pal=paletteCache.get(color);if(!pal){if(paletteCache.size>=64)paletteCache.clear();pal=Array.from({length:81},(_,i)=>shade(color,i/64));paletteCache.set(color,pal)}return pal[Math.max(0,Math.min(80,Math.round(light*64)))]}
// Directional satin surface, cached in face UV coordinates, not regenerated per frame.
function faceSheen(direction,level){const key=direction+':'+level;let tile=faceSheenCache.get(key);if(tile)return tile;tile=document.createElement('canvas');tile.width=tile.height=64;const c=tile.getContext('2d'),a=direction*Math.PI/4,x=Math.cos(a),y=Math.sin(a),gr=c.createLinearGradient(32-x*40,32-y*40,32+x*40,32+y*40);gr.addColorStop(0,'rgba(0,0,0,.11)');gr.addColorStop(.48,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,'+(.07+level*.065)+')');c.fillStyle=gr;c.fillRect(0,0,64,64);faceSheenCache.set(key,tile);return tile}
function pipTile(label,ink){const key=label+':'+ink;let tile=pipCache.get(key);if(tile)return tile;if(pipCache.size>=64)pipCache.clear();tile=document.createElement('canvas');tile.width=tile.height=96;const c=tile.getContext('2d');c.translate(48,48);c.scale(96,96);for(const [x,y] of P[label]){c.beginPath();c.arc(x*.265,y*.265+.007,.083,0,Math.PI*2);c.fillStyle='#fff5';c.fill();c.beginPath();c.arc(x*.265,y*.265-.003,.078,0,Math.PI*2);c.fillStyle='#0005';c.fill();c.beginPath();c.arc(x*.265,y*.265,.063,0,Math.PI*2);c.fillStyle=ink;c.fill()}pipCache.set(key,tile);return tile}
let softShadow;
function shadowTile(){if(softShadow)return softShadow;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#000');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(0,0,64,64);softShadow=c;return c}
function simpleMesh(shape){let m=simpleCache.get(shape);if(!m){m=shape.faces.map((f,i)=>({v:f.ids.map(j=>shape.vertices[j]),n:f.n,label:i}));simpleCache.set(shape,m)}return m}
const dims=n=>n<=2?{width:6,height:4}:n<=6?{width:8.2,height:4.6}:{width:10.8,height:5.8};
let texture;function feltTexture(g){if(!texture){texture=document.createElement('canvas');texture.width=texture.height=64;const c=texture.getContext('2d'),im=c.createImageData(64,64);let seed=123;for(let i=0;i<im.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let a=seed>>>24;im.data[i]=im.data[i+1]=im.data[i+2]=a>127?255:0;im.data[i+3]=Math.abs(a-127)*.20}c.putImageData(im,0,0)}return g.createPattern(texture,'repeat')}
function mesh(shape,bevel){let cache=meshCache.get(shape);if(!cache)meshCache.set(shape,cache=new Map());if(cache.has(bevel))return cache.get(bevel);let fs=[],edges=new Map(),corners=new Map();shape.faces.forEach((f,i)=>{let vv=f.ids.map(j=>shape.vertices[j]),c=avg(vv),p=vv.map(v=>add(mul(v,1-bevel),mul(c,bevel)));fs.push({v:p,n:f.n,label:i});f.ids.forEach((j,k)=>{const l=f.ids[(k+1)%f.ids.length],key=[j,l].sort((a,b)=>a-b).join(':');if(!edges.has(key))edges.set(key,[]);edges.get(key).push({j,l,a:p[k],b:p[(k+1)%p.length]});if(!corners.has(j))corners.set(j,[]);corners.get(j).push(p[k])})});for(const es of edges.values()){if(es.length!==2)continue;const [a,b]=es;let v=[a.a,a.b,b.j===a.l?b.a:b.b,b.j===a.j?b.a:b.b];fs.push({v,n:unit(avg(v)),label:null})}for(const [j,v] of corners){let n=unit(shape.vertices[j]),u=unit(cross(n,Math.abs(n[0])<.8?[1,0,0]:[0,1,0])),w=cross(n,u),c=avg(v);v.sort((a,b)=>Math.atan2(dot(sub(a,c),w),dot(sub(a,c),u))-Math.atan2(dot(sub(b,c),w),dot(sub(b,c),u)));fs.push({v,n,label:null})}cache.set(bevel,fs);return fs}
class DiceAudio{
 constructor(){this.enabled=true;this.last=-Infinity;this.ctx=null;this.buffer=null}
 async unlock(){if(!this.enabled)return;const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)return;if(!this.ctx){this.ctx=new AC();this.buffer=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*.09),this.ctx.sampleRate);let a=this.buffer.getChannelData(0),seed=42;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=(seed/2147483648-1)*Math.exp(-i/(a.length*.15))}}if(this.ctx.state==='suspended')await this.ctx.resume()}
 impact({kind,strength},surface='felt'){const c=this.ctx;if(!this.enabled||!c||c.state!=='running'||c.currentTime-this.last<.045)return;this.last=c.currentTime;const now=c.currentTime,vol=Math.min(.20,.027+strength*.018),filter=c.createBiquadFilter(),gain=c.createGain(),noise=c.createBufferSource(),osc=c.createOscillator(),tone=c.createGain();filter.type='lowpass';filter.frequency.value=kind==='die'?3200:surface==='wood'?2500:surface==='leather'?1250:750;noise.buffer=this.buffer;gain.gain.value=vol;noise.connect(filter).connect(gain).connect(c.destination);osc.type='sine';osc.frequency.setValueAtTime(kind==='wall'?310:surface==='wood'?205:135,now);osc.frequency.exponentialRampToValueAtTime(65,now+.07);tone.gain.setValueAtTime(vol*.35,now);tone.gain.exponentialRampToValueAtTime(.0001,now+.09);osc.connect(tone).connect(c.destination);noise.start(now);osc.start(now);osc.stop(now+.10)}
 dispose(){this.ctx?.close().catch(()=>{});this.ctx=null}
}
class DiceCanvas{
 constructor(canvas,{surface='felt',quality='auto',fps=60,maxDpr=Infinity,visualProfile='legacy',diceSpeed=1,reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false}={}){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('Canvas unavailable');this.surface=surface;canvas.dataset.diceSurface=surface;this.quality=quality;this.visualProfile=visualProfile;this.diceSpeed=normalizeDiceSpeed(diceSpeed);this.fps=Math.max(15,Math.min(60,Number(fps)||60));this.maxDpr=Math.max(1,Math.min(3,Number(maxDpr)||3));this.metrics={frames:0,drawMs:0,maxDrawMs:0,cacheHits:0,cacheMisses:0};this.bg=document.createElement('canvas');this.front=visualProfile==='v4'?document.createElement('canvas'):null;this.bgKey='';this.reducedMotion=reducedMotion;this.active=null;this.frame=0;this.world=null;this.disposed=false;this.selected=new Set();this.hits=[];this.observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{if(!this.active)this.draw()}):null;this.observer?.observe(canvas);this.worker=null;this.planRequest=null;this.planSerial=0;if(visualProfile==='v4')this.openWorker()}
 openWorker(){
  if(this.worker||typeof Worker==='undefined'||this.disposed)return;
  try{const worker=new Worker(new URL('../core/dice-v4-worker.js',import.meta.url),{type:'module'});this.worker=worker;
   worker.onmessage=({data})=>{const p=this.planRequest;if(!p||data?.id!==p.id)return;this.planRequest=null;clearTimeout(p.timer);if(data.error)p.reject(Error(data.error));else p.resolve(data.plan)};
   worker.onerror=()=>{if(this.worker===worker)this.closeWorker(Error('Dice worker unavailable'))};
  }catch{}
 }
 closeWorker(error=Error('Dice worker closed')){const p=this.planRequest;this.planRequest=null;if(p){clearTimeout(p.timer);p.reject(error)}this.worker?.terminate();this.worker=null}
 prepareV4(specs,options){
  this.openWorker();if(!this.worker)return Promise.resolve(null);
  const id=++this.planSerial,held=(options.held??[]).map(({id,type,target,size,labels,p,q})=>({id,type,target,size,labels,p,q}));
  const {seed,width,height,duration,surface,largeBatch}=options;
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>this.closeWorker(Error('Dice worker timeout')),largeBatch?900:350);this.planRequest={id,resolve,reject,timer};try{this.worker.postMessage({id,specs,options:{seed,width,height,duration,surface,held,largeBatch}})}catch(e){this.closeWorker(e)}});
 }
 setQuality(quality){if(!['auto','high','low'].includes(quality))throw Error('Unknown quality');this.quality=quality;this.draw()}
 resetMetrics(){this.metrics={frames:0,drawMs:0,maxDrawMs:0,cacheHits:0,cacheMisses:0}}
 setFeltImage(image){this.feltImage=image;this.bgKey='';if(!this.active)this.draw()}
 setSurface(surface){if(!trays[surface])throw Error('Unknown tray');this.surface=surface;this.canvas.dataset.diceSurface=surface;this.draw()}
 draw(){if(this.disposed)return;const started=performance.now(),c=this.canvas,main=this.ctx,r=c.getBoundingClientRect(),moving=!!this.active&&!this.world?.done,stable=this.visualProfile==='v4',mobile=globalThis.matchMedia?.('(pointer: coarse)')?.matches||globalThis.innerWidth<700,low=this.quality==='low'||(this.quality==='auto'&&((moving&&!stable)||(this.world?.dice.length??0)>10)),dpr=Math.min(this.maxDpr,low||mobile?1:2,globalThis.devicePixelRatio||1),w=Math.max(1,r.width),h=Math.max(1,r.height);if(c.width!==Math.round(w*dpr))c.width=Math.round(w*dpr);if(c.height!==Math.round(h*dpr))c.height=Math.round(h*dpr);main.setTransform(dpr,0,0,dpr,0,0);main.clearRect(0,0,w,h);let g=main;const ww=this.world?.width??(stable?8.2:10.8),hh=this.world?.height??(stable?4.6:5.8),projection=stable?v4Projection(w,h,ww,hh):{scale:Math.min((w-34)/ww,(h-32)/(hh*.893+2.1)),vertical:.893,tilt:.45,origin:h*.55},s=projection.scale,view=stable?v4Camera:camera,half=stable?v4HalfLight:halfLight;if(s<=0)return;const project=p=>[w/2+p[0]*s,projection.origin-(p[1]*projection.vertical+p[2]*projection.tilt)*s];const path=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()};const t=trays[this.surface]??trays.felt;
 const floorBounds=[w/2-ww*s/2,projection.origin-hh*projection.vertical*s/2,ww*s,hh*projection.vertical*s];
 const bgKey=[w,h,dpr,ww,hh,this.surface].join(':');if(this.bgKey!==bgKey){this.bgKey=bgKey;this.metrics.cacheMisses++;this.bg.width=c.width;this.bg.height=c.height;g=this.bg.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 const corners=[[-ww/2,-hh/2,0],[ww/2,-hh/2,0],[ww/2,hh/2,0],[-ww/2,hh/2,0]].map(project),[x,y]=corners[3],tw=ww*s,th=hh*projection.vertical*s;g.save();g.shadowColor='#0009';g.shadowBlur=18;g.shadowOffsetY=8;g.fillStyle=t.edge;g.beginPath();g.roundRect(x-10,y-10,tw+20,th+24,13);g.fill();g.restore();let rim=g.createLinearGradient(x,y,x,y+th+10);rim.addColorStop(0,t.rim);rim.addColorStop(.2,t.edge);rim.addColorStop(.8,t.edge);rim.addColorStop(1,t.rim);g.fillStyle=rim;g.beginPath();g.roundRect(x-9,y-9,tw+18,th+19,11);g.fill();g.save();g.beginPath();g.roundRect(x,y,tw,th,5);g.clip();let floor=g.createRadialGradient(x+tw*.45,y+th*.4,0,x+tw*.5,y+th*.5,tw*.65);floor.addColorStop(0,shade(t.base,1.17));floor.addColorStop(1,shade(t.base,.67));g.fillStyle=floor;g.fillRect(x,y,tw,th);g.globalAlpha=.10;g.strokeStyle='#f4dfba';if(t.grain===2){for(let i=0;i<20;i++){g.beginPath();g.moveTo(x,y+i*th/20);g.bezierCurveTo(x+tw*.3,y+i*th/20+3,x+tw*.7,y+i*th/20-5,x+tw,y+i*th/20+2);g.stroke()}}else if(t.grain===1){g.setLineDash([3,5]);g.strokeRect(x+7,y+7,tw-14,th-14);g.setLineDash([])}else if(this.feltImage){g.globalAlpha=.82;g.drawImage(this.feltImage,x,y,tw,th);g.globalAlpha=.20;g.fillStyle=floor;g.fillRect(x,y,tw,th)}else{g.globalAlpha=.65;g.fillStyle=feltTexture(g);g.fillRect(x,y,tw,th)}g.restore();g.strokeStyle='#0006';g.lineWidth=2;g.beginPath();g.roundRect(x,y,tw,th,5);g.stroke();if(stable){const lip=Math.min(8,Math.max(3,s*.18)),rimDepth=Math.min(8,Math.max(3,s*.22));
 const quad=(ct,points,fill)=>{ct.beginPath();points.forEach((p,i)=>i?ct.lineTo(...p):ct.moveTo(...p));ct.closePath();ct.fillStyle=fill;ct.fill()};
 quad(g,[[x-8,y-8],[x+tw+8,y-8],[x+tw,y+lip],[x,y+lip]],shade(t.edge,1.14));
 quad(g,[[x-8,y-8],[x,y+lip],[x,y+th],[x-8,y+th+8]],shade(t.edge,.72));
 quad(g,[[x+tw+8,y-8],[x+tw,y+lip],[x+tw,y+th],[x+tw+8,y+th+8]],shade(t.edge,.85));
 g.strokeStyle=shade(t.rim,1.12);g.lineWidth=1;g.beginPath();g.moveTo(x-7,y-7);g.lineTo(x+tw+7,y-7);g.stroke();
 this.front.width=c.width;this.front.height=c.height;const fg=this.front.getContext('2d');fg.setTransform(dpr,0,0,dpr,0,0);
 quad(fg,[[x,y+th-rimDepth],[x+tw,y+th-rimDepth],[x+tw+8,y+th+5],[x-8,y+th+5]],shade(t.edge,.78));
 quad(fg,[[x-8,y+th+5],[x+tw+8,y+th+5],[x+tw+8,y+th+11],[x-8,y+th+11]],shade(t.edge,.56));
 fg.strokeStyle=t.rim;fg.lineWidth=1;fg.beginPath();fg.moveTo(x-6,y+th+5);fg.lineTo(x+tw+6,y+th+5);fg.stroke();
 }}else this.metrics.cacheHits++;g=main;g.drawImage(this.bg,0,0,w,h);
 if(stable){g.save();g.beginPath();g.rect(...floorBounds);g.clip()}const ds=this.world?.dice??[];this.hits=[];for(const d of ds){let p=project([d.p[0],d.p[1],0]),a=d.radius*s*.92,b=a*.58;g.save();g.translate(...p);g.scale(1,b/a);if(stable){const lift=Math.max(0,d.p[2]-d.size),spread=1+lift*.30;g.globalAlpha=Math.max(.13,.45-lift*.14);g.drawImage(shadowTile(),-a*spread+lift*s*.18,-a*spread+lift*s*.13,2*a*spread,2*a*spread);g.globalAlpha=.32*Math.max(0,1-lift*1.8);g.drawImage(shadowTile(),-a*.72,-a*.72,1.44*a,1.44*a);g.globalAlpha=1}else{if(low){g.fillStyle='rgba(0,0,0,.24)'}else{let shadow=g.createRadialGradient(0,0,0,0,0,a);shadow.addColorStop(0,'rgba(0,0,0,'+Math.max(.13,.54-d.p[2]*.12)+')');shadow.addColorStop(1,'#0000');g.fillStyle=shadow;}g.beginPath();g.arc(0,0,a,0,Math.PI*2);g.fill()}g.restore();if(this.selected.has(d.id)){g.strokeStyle='#f6d278';g.lineWidth=2;g.beginPath();g.ellipse(p[0],p[1],a+3,b+3,0,0,Math.PI*2);g.stroke()}this.hits.push({id:d.id,p:project(d.p),radius:Math.max(14,d.radius*s)})}
 if(stable)g.restore();const faces=[];for(const d of ds){let m=materials[d.material]??materials.resin;for(const f of (low&&moving&&!stable?simpleMesh(d.shape):mesh(d.shape,m.bevel))){let n=rotate(d.q,f.n);if(dot(n,view)<=.0001)continue;let v=f.v.map(p=>add(d.p,rotate(d.q,mul(p,d.size)))),center=avg(v);faces.push({d,f,v,n,center,m,depth:dot(center,view)})}}faces.sort((a,b)=>a.depth-b.depth);
 for(const {d,f,v,n,center,m} of faces){let pts=v.map(project),o=project(center),lit=.58+.46*Math.max(0,dot(n,light)),highlight=m.gloss*Math.pow(Math.max(0,dot(n,half)),5);path(pts);if(stable){g.fillStyle=fastShade(d.color,.53+.52*Math.max(0,dot(n,light))+.20*highlight+(f.label===null?.035:0))}else if(low){g.fillStyle=shade(d.color,lit)}else{let gr=g.createLinearGradient(o[0]-d.size*s*.55,o[1]-d.size*s*.65,o[0]+d.size*s*.55,o[1]+d.size*s*.65);gr.addColorStop(0,shade(d.color,lit+highlight*.35));gr.addColorStop(.45,shade(d.color,lit));gr.addColorStop(1,shade(d.color,lit*.78));g.fillStyle=gr;}g.fill();if(low&&moving&&!stable){g.strokeStyle=shade(d.color,.70);g.lineWidth=.65;g.stroke()}if(f.label===null)continue;g.save();path(pts);g.clip();let u=sub(v[1],v[0]),vv=v.length===4?sub(v[3],v[0]):sub(v[2],v[0]),a=project(add(center,u)),b=project(add(center,vv)),det=(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);if(Math.abs(det)<.001){g.restore();continue}g.transform(a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],o[0],o[1]);if(det<0)g.scale(1,-1);if(stable&&v.length===4){const ux=dot(unit(u),light),vy=dot(unit(vv),light)*(det<0?-1:1),dir=(Math.round(Math.atan2(vy,ux)*4/Math.PI)+8)%8,level=Math.max(0,Math.min(3,Math.round(highlight*5)));g.drawImage(faceSheen(dir,level),-.5,-.5,1,1)}if(!low&&d.material==='wood'){g.strokeStyle='#50301e40';g.lineWidth=.009;for(let j=-5;j<=5;j++){g.beginPath();g.moveTo(-.5,j*.08);g.bezierCurveTo(-.2,j*.08+.02,.2,j*.08-.03,.5,j*.08);g.stroke()}}g.fillStyle=d.ink;const label=d.labels[f.label];if(d.style==='pips'&&v.length===4&&P[label]){if(stable){g.drawImage(pipTile(label,d.ink),-.5,-.5,1,1)}else if(low){g.beginPath();for(const [xx,yy] of P[label]){g.moveTo(xx*.265+.066,yy*.265);g.arc(xx*.265,yy*.265,.066,0,Math.PI*2)}g.fill()}else for(const [xx,yy] of P[label]){g.beginPath();g.arc(xx*.265,yy*.265,.079,0,Math.PI*2);g.fillStyle='#0004';g.fill();g.beginPath();g.arc(xx*.265,yy*.265-.012,.066,0,Math.PI*2);g.fillStyle=d.ink;g.fill()}}else{g.font='800 '+(v.length===3?.34:.55)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(String(label),0,0,v.length===3?.55:.85)}g.restore()}
 if(stable&&this.front)g.drawImage(this.front,0,0,w,h);
 const elapsed=performance.now()-started;this.metrics.frames++;this.metrics.drawMs+=elapsed;this.metrics.maxDrawMs=Math.max(this.metrics.maxDrawMs,elapsed);
 }
 hit(x,y){let r=this.canvas.getBoundingClientRect();return this.hits.map(h=>({...h,d:Math.hypot(x-r.left-h.p[0],y-r.top-h.p[1])})).filter(h=>h.d<=h.radius).sort((a,b)=>a.d-b.d)[0]?.id}
 select(ids){this.selected=new Set(ids);this.draw()}
 show(specs,{held=[]}={}){if(this.disposed)throw Error('Disposed');this.canvas.dataset.diceMaterial=[...new Set(specs.map(s=>s.material??'resin'))].join(',');this.cancel();const w=new DiceWorld(specs,{...dims(specs.length),held});w.dice.forEach((d,i)=>{if(d.held)return;const a=makeStatic(specs[i],(i%5-2)*.12);a.p[0]=d.p[0];a.p[1]=d.p[1];w.dice[i]=a});w.done=true;this.world=w;this.draw();return w.result()}
 roll(specs,options={}){
  if(this.disposed)return Promise.reject(Error('Disposed'));
  if(this.active)return Promise.reject(Error('Roll active'));
  this.canvas.dataset.diceMaterial=[...new Set(specs.map(s=>s.material??'resin'))].join(',');
  // Values are already authoritative. Reduced motion need not run physics.
  if(this.reducedMotion||options.instant||globalThis.document?.hidden){try{return Promise.resolve({status:'settled',results:this.show(specs,{held:options.held??[]})})}catch(error){return Promise.reject(error)}}
  const v4=options.engine==='v4'&&specs.length<=(options.largeBatch===true?12:6)&&(specs.every(s=>(s.type??'d6')==='d6')||(specs.length<=2&&specs.every(s=>['d6','d8'].includes(s.type??'d6'))));
  const speed=this.diceSpeed;this.canvas.dataset.diceSpeed=String(speed);
  const previous=this.world,config={...dims(specs.length),surface:this.surface,...options};
  return new Promise((resolve,reject)=>{
   const doc=globalThis.document;
   let watchdog=null;
   const cleanup=()=>{clearTimeout(watchdog);doc?.removeEventListener?.('visibilitychange',onVisibility);if(this.frame)cancelAnimationFrame(this.frame);this.frame=0};
   const job={resolve,previous,cleanup};this.active=job;
   const release=()=>{if(this.active!==job)return false;cleanup();this.active=null;return true};
   const fail=error=>{if(release())reject(error)};
   // Never retry an expensive V4 plan on the UI thread after a worker failure.
   // The game has already committed the values; presentation alone may be skipped.
   const settleStatic=reason=>{
    if(!release())return;
    if(this.planRequest)this.closeWorker(Error('Dice roll settled: '+reason));
    this.canvas.dataset.dicePlanner='static-fallback';
    this.canvas.dataset.diceFallback=reason;
    try{resolve({status:'settled',results:this.show(specs,{held:options.held??[]})})}catch(error){reject(error)}
   };
   const onVisibility=()=>{if(doc.hidden)settleStatic('hidden')};
   doc?.addEventListener?.('visibilitychange',onVisibility);
   // Independent of requestAnimationFrame, including a stall before the first frame.
   const duration=Number.isFinite(config.duration)?Math.max(1,Math.min(5,config.duration)):(v4?1.55:2.1);
   watchdog=setTimeout(()=>settleStatic('watchdog'),(duration/speed+.75)*1000+(v4?(config.largeBatch?900:350):0));
   delete this.canvas.dataset.diceFallback;delete this.canvas.dataset.dicePlanBytes;
   const begin=preparedPlan=>{
    if(this.active!==job||this.disposed)return;
    const useV4=v4&&!!preparedPlan;
    if(v4&&!useV4&&!(options.allowLegacyFallback===true&&specs.length===1)){settleStatic('worker-unavailable');return}
    let w;try{w=new (useV4?DiceWorldV4:DiceWorld)(specs,{...config,preparedPlan})}catch(e){fail(e);return}
    this.world=w;if(useV4){this.canvas.dataset.dicePlanner='worker';this.canvas.dataset.dicePlanBytes=String(preparedPlan.packedFrames?.byteLength??0)}else if(v4)this.canvas.dataset.dicePlanner='single-die-legacy';
    let prev=null,first=null;const drawGate=createFrameGate(this.fps);
    const tick=t=>{
     if(this.active!==job||this.disposed)return;
     try{
      if(first===null)first=t;
      if(t-first>=(w.duration/speed+.5)*1000){settleStatic('frame-deadline');return}
      if(prev!==null)w.advance(useV4?Math.max(0,(t-prev)/1000)*speed:Math.min(Math.max(0,(t-prev)/1000),1/20)*speed);
      prev=t;if(drawGate(t)||w.done)this.draw();
      if(w.done){const results=w.result();if(release())resolve({status:'settled',results})}
      else this.frame=requestAnimationFrame(tick);
     }catch(error){fail(error)}
    };
    try{this.frame=requestAnimationFrame(tick)}catch(error){fail(error)}
   };
   if(v4)this.prepareV4(specs,config).then(begin,()=>options.allowLegacyFallback===true&&specs.length===1?begin(null):settleStatic('worker-error'));else begin(null)
  })
 }
 cancel(){
  if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
  if(this.active){const {resolve,previous,cleanup}=this.active;this.active=null;cleanup?.();this.world=previous;if(this.planRequest)this.closeWorker(Error('Roll cancelled'));
   try{if(!this.disposed)this.draw()}catch{}finally{resolve({status:'cancelled',results:[]})}
  }
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.cancel();this.closeWorker();this.observer?.disconnect()}
}
export {DiceCanvas,DiceAudio,materials,trays,v4Projection};
