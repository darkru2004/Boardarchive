// Board Archive SDK adapter. Base and official solo share immutable pure rules.
// Prototype data remains isolated pending official tile-by-tile topology audit.
import {newGame as baseNew,legalMoves as baseMoves,applyMove as baseApply} from '../prototypes/carcassonne/engine.mjs';
import {newSolo,soloMoves,soloApply,soloResult} from '../prototypes/carcassonne/solo.mjs';
import {chooseCharacterMove} from '../prototypes/carcassonne/strategy.mjs';
import {mountCarcassonne} from '../prototypes/carcassonne/mount.js';
const isSolo=s=>s.mode==='solo';
const next=rng=>()=>rng.next();
// Multiplayer: the host alone holds future tile order and RNG.
export function viewFor(s,seat){
 if(s.setup)return {setup:true,humanSeat:seat};
 if(isSolo(s))throw Error('Solo is not a network mode');
 const v=JSON.parse(JSON.stringify(s));v.deck=Array(s.deck.length).fill(null);if(v.messages)v.messages.stack=Array(s.messages.stack.length).fill(null);v.humanSeat=seat;return v;
}
export function remoteMoveOK(s,seat,m){
 return !!s&&!s.setup&&!isSolo(s)&&s.phase!=='over'&&s.seat===seat&&!!m&&typeof m==='object'&&baseMoves(s).some(q=>q.type===m.type&&q.k===m.k&&q.r===m.r&&q.g===m.g);
}
const game={
 viewFor,
 meta:{id:'carcassonne',name:'카르카손',version:'0.1.0',players:{min:1,max:5},minutes:35,autosave:{schema:1},net:{guests:1,multiGuests:3}},
 newGame({players,options={},rng}){const s=players.length===1?newSolo({rng:next(rng),meeples:options.meeples??4}):baseNew({players:players.length,rng:next(rng),farmers:options.farmers!==false,abbot:options.abbot===true,messages:options.messages===true,largeMeeple:false});s.v=1;s.characterIds=players.map(p=>p.characterId??null);return s;},
 currentSeat:s=>isSolo(s)?0:s.seat,
 isOver:s=>s.phase==='over',
 legalMoves:s=>isSolo(s)?soloMoves(s):baseMoves(s),
 applyMove(s,m){const n=isSolo(s)?soloApply(s,m):baseApply(s,m);Object.assign(s,n);},
 botChoose(s,traits,rng){const move=isSolo(s)?rng.pick(soloMoves(s)):chooseCharacterMove(s,{id:s.characterIds?.[s.seat],traits},next(rng));return {move,reason:'bounded-topology'};},
 result(s){if(isSolo(s)){const score=soloResult(s);return {ranking:[{seat:0,rank:1,score}],summary:'공식 솔로 '+score+'점',detail:{mode:'solo',scores:s.scores.slice(),turn:s.turn,endReason:s.endReason}};}
 const ranking=s.scores.map((score,seat)=>({seat,score,rank:1+s.scores.filter(n=>n>score).length})).sort((a,b)=>a.rank-b.rank||a.seat-b.seat);
 return {ranking,summary:'최고 '+ranking[0].score+'점',detail:{mode:'base',turn:s.turn,discard:s.discard.length}};},
 mount(container,ctx){return mountCarcassonne(container,ctx,game);}
};
export default game;
