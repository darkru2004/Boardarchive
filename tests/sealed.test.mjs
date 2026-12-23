import assert from 'node:assert/strict';
import game,{validate,restore,themeFor,artRef,artURL,EXTRA_CASES,initial as makeState,createAdultLock,verifyAdultLock,validAdultLock,isDocumentCard,mountTable,frameHole,recipeRequiresOrder,recipeMatches,taskText} from '../games/sealed/sealed.js';
const initial=game.newGame();
const checked=validate(initial.scenario);
assert.equal(checked.ok,true);assert.equal(checked.states,49);assert.equal(checked.reachedCards,40);assert.equal(checked.dead,0);
for(let n=1;n<=200;n++){let s=game.newGame(),seed=n,steps=0;while(!game.isOver(s)){const ms=game.legalMoves(s);assert(ms.length);seed=(seed*1664525+1013904223)>>>0;assert(game.applyMove(s,ms[seed%ms.length]));assert(++steps<100);}assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s);assert.equal(s.retired.length,35);}
assert.equal(themeFor(initial.scenario),'storybook');assert.equal(themeFor({artTheme:'noir'}),'noir');
assert.equal(artRef(initial.scenario,initial.scenario.cards[2]).group,'key-circle-02');
const data='data:image/png;base64,AAAA';const ctx={artAt:g=>g==='key-circle-02'?[data]:[]};
assert.equal(artURL(ctx,initial.scenario,'key-circle-02'),data);
assert.equal(artURL(ctx,{artTheme:'noir'},'key-circle-02'),null);
console.log('SEALED 200 clears; 49 states; theme isolation OK');

import {webcrypto} from 'node:crypto';
if(!globalThis.crypto?.subtle)Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true});
for(const [i,sc] of EXTRA_CASES.entries()){
 const checked=validate(sc);
 assert.equal(checked.ok,true,JSON.stringify(checked.errors));
 assert.equal(checked.dead,0);assert.equal(checked.reachedCards,[50,61,77][i]);
 assert.equal(checked.recipes,[9,11,13][i]);assert(checked.maxActive<=16);
 for(let seed=1;seed<=200;seed++){
  let x=seed,s=makeState(sc),steps=0;
  while(!game.isOver(s)){
   const ms=game.legalMoves(s);assert(ms.length);
   x=(x*1664525+1013904223)>>>0;
   assert(game.applyMove(s,ms[x%ms.length]));assert(++steps<100);
  }
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))),s);
 }
}
const lock=await createAdultLock('test-92381');
assert(validAdultLock(lock));assert(!JSON.stringify(lock).includes('test-92381'));
assert(await verifyAdultLock(lock,'test-92381'));assert.equal(await verifyAdultLock(lock,'wrong-92381'),false);
assert.equal(await verifyAdultLock(null,'test-92381'),false);
await assert.rejects(()=>createAdultLock('123'));
const second=await createAdultLock('test-92381');assert.notEqual(second.salt,lock.salt);assert.notEqual(second.hash,lock.hash);
console.log('SEALED v0.9: three cases, 600 extra simulated clears, adult lock test passed');

// DOM event contract test: not a pixel-level browser layout test.
const previousDocument=globalThis.document;
try{
 for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
  const dialog={innerHTML:'',open:false,showModal(){this.open=true},close(){this.open=false}};
  const list={scrollTop:0};
  const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(k){return k==='.sl-dialog'?dialog:k==='.sl-cards'?list:null},querySelectorAll(){return []},addEventListener(k,f){this.listeners[k]=f},remove(){}};
  globalThis.document={createElement(){return root}};
  const play=mountTable({replaceChildren(){}},{},sc),click=dataset=>root.listeners.click({target:{closest:()=>({dataset,disabled:false})}});
  assert(root.innerHTML.includes(sc.artTheme==='noir'?'증거 테이블':'탐험 테이블'));
  click({read:sc.cards.find(c=>!play.getState().revealed.includes(c.id)).id});assert.equal(dialog.open,false);
  while(!play.getState().finished){
   const before=play.getState(),move=game.legalMoves(before)[0];assert(move);
   click({board:move.id});click({read:move.id});assert(dialog.open);assert(dialog.innerHTML.includes('sl-reader-body'));click({closeReader:''});assert.deepEqual(play.getState(),before);
   if(move.type==='open')click({act:'open'});else{for(const id of move.inputs)click({board:id});click({act:'combine'});}
   const after=play.getState();assert.equal(after.history.length,before.history.length+1);
   if(sc.cards.some(c=>after.revealed.includes(c.id)&&!after.retired.includes(c.id)&&isDocumentCard(sc,c)))assert(root.innerHTML.includes('sl-doc-thumb'));
  }
  assert.equal(play.getState().revealed.length,sc.cards.length);play.destroy();
 }
}finally{if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;}
console.log('SEALED v0.9.2 UI event contract and read-only enlargement OK');

