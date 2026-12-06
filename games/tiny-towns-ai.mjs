// Draft spatial AI: public information and own monument only. No access to opponents' private cards.
import { CARDS } from "./tiny-towns-data.mjs";
import { orientations,matchesResource } from "./tiny-towns-geometry.mjs";
import { constructionChoices,applyConstruction,applyIncoming } from "./tiny-towns-effects.mjs";
import { draftLegalMoves } from "./tiny-towns-turns.mjs";
const byId=new Map(CARDS.map(c=>[c.id,c]));
const layouts=new Map();
function shapes(c){
 if(!layouts.has(c.id)){const list=[];for(const shape of orientations(c.pattern)){const w=1+Math.max(...shape.map(p=>p.x)),h=1+Math.max(...shape.map(p=>p.y));for(let y=0;y<=4-h;y++)for(let x=0;x<=4-w;x++)list.push(shape.map(p=>({index:(y+p.y)*4+x+p.x,r:p.r})));}layouts.set(c.id,list);}return layouts.get(c.id);
}
function potential(b,c){
 let best=0;for(const shape of shapes(c)){let filled=0,ok=true;for(const p of shape){const v=b[p.index];if(v===null)continue;if(matchesResource(v,p.r)||v?.buildingId==="trading-post")filled++;else {ok=false;break;}}if(ok&&filled)best=Math.max(best,(filled/shape.length)**2*(filled===shape.length?2.8:1));}return best;
}
export function draftBotChoose(s,traits={},rng=Math.random){
 const moves=draftLegalMoves(s);if(!moves.length)throw Error("No legal move");if(moves.length===1)return {move:moves[0],reason:"only legal action"};
 const t=s.towns[s.seat],b=t.board,publicCards=s.cardIds.map(id=>byId.get(id)),cards=t.monument&&!t.monumentBuilt?[...publicCards,byId.get(t.monument)]:publicCards;
 const skill=Math.max(0,Math.min(1,Number(traits.skill??.65)||0)),planning=Math.max(0,Math.min(1,Number(traits.planning??.6)||0)),bold=Math.max(0,Math.min(1,Number(traits.risk??.5)||0));
 const memo=new Map();
 function value(board){const key=JSON.stringify(board);if(memo.has(key))return memo.get(key);const empty=board.filter(c=>c===null).length,buildings=board.filter(c=>c?.buildingId).length;let score=empty*.55+buildings*1.3;
 const housing=board.filter(c=>byId.get(c?.buildingId)?.type==="housing").length,food=board.filter(c=>byId.get(c?.buildingId)?.type==="food").length;
 score+=Math.min(housing,food*4)*.9-Math.max(0,housing-food*4)*.3;
 const prospects=cards.map(c=>potential(board,c)).sort((a,b)=>b-a);score+=(prospects[0]??0)*(2+planning)+(prospects[1]??0)*.6;
 if(!empty&&prospects[0]<2.8)score-=4;
 memo.set(key,score);return score;}
 const place=(resource,index)=>{const n=b.slice();n[index]=resource;return value(n);};
 function bestResource(resource){let best=-1000;for(let i=0;i<16;i++)if(b[i]===null)best=Math.max(best,place(resource,i));return best;}
 const rated=moves.map(move=>{let v=0;if(move.tiny)return {move,v:value(b)+(move.kind==="build"?2:.1)+(rng()-.5)*(1-skill)};
 switch(move.kind){
 case "name":v=bestResource(move.resource??s.deck.face[move.slot]);break;
 case "place":v=place(move.resource,move.index);break;
 case "build":v=value(applyConstruction(b,move))+1.3+(move.cardId===t.monument?bold*.9:0);break;
 case "end":v=value(b)-.35;break;
 case "choose-monument":v=-byId.get(move.cardId).pattern.replace(/[./]/g,"").length*.4+bold*.3;break;
 case "event-place":v=place(move.resource,move.index);break;
 case "event-build":case "event-replace":{const n=b.slice();n[move.index]={buildingId:move.cardId};v=value(n)+.6;break;}
 case "watch-build":v=value(b)+2;break;
 case "watch-decline":v=value(b)-2;break;
 case "watch-end":v=value(b)-.35;break;
 case "event-remove":{const n=b.slice();n[move.index]=null;v=value(n)+.5;break;}
 case "cavern":case "skip-resource":case "event-done":v=value(b)-(move.kind==="cavern"?1.5:.6);break;
 case "warehouse-swap":case "warehouse-store":case "depot-use":v=value(applyIncoming(b,s.named,move));break;
 default:v=value(b);
 }
 return {move,v:v+(rng()-.5)*(1-skill)*3};});
 rated.sort((a,b)=>b.v-a.v);return {move:rated[0].move,reason:"spatial fit, open squares and food balance"};
}
