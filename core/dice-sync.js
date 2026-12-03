import {makeDie,surfaces} from './dice.js';
// Presentation-only protocol. Transport authentication/authority belongs to the existing game host.

const clone=x=>JSON.parse(JSON.stringify(x));
const str=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
const idOk=x=>Number.isSafeInteger(x)||str(x,64);
const uint=x=>Number.isSafeInteger(x)&&x>=0&&x<=0xffffffff;
const validLabel=x=>Number.isFinite(x)||str(x,24);
function validateDiceSnapshot(p){
 if(!p||p.v!==1||!str(p.session,96)||!Number.isSafeInteger(p.seq)||p.seq<0||!uint(p.seed)||!Object.hasOwn(surfaces,p.surface)||!Array.isArray(p.specs)||!p.specs.length||p.specs.length>16||!Array.isArray(p.held)||p.held.length>p.specs.length)throw Error('Invalid dice snapshot');
 const ids=new Set();const specs=p.specs.map(s=>{if(!s||!idOk(s.id)||ids.has(s.id)||!['d6','d8'].includes(s.type)||!Number.isInteger(s.faceIndex)||s.faceIndex<0||s.faceIndex>=(s.type==='d8'?8:6))throw Error('Invalid die spec');ids.add(s.id);if(s.labels!==undefined&&(!Array.isArray(s.labels)||!s.labels.every(validLabel)))throw Error('Invalid labels');for(const k of ['color','ink'])if(s[k]!==undefined&&!/^#[0-9a-f]{6}$/i.test(s[k]))throw Error('Invalid color');if(s.material!==undefined&&!['resin','ivory','wood','metal','stone','crystal'].includes(s.material))throw Error('Invalid material');if(s.style!==undefined&&!['pips','number'].includes(s.style))throw Error('Invalid style');const d=makeDie(s);return {id:d.id,type:d.type,faceIndex:d.target,labels:d.labels,size:d.size,color:d.color,ink:d.ink,material:d.material,style:d.style}});
 if(new Set(p.held).size!==p.held.length||p.held.some(i=>!ids.has(i)))throw Error('Invalid held ids');
 let throwVector=null;if(p.throwVector!=null){let {x,y}=p.throwVector;if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>6||Math.abs(y)>5)throw Error('Invalid throw vector');throwVector={x,y}}
 return {v:1,session:p.session,seq:p.seq,seed:p.seed,surface:p.surface,specs,held:[...p.held],throwVector};
}
// Call ONLY after the actual rules engine commits the public results. seed is presentation-only.
function diceSnapshot({session,seq,seed=0,surface='felt',specs,held=[],throwVector=null}){return validateDiceSnapshot({v:1,session,seq,seed,surface,specs,held,throwVector})}
const match=(d,s)=>d&&d.type===s.type&&d.target===s.faceIndex&&d.size===s.size&&JSON.stringify(d.labels)===JSON.stringify(s.labels);
class DiceReplica{
 constructor(renderer,{session,onImpact=()=>{},onResult=()=>{}}={}){if(!str(session,96))throw Error('Expected session');this.renderer=renderer;this.session=session;this.onImpact=onImpact;this.onResult=onResult;this.seq=-1;this.snapshot=null;this.generation=0;this.closed=false;this.stats={animated:0,synced:0,duplicate:0,stale:0,invalid:0,superseded:0}}
 async receive(raw,{instant=false}={}){
  if(this.closed)return {status:'closed'};let p;try{p=validateDiceSnapshot(raw);if(p.session!==this.session)throw Error('Wrong session')}catch(e){this.stats.invalid++;return {status:'invalid',error:e.message}}
  if(p.seq<this.seq){this.stats.stale++;return {status:'stale'}}if(p.seq===this.seq){if(JSON.stringify(p)!==JSON.stringify(this.snapshot)){this.stats.invalid++;return {status:'conflict'}}this.stats.duplicate++;return {status:'duplicate'}}
  const old=this.snapshot,wasBusy=!!this.renderer.active,gen=++this.generation;this.seq=p.seq;this.snapshot=clone(p);if(wasBusy){this.stats.superseded++;this.renderer.cancel()}
  this.renderer.setSurface(p.surface);const dice=this.renderer.world?.dice??[],held=p.held.map(id=>dice.find(d=>d.id===id));const continuous=old&&p.seq===old.seq+1&&!wasBusy&&held.every((d,i)=>match(d,p.specs.find(s=>s.id===p.held[i])))&&(!held.length||dice.length===p.specs.length);
  let result;try{if(continuous){this.stats.animated++;result=await this.renderer.roll(p.specs,{seed:p.seed,held,instant,throwVector:p.throwVector,onImpact:this.onImpact})}else{this.stats.synced++;result={status:'settled',results:this.renderer.show(p.specs)}}}catch{if(gen!==this.generation)return {status:'superseded'};this.stats.synced++;result={status:'settled',results:this.renderer.show(p.specs)}}
  if(gen!==this.generation||this.closed)return {status:'superseded'};if(result.status!=='settled'){result={status:'settled',results:this.renderer.show(p.specs)}}this.onResult(result.results,p);return {...result,seq:p.seq};
 }
 // viewFor can include a full public diceSnapshot; unlike note messages it survives reconnect.
 bindGuest(net,extract=view=>view?.diceSnapshot){const accept=view=>{const p=extract(view);if(p)this.receive(p)};if(net.view)accept(net.view);return net.on('view',accept)}
 dispose(){this.closed=true;this.generation++;this.renderer.cancel()}
}
export {DiceReplica,diceSnapshot,validateDiceSnapshot};
