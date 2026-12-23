import core from '../games/draftosaurus/draftosaurus-rules.js';
import ai from '../games/draftosaurus/draftosaurus-ai.js';
import * as pres from '../games/draftosaurus/draftosaurus-presentation.js';
import {tokenModel} from '../sdk/core/token-model.js';
import {makeStatic,topFace} from '../sdk/core/dice.js';
import {BoardSpace} from '../sdk/core/board-space.js';
const run=(core,ai,pres,tokenModel,dice,BoardSpace,perCase=12)=>{
 const fail=(v,msg)=>{if(!v)throw Error(msg)};
 let games=0,actions=0,tokenChecks=0,privacyChecks=0,dieChecks=0;
 const defs=tokenModel.definitions(core.types.map(type=>({type,kind:'miniature',label:type,size:30,fallback:{shape:'pawn',color:'#666666',glyph:'D'}})));
 const modes=[];for(const side of ['summer','winter'])for(const marinaSide of [null,'fork','straight'])for(const aerialSide of [null,'a','b'])modes.push({side,marina:!!marinaSide,aerial:!!aerialSide,marinaSide:marinaSide||'fork',aerialSide:aerialSide||'a'});
 const levels=['easy','normal','hard','expert'];
 for(let n=2;n<=5;n++)for(const mode of modes)for(let i=0;i<perCase;i++){
  let s=core.newGame({count:n,seed:i+100,...mode});fail(core.invariant(s),'initial conservation');let steps=0;
  while(s.phase!=='done'){
   const turn=s.turn;
   for(let p=0;p<n&&s.turn===turn;p++){
    if(s.pending[p])continue;
    const v=core.viewFor(s,p);fail(!('bag' in v)&&!('pending' in v)&&!('rng' in v),'private fields');
    const str=JSON.stringify(v);for(let q=0;q<n;q++)if(q!==p){for(const id of s.hands[q])fail(!str.includes(JSON.stringify(id)),'other hand leak');for(const id of s.parks[q].eggs.filter(Boolean))fail(!str.includes(JSON.stringify(id)),'egg leak')}
    privacyChecks++;
    tokenModel.normalize(pres.tokenSnapshot(v,p,p,s.revision,true),defs);tokenChecks++;
    if(i===0){for(let q=0;q<n;q++)if(q!==p){const rival=pres.tokenSnapshot(v,p,q,s.revision,false);tokenModel.normalize(rival,defs);fail(!rival.tokens.some(x=>x.interactive||v.hand.includes(x.id)),'rival snapshot');tokenChecks++}const spec=pres.diceSpec(v)[0];const d=dice.makeStatic(spec);fail(d.labels[dice.topFace(d)]===spec.result,'die face');dieChecks++;}
    const a=ai.choose(v,p,levels[(p+i)%4]);fail(!!a,'empty options '+JSON.stringify({n,mode,phase:s.phase,turn,p}));
    fail(!core.submit(s,p,a,turn-1),'stale accepted');
    fail(!core.submit(s,p,{...a,moves:'invalid'},turn),'malformed accepted');
    fail(core.submit(s,p,a,turn),'legal reject');
    if(s.turn===turn)fail(!core.submit(s,p,a,turn),'duplicate accepted');
    fail(core.invariant(s),'conservation');actions++;
   }
   fail(s.turn!==turn,'deadlock');fail(++steps<=16,'runaway');s=JSON.parse(JSON.stringify(s));
  }
  fail(s.parks.every(x=>x.placed===(mode.marina?14:12)),'wrong placements');fail(core.result(s).winners.length>0,'no winner');
  for(let p=0;p<n;p++){const v=core.viewFor(s,p);tokenModel.normalize(pres.tokenSnapshot(v,p,p,s.revision,false),defs);tokenChecks++}games++;
 }
 const a=core.newGame({count:4,seed:42}),b=core.newGame({count:4,seed:42});fail(JSON.stringify(a)===JSON.stringify(b),'setup nondeterminism');
 let s=core.newGame({count:2,seed:42});Object.assign(s.parks[0].areas,{same:['0:0','0:1'],different:['1:0','2:0','3:0'],trio:['4:0','4:1','5:0'],love:['1:1','1:2'],king:['0:2'],solitary:['5:1'],river:['2:1']});
 const x=core.score(s,0).detail;fail(x.same===5&&x.different===6&&x.trio===7&&x.love===5&&x.king===8&&x.solitary===0&&x.river===1,'summer score fixture');
 s=core.newGame({count:3,side:'winter',seed:8});Object.assign(s.parks[0].areas,{alternate:['0:0','1:0','0:1'],bridgeL:['2:0','2:1','0:2'],bridgeR:['2:2','0:3'],pyramid:['0:4','1:1','2:3','3:0','4:0','5:0'],lookout:['1:2'],river:[]});s.parks[2].areas.river=['1:3','1:4'];const w=core.score(s,0).detail;fail(w.alternate===9&&w.bridgeL===13&&w.bridgeR===1&&w.pyramid===22&&w.lookout===4,'winter score fixture');
 for(const width of [360,412,800,1920]){const camera=BoardSpace.createCamera({width:360,height:430,viewportWidth:width,viewportHeight:520,padding:3});const p=camera.worldToScreen(151,273),r=camera.screenToWorld(p.x,p.y);fail(Math.abs(r.x-151)<1e-8&&Math.abs(r.y-273)<1e-8,'camera projection');}
 return {games,actions,tokenChecks,privacyChecks,dieChecks,modeCombinations:modes.length,playerModeCombinations:modes.length*4,scoreFixtures:2,cameraFixtures:4};
};
console.log(JSON.stringify(run(core,ai,pres,tokenModel,{makeStatic,topFace},BoardSpace,Number(process.env.DRAFT_GAMES_PER_CASE||12)),null,2));