for(const sc of [game.newGame().scenario,...EXTRA_CASES]){let s=makeState(sc);while(!game.isOver(s)){const move=game.legalMoves(s)[0];if(move.type==='combine'){const before=JSON.stringify(s);assert.equal(game.applyMove(s,{...move,inputs:move.inputs.map(()=>move.id)}),false);assert.equal(JSON.stringify(s),before);}assert(game.applyMove(s,move));}}

// Responsive control contract: DOM mock, not a pixel-level browser measurement.
const docBeforeResponsive=globalThis.document;
try{for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
 const list={scrollTop:0},tabs={scrollLeft:0},work={scrollTop:0,scrollIntoView(){this.jumped=true}},board={scrollIntoView(){this.jumped=true}},dialog={innerHTML:'',open:false,showModal(){this.open=true},close(){this.open=false}};
 const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(k){return ({'.sl-cards':list,'.sl-tabs':tabs,'.sl-table':work,'.sl-board-panel':board,'.sl-dialog':dialog})[k]||null},querySelectorAll(){return []},addEventListener(k,v){this.listeners[k]=v},remove(){}};
 globalThis.document={createElement:()=>root};const play=mountTable({replaceChildren(){}},{},sc),click=d=>root.listeners.click({target:{closest:()=>({dataset:d,disabled:false})}});
 const before=JSON.stringify(play.getState());for(const d of ['large','compact','normal']){list.scrollTop=34;tabs.scrollLeft=21;work.scrollTop=18;click({density:d});assert(root.innerHTML.includes('class="sl-cards" data-density="'+d+'"'));assert.equal(list.scrollTop,34);assert.equal(tabs.scrollLeft,21);assert.equal(work.scrollTop,18);}
 click({jump:'work'});click({jump:'board'});assert(board.jumped&&work.jumped);assert.equal(JSON.stringify(play.getState()),before);
 while(!play.getState().finished){const move=game.legalMoves(play.getState())[0];click({board:move.id});click({read:move.id});assert(dialog.open);click({closeReader:''});if(move.type==='open')click({act:'open'});else{for(const id of move.inputs)click({board:id});click({act:'combine'});}}
 assert.equal(play.getState().revealed.length,sc.cards.length);play.destroy();
}}finally{if(docBeforeResponsive===undefined)delete globalThis.document;else globalThis.document=docBeforeResponsive;}
console.log('SEALED v0.9.3 responsive controls OK');

// v0.9.5 composition contract: synthetic image URIs, not pixel/browser validation.
const compositionDocument=globalThis.document;
try{
 for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
  for(const framed of [true,false]){
   const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(){return null},querySelectorAll(){return []},addEventListener(k,f){this.listeners[k]=f},remove(){}};
   globalThis.document={createElement:()=>root};
   const ctx=framed?{artAt:()=>[data]}:{};
   const play=mountTable({replaceChildren(){}},ctx,sc);
   const click=dataset=>root.listeners.click({target:{closest:()=>({dataset,disabled:false})}});
   const check=()=>{
    assert(root.innerHTML.includes('v0.9.5: 5:7 card canvas'));
    assert(root.innerHTML.includes('data-card-layout class="sl-card'));
    assert(root.innerHTML.includes('class="sl-card-title"'));
    assert(root.innerHTML.includes('class="sl-card-status"'));
    assert(root.innerHTML.includes(framed?'data-frame style=':'data-unframed'));
   };
   check();
   while(!play.getState().finished){
    const move=game.legalMoves(play.getState())[0];assert(move);
    click({board:move.id});check();
    if(move.type==='open')click({act:'open'});
    else{
     for(const id of move.inputs){click({board:id});assert(root.innerHTML.includes('data-filled data-drop='));check();}
     click({act:'combine'});
    }
   }
   assert.equal(play.getState().revealed.length,sc.cards.length);
   play.destroy();
  }
 }
}finally{if(compositionDocument===undefined)delete globalThis.document;else globalThis.document=compositionDocument;}
console.log('SEALED v0.9.5 composition contract: 8 full cases (framed and fallback) passed');

