// UNO family module adapters. Do not register until all family modes are ready.
import {CARDS as CLASSIC} from './uno.js';
import {CLASSIC_PACKS,ALL_WILD,NO_MERCY,MERCY_EXPANSION,SPIN,GOLF} from './uno-family-decks.js';
import {createClassicFamily} from './uno-classic-family-rules.js';
import {newAllWild,allWildMoves,applyAllWild,chooseAllWild,allWildView,allWildResult,checkAllWild} from './uno-all-wild-rules.js';
import {newMercy,mercyMoves,applyMercy,chooseMercy,mercyView,mercyResult,checkMercy} from './uno-no-mercy-rules.js';
import {newSpin,spinMoves,applySpin,chooseSpin,spinView,spinResult,checkSpin,resolveSpinRace} from './uno-spin-rules.js';
import {newGolf,golfMoves,applyGolf,chooseGolf,golfView,golfResult,checkGolf} from './uno-golf-rules.js';
import {mountFamily} from '../src/uno-family-ui.js';
const classic=createClassicFamily(CLASSIC);
const config={
 classic:{id:'uno-expansion',name:'우노 확장팩',max:10,minutes:15,definitions:[...CLASSIC,...Object.values(CLASSIC_PACKS).flat()],init:classic.newGame,moves:classic.legalMoves,apply:classic.applyMove,choose:classic.botChoose,view:classic.viewFor,result:classic.result,check:classic.check,
 text:'기본 우노의 색상·숫자·기호 일치 규칙에 선택한 확장을 추가합니다. 스택은 공격 누적, 리버스는 방향 전환과 반격, 스왑은 손패 교환, 스피드는 연속 카드 제출, 빌리 아일리시는 색상 전달·챌린지·공개, 디펜스는 공격 방어입니다. 내 손패가 한 장이 되면 UNO를 선언하세요. 스택 포함 신규 게임은 최대 6인, 300행동 제한(하우스룰): 진행 중인 공격 정산 후 손패 수, 손패 점수, 진행 방향 순으로 순위를 정합니다.'},
 'all-wild':{id:'uno-all-wild',name:'우노 올 와일드',max:10,minutes:10,definitions:ALL_WILD,init:newAllWild,moves:allWildMoves,apply:applyAllWild,choose:chooseAllWild,view:allWildView,result:allWildResult,check:checkAllWild,
 text:'모든 카드가 와일드라 색상과 숫자를 맞출 필요가 없습니다. 스킵, 리버스, +2, +4, 지정 공격, 손패 교환을 사용하세요. 한 장 남으면 UNO를 선언하고, 손패를 먼저 비우면 이깁니다.'},
 mercy:{id:'uno-no-mercy',name:'우노 데스매치',max:6,minutes:20,definitions:[...NO_MERCY,...MERCY_EXPANSION],init:newMercy,moves:mercyMoves,apply:applyMercy,choose:chooseMercy,view:mercyView,result:mercyResult,check:checkMercy,
 text:'낼 카드가 없으면 낼 수 있는 카드를 뽑을 때까지 뽑습니다. 공격은 직전 카드 이상의 수량으로 누적합니다. 손패 25장 이상이면 탈락하며 마지막 생존자 또는 손패를 먼저 비운 사람이 이깁니다. 7은 손패 교환, 0은 손패 순환. 확장에서는 시작할 때 생존 또는 공격 코인을 선택하고 한 번만 사용합니다.'},
 spin:{id:'uno-spin',name:'우노 스핀',max:10,minutes:30,definitions:SPIN,init:newSpin,moves:spinMoves,apply:applySpin,choose:chooseSpin,view:spinView,result:spinResult,check:checkSpin,
 text:'스핀 표시가 있는 숫자 카드를 내면 다음 플레이어가 자신의 차례 대신 룰렛을 돌립니다. 룰렛은 카드 버리기, 색상까지 뽑기, 손패 교환, 손패 공개, 숫자 대결, UNO SPIN 외치기 중 하나입니다. 정식 게임은 라운드 점수 500점에 먼저 도달하면 승리합니다.'},
 golf:{id:'uno-golf',name:'우노 골프',max:8,minutes:25,definitions:GOLF,init:newGolf,moves:golfMoves,apply:applyGolf,choose:chooseGolf,view:golfView,result:golfResult,check:checkGolf,
 text:'6장의 카드를 2×3으로 놓습니다. 뽑은 카드를 격자의 카드와 교체하거나 버리고 뒷면 카드 하나를 뒤집습니다. 버림 더미에서 가져온 카드는 반드시 교체해야 합니다. 세로로 색상 또는 숫자가 같은 두 장은 제거할 수 있습니다. +2 공격은 상대에게 새 열을 추가합니다. 누군가 모든 카드를 공개하면 라운드가 끝나고, 9라운드의 총점이 가장 낮으면 승리합니다.'}
};
export function createFamilyGame(kind){
 const c=config[kind];if(!c)throw Error('Unknown UNO family variant');
 const raceMove={t:'raceResolve'};
 const game={
  meta:{id:c.id,name:c.name,version:'0.1.0',compatVersion:1,players:{min:2,max:c.max},minutes:c.minutes,campaign:null,autosave:{schema:1},net:{guests:1,multiGuests:3}},
  rulesText:c.text,
  newGame({players,rng,options={}}){
   const opts=kind==='classic'&&options.packs===undefined?{...options,packs:players.length<=6?['stack']:['reverse']}:options;
   const s=c.init({players,rng,...opts});s.family=kind;s.rev=0;return s;
  },
  currentSeat:s=>s.turn,isOver:s=>s.phase==='over',
  legalMoves(s){return kind==='spin'&&s.phase==='race'?[raceMove]:c.moves(s);},
  applyMove(s,m,rng){
   if(kind==='spin'&&s.phase==='race'){
    if(m?.t!=='raceResolve'||Object.keys(m).length!==1)throw Error('Invalid race simulation action');
    // Bot-only runner model. Interactive host resolves actual seat claims.
    resolveSpinRace(s,rng.pick(Array.from({length:s.n},(_,i)=>i)));return;
   }
   c.apply(s,m,rng);
  },
  botChoose(s,traits,rng,info){return kind==='spin'&&s.phase==='race'?{move:raceMove,reason:'race-simulation'}:c.choose(s,traits,rng,info);},
  viewFor:c.view,result:c.result,
  resolveRace:kind==='spin'?resolveSpinRace:undefined,
  _t:{check:c.check,definitions:c.definitions},
  mount(container,ctx){return mountFamily(game,container,ctx,{kind,definitions:c.definitions});}
 };
 return game;
}
