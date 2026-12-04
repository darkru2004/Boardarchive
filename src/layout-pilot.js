// Standalone game host: real copied rule/render modules, isolated local test context.
import {makeRng} from '../core/rng.js';
import {makeFx} from './fx.js';
import {attachLayoutPilot,PILOTS} from './layout-pilot-adapter.js';
const LOADERS={
 'ticket-to-ride':()=>import('../games/layout-pilot-ticket-to-ride.js'),
 'splendor':()=>import('../games/layout-pilot-splendor.js'),
 'mint-delivery':()=>import('../games/layout-pilot-mint-delivery.js'),
 'project-l':()=>import('../games/layout-pilot-project-l.js'),
 'six-nimmt':()=>import('../games/layout-pilot-6-nimmt.js'),
 'kingdomino':()=>import('../games/layout-pilot-kingdomino.js'),
 'maquis':()=>import('../games/layout-pilot-maquis.js'),
 patchwork:()=>import('../games/layout-pilot-patchwork.js'),
 'flash-point':()=>import('../games/layout-pilot-flash-point.js'),
 azul:()=>import('../games/layout-pilot-azul.js'),
 uno:()=>import('../games/layout-pilot-uno.js')
};
const CONFIG={'ticket-to-ride':[2,5,2],splendor:[2,4,2],'mint-delivery':[1,5,1],'project-l':[1,4,1],'six-nimmt':[2,10,4],kingdomino:[2,4,2],maquis:[1,1,1],patchwork:[2,2,2], 'flash-point':[1,6,1],azul:[2,4,2],uno:[2,4,4]};
const THEMES={'ticket-to-ride':{accent:'#d8b878',table:'#303a33',table2:'#202923'},splendor:{accent:'#e7c15d',table:'#1b2547',table2:'#0b1026'},'mint-delivery':{accent:'#9fce9c',table:'#1f604d',table2:'#154838'},'project-l':{accent:'#38c6d7',table:'#1a2024',table2:'#111417'},'six-nimmt':{accent:'#f0bc65',table:'#24463d',table2:'#112923'},kingdomino:{accent:'#e3b341',table:'#2f5d7c',table2:'#1a3447'},maquis:{accent:'#3d63b4',table:'#2c3526',table2:'#12150f'},patchwork:{accent:'#387d75',table:'#e8dfcf',table2:'#c9bba8'},'flash-point':{accent:'#ffbc72',table:'#344149',table2:'#171f24'},azul:{accent:'#dfc078',table:'#315e63',table2:'#14383f'},uno:{accent:'#ffd451',table:'#245840',table2:'#112b20'}};
export function mountPilotLab(doc=document){
 const $=id=>doc.getElementById(id),host=$('pilot-host'),info=$('pilot-info'),menu=$('pilot-menu'),sel=$('pilot-game'),count=$('pilot-count');
 const win=doc.defaultView;let instance=null,adapter=null,fx=null,generation=0,enabled=true,dead=false,current=null,lastState=null,errors=[];
 let storage;try{storage=win.localStorage}catch{}
 const error=e=>{errors.push(String(e));info.textContent='오류: '+String(e);};
 function updateCounts(){const [min,max,def]=CONFIG[sel.value];count.replaceChildren();for(let i=min;i<=max;i++){const o=doc.createElement('option');o.value=String(i);o.textContent=i+'인';count.append(o);}count.value=String(def);}
 function stop(){adapter?.dispose();adapter=null;try{instance?.destroy?.()}catch(e){error(e)}instance=null;fx?.dispose?.();fx=null;host.replaceChildren();}
 function attach(){if(!enabled||!current||adapter)return;adapter=attachLayoutPilot({host,menuMount:menu,id:current,storage,onError:error,onUpdate:s=>{info.textContent=PILOTS[current].name+' · '+s.viewport.mode+' · '+s.plan.kind+' · '+(s.plan.pageScroll?'스크롤 허용':'한 화면')+' · 레이아웃 #'+s.revision+(current==='project-l'?' · 테스트용 퍼즐 데이터':'');}});}
 async function start(){
  const token=++generation,id=sel.value,n=Number(count.value);stop();current=null;lastState=null;errors=[];info.textContent='로딩 중…';
  try{
   const imported=await LOADERS[id](),mod=imported.default;if(dead||token!==generation)return;
   const rng=makeRng(90210),players=Array.from({length:n},(_,seat)=>({seat,human:seat===0,remote:false,name:seat===0?'나':'AI '+seat,characterId:seat===0?null:'pilot-'+seat,traits:{},color:['#2a7de1','#ac7045','#71945d','#a275ab','#d5a24b','#5a96a5'][seat]}));
   const fixture=id==='project-l'?imported.contractData():null;
   const fixtureText=fixture?Object.fromEntries([['pieces',JSON.stringify(fixture.pieces)],...fixture.puzzles.map(p=>['puzzle.'+p.id,JSON.stringify(p)])]):{};
   fx=makeFx({game:id});const ctx={gameId:id,players,rng,theme:THEMES[id],fx,art:()=>[],artAt:()=>null,text:(k,fallback)=>fixtureText[k]??fallback,delay:ms=>ms,readMs:()=>3500,
    avatar:(seat,size)=>{const a=doc.createElement('span');a.className='av pilot-avatar';a.textContent=seat===0?'나':String(seat+1);if(Number.isFinite(size)){a.style.width=size+'px';a.style.height=size+'px';}return a;},
    say:()=>'',autosave:s=>{lastState=s},clearAutosave:()=>{},finish:r=>{info.textContent='게임 종료 · '+JSON.stringify(r).slice(0,180)}};
   instance=mod.mount(host,ctx);current=id;attach();if(!enabled)info.textContent='원래 레이아웃 · '+PILOTS[id].name;
   else if(['azul','flash-point','project-l','kingdomino','ticket-to-ride','maquis','mint-delivery'].includes(id))info.textContent='게임 준비 화면 · 시작하면 레이아웃 적용'+(id==='project-l'?' · 테스트용 퍼즐 데이터':'');
  }catch(e){if(token===generation)error(e)}
 }
 function toggle(){enabled=!enabled;if(enabled){attach();}else{adapter?.dispose();adapter=null;info.textContent='원래 레이아웃 · '+(current?PILOTS[current].name:'대기');}$('pilot-toggle').textContent=enabled?'레이아웃 끄기':'레이아웃 켜기';}
 sel.addEventListener('change',()=>{updateCounts();start()});$('pilot-start').addEventListener('click',start);$('pilot-toggle').addEventListener('click',toggle);
 const initial=new URLSearchParams(win.location.search).get('game');if(Object.hasOwn(LOADERS,initial))sel.value=initial;updateCounts();start();
 return Object.freeze({getSnapshot:()=>adapter?.getSnapshot()??null,getErrors:()=>[...errors],getState:()=>lastState,getGame:()=>current,dispose(){if(dead)return;dead=true;generation++;stop();}});
}
if(typeof document!=='undefined'&&document.getElementById('pilot-host'))window.layoutPilot=mountPilotLab();
