import {createCardKit} from '../../sdk/src/card-kit.js';
import {makeFx,fxPrefs} from '../../sdk/src/fx.js';
import {createNumberKit} from '../../sdk/src/number-kit.js';
import {createNumberMotion} from '../../sdk/src/number-motion.js';
const $=id=>document.getElementById(id),root=$('lab');
const defs=Array.from({length:12},(_,i)=>{const a=[{width:5,height:7},{width:7,height:5},{width:1,height:1}][i%3];return {id:'d'+i,aspect:a,label:'카드 '+(i+1),material:i%2?'glare':'none',fallback:{label:'카드 '+(i+1),color:['#bb725e','#c5ae69','#a2b99a','#88abc0'][i%4]},layers:[{id:'n',kind:'number',value:i+1,rect:[.1,.1,.8,.6]},{id:'t',kind:'text',text:'CARD LAB',rect:[.12,.77,.76,.15]}]};});
defs.push({id:'missing',renderer:'image',art:{group:'missing',slot:1},label:'이미지 누락'});
const numberKit=createNumberKit({},'card-lab');
const numberMotion=createNumberMotion(numberKit,{root,enabled:()=> $('motion').checked&&fxPrefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:()=>fxPrefs.speed});
const originalFX=makeFx({game:'card-lab'});
// Preferences remain read-only; this lab's toggle gates its own actions.
const fx={get on(){return $('motion').checked&&originalFX.on;},get level(){return originalFX.level;},material:(...a)=>originalFX.material(...a),scope(el){const s=originalFX.scope(el);return {get on(){return $('motion').checked&&s.on;},fly:(...a)=>s.fly(...a),anim:(...a)=>s.anim(...a),sfx:(...a)=>{if($('motion').checked)s.sfx(...a);}};}};
let kit,revision=0,serial=0,hand=[],discard=[],count=100,chosen=[],log=[],lastMs=0,stressMs=0;
function note(s){log.unshift(String(s));log=log.slice(0,12);$('log').textContent=log.join('\n');}
function def(i){const mode=$('ratio').value;return 'd'+(mode==='portrait'?(i%4)*3:mode==='wide'?(i%4)*3+1:mode==='square'?(i%4)*3+2:i%12);}
function make(i){const id='c'+(++serial);return $('masked').checked&&i%4===0?{id:'opaque-'+serial,face:'back',backKey:'common',selectable:true}:{id,face:'front',definitionId:i%13===12?'missing':def(i),selectable:true};}
function zones(){return [{id:'deck',role:'deck',count,layout:'stack',minCardPx:36,preferredCardPx:68},{id:'market',role:'market',cards:[0,1,2].map(i=>({id:'market'+i,face:'front',definitionId:def(i)})),inspect:'front',minCardPx:36,preferredCardPx:64},{id:'discard',role:'discard',cards:discard,count:discard.length,inspect:'public-list',minCardPx:36,preferredCardPx:68},{id:'hand',role:'hand',cards:hand,layout:$('mode').value,order:$('locked').checked?'locked':'display',selection:'multi',inspect:'front'}];}
function stats(){const s=kit.stats();$('stats').textContent=JSON.stringify({revision,hand:hand.length,deck:count,discard:discard.length,domCards:root.querySelectorAll('.ba-card').length,art:s.art,ghosts:s.fx.active,materials:s.materials,lastUpdateMs:+lastMs.toFixed(2),stress100Ms:+stressMs.toFixed(2)},null,2);}
function commit(events=[],fullSync=false,increment=1){const rev=revision+increment,t=performance.now();const ok=kit.setView({revision:rev,zones:zones(),events,fullSync});lastMs=performance.now()-t;if(ok){revision=rev;chosen=kit.setSelection('hand',chosen);}else note('상태 적용 실패');stats();return ok;}
function reset(){kit?.dispose();revision=0;serial=0;discard=[];count=100;chosen=[];hand=Array.from({length:+$('quantity').value},(_,i)=>make(i));kit=createCardKit({root,definitions:defs,backs:[{id:'common',label:'비공개'}],resolveArt:()=>null,numbers:numberKit,numberMotion,fx,fxOwner:'card',onError:e=>note('검증: '+e.message),onIntent:i=>{if(i.type==='activate'&&i.zoneId==='hand'){const id=i.cardIds[0];chosen=chosen.includes(id)?chosen.filter(x=>x!==id):[...chosen,id];chosen=kit.setSelection('hand',chosen);stats();}}});for(const id of ['deck','market','discard','hand'])kit.mountZone($(id),{id,heightLimit:id==='hand'?240:null});commit([],true);note('초기화');}
$('reset').onclick=reset;for(const id of ['quantity','mode','ratio','locked','masked'])$(id).onchange=reset;
$('motion').onchange=()=>{kit.cancel();stats();};
$('draw').onclick=()=>{if(!count)return;const c=make(serial);hand.push(c);count--;commit([{id:'draw-'+serial,type:'draw',fromZone:'deck',toZone:'hand',cardIds:[c.id]}]);};
$('play').onclick=()=>{const cards=hand.filter(c=>chosen.includes(c.id));if(!cards.length)return;hand=hand.filter(c=>!chosen.includes(c.id));discard.push(...cards.map(c=>({...c,selectable:false})));chosen=[];commit([{id:'play-'+revision,type:'play',fromZone:'hand',toZone:'discard',cardIds:cards.map(c=>c.id)}]);};
$('inspect').onclick=()=>{if(!chosen[0]||!kit.inspect('hand',chosen[0]))note('공개 카드 선택 필요');};
$('sort').onclick=()=>{note(kit.setSort('hand',(a,b)=>a.definitionId.localeCompare(b.definitionId))?'정렬 완료':'정렬 잠금');stats();};
$('shuffle').onclick=()=>commit([{id:'shuffle-'+revision,type:'shuffle',fromZone:'deck',toZone:'deck'}]);
$('sync').onclick=()=>{commit([],true,3);note('revision gap / 재접속 적용');};
$('cancel').onclick=()=>{kit.cancel();stats();};
$('invalid').onclick=()=>{const before=kit.getView();const bad=zones();bad[0]={...bad[0],cards:hand.length?[hand[0]]:[],count:-1};const ok=kit.setView({revision:revision+1,zones:bad});note(!ok&&kit.getView()===before?'비정상 상태 거부 정상':'오류: 비정상 상태 허용');stats();};
$('stress').onclick=()=>{kit.cancel();const t=performance.now();for(let i=0;i<100;i++)commit([],true);stressMs=performance.now()-t;note('100회 동기 상태 갱신 측정 (렌더링/프레임률 아님)');stats();};
window.addEventListener('pagehide',()=>{kit?.dispose();numberMotion.dispose();numberKit.dispose();},{once:true});
window.cardLab={get kit(){return kit;},get revision(){return revision;},stats,reset};
reset();
