import assert from 'node:assert/strict';
import {layoutOptions,computeCardLayout,handViews,handOrder,reconcileHandSelection} from '../sdk/core/card-layout.js';
function runLayoutTests(assert){
 let passed=0;const t=f=>{f();passed++};
 const mk=(n,a=5/7,selectable=true)=>Array.from({length:n},(_,i)=>({id:'c'+i,aspect:a,selectable}));
 const eq=(a,b)=>assert.equal(a,b);
 t(()=>eq(computeCardLayout([],{width:390}).items.length,0));
 t(()=>eq(computeCardLayout(mk(1),{width:390}).cardPx,84));
 t(()=>eq(computeCardLayout(mk(50),{width:320},{mode:'row'}).overflowX,true));
 t(()=>eq(computeCardLayout(mk(50),{width:320},{mode:'row'}).cardPx,48));
 t(()=>eq(computeCardLayout(mk(50),{width:320},{mode:'overlap'}).items.length,50));
 t(()=>{const l=computeCardLayout(mk(50),{width:320},{mode:'overlap'});for(let i=1;i<l.items.length;i++)assert.ok(l.items[i].x-l.items[i-1].x>=44-1e-6);});
 t(()=>{const l=computeCardLayout(mk(7),{width:390},{mode:'fan'});eq(l.items[0].angle,-12);eq(l.items[3].angle,0);eq(l.items[6].angle,12);});
 t(()=>{const l=computeCardLayout(mk(7),{width:390},{mode:'fan'});for(const b of l.items)assert.ok(b.x>=0&&b.y>=0&&b.x+b.bw<=l.width+.01&&b.y+b.bh<=l.height+.01);});
 t(()=>{const l=computeCardLayout([{id:'a',aspect:5/7},{id:'b',aspect:7/5},{id:'c',aspect:1}],{width:390},{mode:'grid',columns:2});for(const [i,a] of [5/7,7/5,1].entries())assert.ok(Math.abs(l.items[i].w/l.items[i].h-a)<1e-10);});
 t(()=>eq(computeCardLayout(mk(5),{width:100},{mode:'stack'}).mode,'column'));
 t(()=>eq(computeCardLayout(mk(50,5/7,false),{width:100},{mode:'stack'}).mode,'stack'));
 t(()=>{const l=computeCardLayout(mk(104),{width:390,height:200},{mode:'grid'});eq(l.items.length,104);assert.ok(l.overflowY);});
 t(()=>{const l=computeCardLayout(mk(7),{width:0},{mode:'row'});assert.ok(l.overflowX);eq(l.items.length,7);});
 t(()=>assert.throws(()=>computeCardLayout([{id:'a',aspect:0}],{width:390})));
 t(()=>assert.throws(()=>computeCardLayout([{id:'a',aspect:1},{id:'a',aspect:2}],{width:390})));
 t(()=>assert.throws(()=>layoutOptions({minCardPx:200,preferredCardPx:80})));
 const views=[{id:'b',face:'front',selectable:true},{id:'h',face:'back',selectable:false},{id:'a',face:'front',selectable:true}];
 t(()=>eq(handOrder(views,'locked',()=>{throw Error('must not call')}).map(v=>v.id).join(','),'b,h,a'));
 t(()=>eq(handOrder(views,'intent',()=>-1).map(v=>v.id).join(','),'b,h,a'));
 t(()=>eq(handOrder(views,'display',(a,b)=>{assert.ok(a.face==='front'&&b.face==='front');return a.id.localeCompare(b.id)}).map(v=>v.id).join(','),'a,h,b'));
 t(()=>eq(handOrder(views,'display',()=>0).map(v=>v.id).join(','),'b,h,a'));
 t(()=>eq(reconcileHandSelection(views,['h','a','a','b'],'single').join(','),'a'));
 t(()=>eq(reconcileHandSelection(views,['h','a','a','b'],'multi',2).join(','),'a,b'));
 t(()=>eq(reconcileHandSelection(views,['a'],'none').length,0));
 t(()=>eq(reconcileHandSelection(views,['a'],'single',0).length,0));
 t(()=>assert.throws(()=>handViews([{id:'a'},{id:'a'}],x=>x)));
 for(const mode of ['fan','row','overlap','grid','stack','column'])for(const n of [1,7,20,50,104])for(const w of [320,390,844,1280,1920,3840])t(()=>{const l=computeCardLayout(mk(n,5/7,mode!=='stack'),{width:w},{mode});eq(l.items.length,n);assert.ok(l.cardPx>=48);for(const b of l.items)assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.x>=0&&b.y>=0&&b.x+b.bw<=l.width+.02&&b.y+b.bh<=l.height+.02);});
 return passed;
}
console.log('card layout:',runLayoutTests(assert),'passed');

// A single stack card must not reserve five nonexistent layers.
const singleStack=computeCardLayout([{id:'a',aspect:1,selectable:false}],{width:120},{mode:'stack',padding:6,lift:0,minCardPx:60,preferredCardPx:60});
assert.equal(singleStack.items[0].y,6);
assert.equal(singleStack.height,72);
const twoStack=computeCardLayout([{id:'a',aspect:1,selectable:false},{id:'b',aspect:1,selectable:false}],{width:120},{mode:'stack',padding:6,lift:0,minCardPx:60,preferredCardPx:60});
assert.equal(twoStack.height,74);
console.log('card stack geometry: 3 checks passed');

// Compare optimized monotone search with the original descending integer oracle.
// A fractional minimum/preferred size must preserve the old fallback semantics.
for(const mode of ['row','fan','overlap','column','stack','grid'])for(const width of [73,320,390,843])for(const height of [74,200,null]){
 const cards=Array.from({length:13},(_,i)=>({id:'v'+i,aspect:[.5,5/7,1,7/5][i%4],selectable:mode!=='stack'}));
 const opt={mode,minCardPx:48.5,preferredCardPx:180.7,...(mode==='grid'?{columns:3}:{})};
 const viewport={width,height};
 const actual=computeCardLayout(cards,viewport,opt);
 const at=size=>computeCardLayout(cards,viewport,{...opt,minCardPx:size,preferredCardPx:size});
 const fits=l=>!l.overflowX&&!l.overflowY;
 let expected=at(opt.preferredCardPx);
 if(!fits(expected)){expected=at(opt.minCardPx);for(let s=Math.floor(opt.preferredCardPx);s>opt.minCardPx;s--){const l=at(s);if(fits(l)){expected=l;break;}}}
 assert.deepEqual(actual,expected);
}
console.log('card exact layout oracle: 72 checks passed');

const scatterCards=mk=>mk.map(id=>({id,aspect:5/7,selectable:false}));
const scatterOpt={mode:'scatter-stack',minCardPx:50,preferredCardPx:50,padding:2,lift:0};
const scatterA=computeCardLayout(scatterCards(['a','b','c']),{width:120},scatterOpt);
const scatterB=computeCardLayout(scatterCards(['b','c','d']),{width:120},scatterOpt);
for(const id of ['b','c']){const a=scatterA.items.find(v=>v.id===id),b=scatterB.items.find(v=>v.id===id);assert.deepEqual([a.x,a.y,a.angle],[b.x,b.y,b.angle]);}
assert.equal(scatterA.height,scatterB.height);
assert.equal(computeCardLayout([{id:'a',aspect:1,selectable:true}],{width:100},{mode:'scatter-stack'}).mode,'column');
