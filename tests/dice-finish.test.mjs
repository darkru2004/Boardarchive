import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PROFILES} from '../sdk/core/theme-master.js';
import {resolveDiceFinish,applyDiceFinish,qwixxSpecs,flashSpecs} from '../sdk/src/dice-presenter.js';
import {makeDiceImpactV4} from '../sdk/src/dice-fx.js';
const v4=id=>({mode:'v4',components:{dice:{owner:'v4',themeId:id}}});
const v2=id=>({mode:'v2',components:{dice:{enabled:true,themeId:id}}});
test('one theme owner, preserve semantic dice and game tray art',()=>{
 for(const [id,profile] of Object.entries(PROFILES)){
  const finish=resolveDiceFinish({themeMaster:v4(id),design:v2('classic')});
  assert.deepEqual(finish,{surface:profile.dice.tray,material:profile.dice.material});
  const src=[...qwixxSpecs([1,2,3,4,5,6]),...flashSpecs([6,8])],before=structuredClone(src);
  assert.deepEqual(applyDiceFinish(src,finish),src.map(s=>({...s,material:profile.dice.material})));
  assert.deepEqual(src,before);
  assert.equal(resolveDiceFinish({themeMaster:v4(id)},{surface:'felt'}).surface,'felt');
 }
 assert.deepEqual(resolveDiceFinish({design:v2('classic')}),{surface:PROFILES.classic.dice.tray,material:PROFILES.classic.dice.material});
 assert.deepEqual(resolveDiceFinish({themeMaster:{mode:'legacy',components:{dice:{owner:'legacy'}}},design:v2('classic')}),{surface:'felt',material:null});
 assert.deepEqual(resolveDiceFinish({themeMaster:v4('unknown')},{surface:'leather'}),{surface:'leather',material:null});
 assert.deepEqual(resolveDiceFinish(),{surface:'felt',material:null});
});
test('material-aware shared sound uses existing slots and bounded gain, respects mute and burst cap',()=>{
 let now=0,kind='resin',tray='felt',sounds=[],muted=false;
 const fx={on:true,sfx:(id,options)=>{if(!muted)sounds.push({id,...options})}};
 const impact=makeDiceImpactV4({fx,clock:()=>now,material:()=>kind,surface:()=>tray});
 const e={kind:'die',id:0,strength:3};
 impact(e);assert.equal(sounds[0].id,'dice.clack');const resin=sounds[0];
 impact(e);assert.equal(sounds.length,1);
 now=101;kind='metal';impact(e);assert(sounds[1].pitch>resin.pitch);assert(sounds[1].gain>resin.gain);
 now=202;kind='wood';impact(e);assert(sounds[2].pitch<resin.pitch);assert(sounds[2].gain<resin.gain);
 now=303;for(let id=0;id<12;id++)impact({...e,id});assert.equal(sounds.length,7);
 now=404;fx.on=false;impact(e);assert.equal(sounds.length,8,'motion off does not mute independent audio');
 now=505;muted=true;impact(e);assert.equal(sounds.length,8);muted=false;
 fx.on=true;now=606;kind='invalid';tray='wood';impact({kind:'floor',id:1,strength:100});assert.equal(sounds.at(-1).id,'dice.floor');
 now=707;impact({kind:'wall',id:1,strength:2});assert.equal(sounds.at(-1).id,'dice.wall');
 now=808;impact({kind:'settle',id:1,strength:2});assert.equal(sounds.at(-1).id,'dice.settle');
 for(const s of sounds){assert(s.pitch>=.65&&s.pitch<=1.45);assert(s.gain>=0&&s.gain<=.92)}
});
