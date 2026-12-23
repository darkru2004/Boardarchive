import E from '../games/fox-in-the-forest-duet/fox-in-the-forest-duet-engine.js';
function runChecks(E){
const rng=seed=>({int(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}});
const report={};for(const mode of ["random/random","erwin/random","random/erwin","erwin/erwin"]){let wins=0,score=0,remaining=0,rounds=0,actions=0;for(let i=0;i<1000;i++){const gameR=rng(i+123),bots=[rng(i+77777),rng(i+99999)],s=E.newGame({rng:gameR});let turns=0;while(!E.isOver(s)){E.assertState(s);const seat=E.currentSeat(s),v=E.viewFor(s,seat);if("hands"in v||"deck"in v||"gifts"in v)throw Error("hidden leak");const m=E.chooseFromView(v,bots[seat],mode.split("/")[seat]==="random").move;E.applyMove(s,m,gameR);if(++turns>300)throw Error("loop");if(turns%7===0)E.assertState(JSON.parse(JSON.stringify(s)))}E.assertState(s);const r=E.result(s);wins+=+r.won;score+=r.score;remaining+=r.remaining;rounds+=r.round;actions+=turns}report[mode]={games:1000,wins,meanScore:score/1000,meanRemaining:remaining/1000,meanRound:rounds/1000,meanActions:actions/1000}}
return report
}
console.log(JSON.stringify(runChecks(E),null,2));