// v0.9.6: opening table has contextual controls and direct read-only access to the first card.
const tableDocument=globalThis.document;
try{
 for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
  const dialog={innerHTML:'',open:false,showModal(){this.open=true},close(){this.open=false}};
  const work={scrollTop:0,scrollIntoView(){this.jumped=true}};
  const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(k){return ({'.sl-dialog':dialog,'.sl-table':work})[k]||null},querySelectorAll(){return []},addEventListener(k,v){this.listeners[k]=v},remove(){}};
  globalThis.document={createElement:()=>root};
  const play=mountTable({replaceChildren(){}},{},sc);
  const click=dataset=>root.listeners.click({target:{closest:()=>({dataset,disabled:false})}});
  assert(root.innerHTML.includes('v0.9.6: the table is a play surface'));
  assert(root.innerHTML.includes('class="sl-case-name"'));
  assert(root.innerHTML.includes('class="sl-panel sl-table" data-idle'));
  const before=JSON.stringify(play.getState());
  if(sc.start.length===1){
   assert(root.innerHTML.includes('data-single="true"'));
   assert(root.innerHTML.includes('data-read="'+sc.start[0]+'">열람'));
   click({read:sc.start[0]});assert(dialog.open);click({closeReader:''});
  }
  click({jump:'work'});assert(root.innerHTML.includes('data-show-idle'));assert(work.jumped);
  click({board:sc.start[0]});assert(!root.innerHTML.includes('class="sl-panel sl-table" data-idle'));
  assert.equal(JSON.stringify(play.getState()),before);
  play.destroy();
 }
}finally{if(tableDocument===undefined)delete globalThis.document;else globalThis.document=tableDocument;}
console.log('SEALED v0.9.6 contextual workspace and initial reader contract OK');

// NOIR location aperture is scoped to framed place cards with actual images, not puzzle art.
const apertureDocument=globalThis.document;
try{
 const sc=EXTRA_CASES.find(x=>themeFor(x)==='noir');
 const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(){return null},querySelectorAll(){return []},addEventListener(k,v){this.listeners[k]=v},remove(){}};
 globalThis.document={createElement:()=>root};
 const play=mountTable({replaceChildren(){}},{artAt:()=>[data]},sc);
 assert(root.innerHTML.includes('v0.9.7: NOIR place-frame aperture'));
 assert(root.innerHTML.includes('[data-kind=place]>.sl-visual>img'));
 assert(root.innerHTML.includes('clip-path:var(--sl-window-mask,polygon(5.4% 0%'));
 assert(root.innerHTML.includes('data-kind="place"'));
 assert(root.innerHTML.includes('object-fit:cover'));
 play.destroy();
}finally{if(apertureDocument===undefined)delete globalThis.document;else globalThis.document=apertureDocument;}
console.log('SEALED v0.9.7 scoped aperture contract OK');

// v0.9.8: transparent aperture must be separate from outer transparency.
const syntheticAlpha=new Uint8Array(100*140).fill(255);
for(let y=20;y<80;y++)for(let x=10;x<90;x++)syntheticAlpha[y*100+x]=0;
assert(frameHole(syntheticAlpha,100,140));
assert.equal(frameHole(new Uint8Array(100*140),100,140),null);
assert.equal(frameHole(new Uint8Array(100*140).fill(255),100,140),null);
console.log('SEALED v0.9.8 transparent aperture detection OK');

