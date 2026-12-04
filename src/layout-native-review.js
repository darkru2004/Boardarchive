// Read-only isolated native layout smoke host; never used by production.
import {makeRng} from '../core/rng.js';
import {makeFx} from './fx.js';
import {getLayoutPolicy} from './layout-policy.js';
const host=document.querySelector('#review-host'),status=document.querySelector('#review-status');
let instance,fx,dead=false,game=null,errors=[],state=null;
const campaign=new Map();
const capture=e=>{errors.push(String(e?.message??e));status.textContent='ERROR '+String(e?.message??e);};
window.layoutNativeReview=Object.freeze({getGame:()=>game,getErrors:()=>errors.slice(),getState:()=>state,dispose(){if(dead)return;dead=true;try{instance?.destroy?.()}catch(e){capture(e)}fx?.dispose?.();host.replaceChildren();}});
async function start(){
 const registry=await (await fetch('../games/index.json')).json();
 const id=new URLSearchParams(location.search).get('game'),g=registry.games.find(x=>x.id===id&&!x.retired);
 if(!g)throw Error('unknown game');
 const policy=getLayoutPolicy(id);
 if(!policy.strategy.startsWith('native-'))throw Error('not a native review game');
 const n=g.players.min===1?1:Math.min(g.players.max,Math.max(g.players.min,4));
 const players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:false,name:seat===0?'나':'AI '+seat,characterId:seat===0?null:'review-'+seat,traits:{},color:['#347abc','#9d7548','#6c9869','#a477ac','#c39852','#6595a7','#c45554','#9ea8ac'][seat]}));
 const mod=(await import('../games/'+g.file)).default;
 if(!mod?.mount)throw Error('missing mount');
 fx=makeFx({game:id});
 const ctx={gameId:id,players,rng:makeRng(90210),theme:g.theme??{},fx,immersive:!!g.immersive,art:()=>[],artAt:()=>[],text:(_,fallback)=>fallback,delay:ms=>ms,readMs:()=>3500,
  avatar:(seat,size)=>{const a=document.createElement('span');a.className='av review-avatar';a.textContent=seat===0?'나':String(seat+1);if(Number.isFinite(size)){a.style.width=size+'px';a.style.height=size+'px';}return a;},
  say:()=>'',autosave:s=>{state=s},clearAutosave:()=>{},finish:r=>{status.textContent='finished '+JSON.stringify(r).slice(0,100)},
  campaign:{load:async k=>campaign.get(k)??null,save:async(k,v,version)=>{campaign.set(k,{data:v,version});return true;}},
  bgm:{play:async()=>false,stop:async()=>false}
 };
 instance=mod.mount(host,ctx);game=id;status.textContent=id+' · native · '+policy.preferredOrientation;
}
start().catch(capture);