// v0.9.9: actual player inputs, not just the canonical answer.
function permutations(xs){return xs.length<2?[xs]:xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>j!==i)).map(p=>[x,...p]));}
let unordered=0,ordered=0,checkedPermutations=0;
for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
 let s=makeState(sc);
 while(!game.isOver(s)){
  const m=game.legalMoves(s)[0];
  if(m.type==='combine'){
   const r=sc.recipes.find(x=>x.target===m.id),strict=recipeRequiresOrder(sc,r);
   if(r.inputs.length>1){if(strict)ordered++;else unordered++;}
   for(const inputs of permutations(m.inputs)){
    const candidate=JSON.parse(JSON.stringify(s)),same=inputs.every((x,i)=>x===m.inputs[i]),expected=!strict||same;
    assert.equal(game.applyMove(candidate,{...m,inputs}),expected,sc.id+'/'+m.id);
    if(expected)assert.deepEqual(restore(JSON.parse(JSON.stringify(candidate))),candidate);
    checkedPermutations++;
   }
   if(m.inputs.length>1){
    const duplicate=JSON.parse(JSON.stringify(s));
    assert.equal(game.applyMove(duplicate,{...m,inputs:m.inputs.map(()=>m.inputs[0])}),false);
   }
  }
  assert(game.applyMove(s,m));
 }
}
assert.equal(unordered,25);assert.equal(ordered,9);
console.log('SEALED v0.9.9 unordered/ordered evidence:',unordered,ordered,'permutations:',checkedPermutations);
// Reader actions are explicit: reading itself still does not mutate game state.
const auditDoc=globalThis.document;
try{for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
 const dialog={innerHTML:'',open:false,showModal(){this.open=true},close(){this.open=false}};
 const root={dataset:{},style:{setProperty(){}},innerHTML:'',listeners:{},querySelector(k){return k==='.sl-dialog'?dialog:null},querySelectorAll(){return []},addEventListener(k,v){this.listeners[k]=v},remove(){}};
 globalThis.document={createElement:()=>root};
 const play=mountTable({replaceChildren(){}},{},sc);
 const click=d=>root.listeners.click({target:{closest:()=>({dataset:d,disabled:false})}});
 let before=play.getState(),id=sc.start[0];
 click({act:'read-mode'});click({board:id});assert(dialog.open);assert(dialog.innerHTML.includes('data-reader-open="'+id+'"'));assert.deepEqual(play.getState(),before);
 click({readerOpen:id});assert(!dialog.open);assert.equal(play.getState().history.length,before.history.length+1);
 click({act:'read-mode'});
 while(!play.getState().finished){
  const m=game.legalMoves(play.getState())[0];
  if(m.type==='open'){click({read:m.id});click({readerOpen:m.id});}
  else{click({read:m.id});assert(dialog.innerHTML.includes('data-reader-select="'+m.id+'"'));click({readerSelect:m.id});const r=sc.recipes.find(x=>x.target===m.id);for(const id of (recipeRequiresOrder(sc,r)?m.inputs:[...m.inputs].reverse())){click({read:id});click({readerSelect:id});}click({act:'combine'});}
 }
 assert(root.innerHTML.includes('class="sl-end"'));assert(root.innerHTML.includes('sl-reader-body'));play.destroy();
}}finally{if(auditDoc===undefined)delete globalThis.document;else globalThis.document=auditDoc;}
console.log('SEALED v0.9.9 explicit reader actions: 4 full cases passed');

// Wrong evidence and duplicate inputs must remain rejected after accepting unordered comparisons.
let rejectedSubstitutions=0;
for(const sc of [game.newGame().scenario,...EXTRA_CASES]){
 let s=makeState(sc);
 while(!game.isOver(s)){
  const m=game.legalMoves(s)[0];
  if(m.type==='combine'){
   const r=sc.recipes.find(x=>x.target===m.id);
   for(const bad of sc.cards.map(c=>c.id).filter(id=>!m.inputs.includes(id)&&id!==m.id)){
    for(let i=0;i<m.inputs.length;i++){
     const inputs=[...m.inputs];inputs[i]=bad;
     assert.equal(recipeMatches(sc,r,m.id,inputs),false);
     const candidate=JSON.parse(JSON.stringify(s));assert.equal(game.applyMove(candidate,{...m,inputs}),false);assert.deepEqual(candidate,s);rejectedSubstitutions++;
    }
   }
  }
  assert(game.applyMove(s,m));
 }
}
console.log('SEALED v0.9.9 wrong-evidence substitutions rejected:',rejectedSubstitutions);
