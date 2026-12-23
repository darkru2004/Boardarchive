import {scenarioById} from "./for-northwood-scenarios.js";
// For Northwood: introductory and full random setup, 24 abilities; user-provided official FAQ.
// https://www.rulespal.com/for-northwood/rulebook
// https://en.doc.boardgamearena.com/Gamehelpfornorthwood
// Rules encoded as independent mechanics, no original art or card wording.
const STARS = [4,3,2,1,1,2,3,4];
const SUITS = ["claws","flowers","eyes","leaves"];
const RANKS = ["jack","queen","king","prince","lady","baron"];
const DECK = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31];
const roster = SUITS.flatMap((suit,i)=>RANKS.map((rank,j)=>({id:suit+"-"+rank,suit:i,rank,slot:i*6+j+1})));
function suit(c){return c>=32?roster[c-32].suit:Math.floor(c/8)}
function cardSuit(s,c){return c>=32&&s.scenario==="fall-4"&&s.current!==null?trump(s):suit(c)}
function charCard(id){return 32+character(id).slot-1}
function cardCharacter(c){return roster[c-32]?.id}

function value(c){return c>=32?0:c%8+1}

function character(id){const c=roster.find(x=>x.id===id);if(!c)throw Error("Unknown character "+id);return c}

function random(rng){return typeof rng==="function"?rng():rng.next()}
function shuffle(list,rng){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random(rng)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function draw(s,n){while(n-->0&&s.deck.length)s.hand.push(s.deck.pop())}

function remove(a,c){const i=a.indexOf(c);if(i<0)throw Error("Missing card");return a.splice(i,1)[0]}

function deal(s,rng){if(s.scenario==="spring-3")s.allies=[];const stored=s.scenario==="winter-3"&&s.visits>0?s.storage.slice():null;const market=s.scenario==="spring-1"?s.fiefs.filter(f=>f.status!=="hostile").map(f=>f.id):[];const available=[...DECK,...(s.wildIds||[])].filter(c=>!stored?.includes(c)&&!s.photos?.includes(c)&&!s.den?.includes(c)&&!market.includes(c));s.deck=shuffle(available,rng);s.hand=stored||[];s.storage=[];s.reverse=false;s.discard=[];s.scored=[];s.statement=null;s.response=null;s.pending=null;s.peek=[];s.afterResponse=null;s.current=null;s.used=s.allies.map(()=>false);s.subs=s.allies.map(()=>null);s.extraSubs=s.allies.map(()=>null);s.dialogueChars=[];s.queuedAbility=null;s.phase="choose";if(!stored)draw(s,s.scenario==="summer-1"?10:s.scenario==="spring-4"?6:8);if(s.scenario==="spring-4"){s.dialogueChars=s.allies.map(charCard);s.hand.push(...s.dialogueChars)}}

const SUPPORTED_SCENARIOS=["summer-1","summer-2","summer-3","summer-4","fall-1","fall-2","fall-3","fall-4","winter-1","winter-2","winter-3","winter-4","spring-1","spring-2","spring-3","spring-4"];
function fromCode(code){return SUITS["CFEL".indexOf(code[1])]+"-"+RANKS["JQKPLB".indexOf(code[0])]}
function newGame({options={},rng}){if(typeof rng!=="function"&&typeof rng?.next!=="function")throw Error("rng required");const full=options.mode==="full";const groups=SUITS.map((_,i)=>shuffle(roster.filter(c=>c.suit===i).map(c=>c.id),rng));let allies=full?groups.map(g=>g[0]):SUITS.map(x=>x+"-jack");let rulers=shuffle(full?groups.flatMap(g=>g.slice(1,3)):roster.filter(c=>["queen","king"].includes(c.rank)).map(c=>c.id),rng);const scenario=SUPPORTED_SCENARIOS.includes(options.scenario)?options.scenario:null;const challenge=!!options.challenge;const cfg=scenarioById(scenario);if(cfg&&Array.isArray(cfg.allies)&&!["fall-3","spring-1"].includes(scenario)){allies=(challenge&&cfg.challengeAllies?cfg.challengeAllies:cfg.allies).map(fromCode);const type=challenge&&cfg.challengeRulers?cfg.challengeRulers:cfg.rulers;if(type==="queens-kings"||type==="choose-jacks-kings-order"){const ranks=type==="queens-kings"?["queen","king"]:["jack","king"];rulers=shuffle(roster.filter(c=>ranks.includes(c.rank)&&!allies.includes(c.id)).map(c=>c.id),rng)}else{const counts=typeof type==="object"?[type.C,type.F,type.E,type.L]:[2,2,2,2];rulers=shuffle(SUITS.flatMap((_,i)=>shuffle(roster.filter(c=>c.suit===i&&!allies.includes(c.id)).map(c=>c.id),rng).slice(0,counts[i])),rng)}}let reserve=[];if(scenario==="fall-2"){reserve=shuffle(roster.filter(c=>c.suit!==3).map(c=>c.id),rng);allies=reserve.splice(0,4);rulers=Array(8).fill("leaves-king")}
if(scenario==="fall-3"){allies=cfg.allies.map(fromCode);rulers=shuffle(roster.filter(c=>c.suit<2&&!allies.includes(c.id)).map(c=>c.id),rng)}
if(scenario==="winter-2"){rulers=Array(8).fill(null);rulers[0]="flowers-queen";rulers[7]="eyes-jack";allies=[]}
if(scenario==="winter-4"){allies=[];rulers=shuffle(groups.flatMap(g=>g.slice(0,2)),rng);reserve=roster.filter(c=>!rulers.includes(c.id)).map(c=>c.id)}
if(scenario==="spring-2"){allies=["flowers-lady"];rulers=Array(8).fill(null)}
if(scenario==="fall-4"){reserve=challenge?[]:["claws-lady","flowers-lady"]}
if(scenario==="spring-1"){allies=cfg.allies.map(fromCode);rulers=shuffle(SUITS.flatMap((_,i)=>shuffle(DECK.filter(c=>suit(c)===i),rng).slice(0,2)),rng)}
if(scenario==="spring-3"){allies=[];rulers=shuffle(groups.flatMap(g=>g.slice(0,2)),rng)}
if(scenario==="spring-4"){allies=[];rulers=Array(8).fill(null)}
const s={phase:"choose",mode:scenario?"scenario":full?"full":"intro",scenario,challenge,storage:[],reverse:false,reserve,den:[],wildIds:scenario==="fall-4"?SUITS.map(x=>charCard(x+"-jack")):[],dialogueChars:[],deliveries:0,photos:[],completion:[],failedCondition:false,difficulty:scenario?16:[16,18,20].includes(Number(options.difficulty))?Number(options.difficulty):16,allies,fiefs:rulers.map((id,i)=>({id,target:i,stars:STARS[i],status:"neutral",spent:false})),visits:0,stars:0,last:null};deal(s,rng);if(["spring-2","spring-4"].includes(scenario))s.phase="choose-allies";if(scenario==="spring-3"&&!challenge)s.phase="choose-den";if(scenario==="winter-2"){s.phase="choose-rulers";s.arrangeIndex=1}if(scenario==="fall-1"&&!challenge){s.phase="arrange";s.arrangeIndex=0}return s}

function active(s,i){return s.extraSubs?.[i]|| (s.subs[i]==null?s.allies[i]:s.fiefs[s.subs[i]].id)}

function trump(s){const id=s.fiefs[s.current].id;return typeof id==="number"?suit(id):character(id).suit}

function wins(statement,response,tr,reverse=false,s=null){const a=s?cardSuit(s,statement):suit(statement),b=s?cardSuit(s,response):suit(response);return a===b?(reverse?value(response)<value(statement):value(response)>value(statement)):b===tr&&a!==tr}

function legalResponses(hand,statement,s=null){const cs=c=>s?cardSuit(s,c):suit(c);const matches=hand.filter(c=>cs(c)===cs(statement));return matches.length?matches:hand.slice()}

function swaps(s){if(s.scenario==="fall-2")return [];return s.fiefs.flatMap((f,i)=>f.status==="neutral"&&i!==s.current&&Math.abs(i-s.current)<=2?[i]:[])}

function visitScore(s){return s.scenario==="winter-1"?s.scored.reduce((n,c)=>n+(suit(c)===(s.challenge?trump(s):2)?-1:1),0):s.scored.length}
function endVisit(s){const f=s.fiefs[s.current];const score=visitScore(s);let won=score===f.target&&(s.scenario!=="fall-1"||s.used.every(Boolean));if(s.scenario==="fall-2"){won=won&&s.response!==null&&value(s.response)===f.target;if(won)s.deliveries++;s.allies.splice(0,2);s.allies.push(...s.reserve.splice(0,2))}
else {f.status=won?"friendly":"hostile";if(won)s.stars+=f.stars;for(const i of s.subs)if(i!==null)s.fiefs[i].spent=true;
if(s.scenario==="winter-2"){if(s.current!==s.visits)s.failedCondition=true;if(won)s.completion.push(f.id)}
if(s.scenario==="fall-3")s.allies=s.allies.filter((_,i)=>s.used[i]);
if(s.scenario==="winter-4"){if(won){s.reserve.push(f.id);f.spent=true}s.allies=[]}
if(s.scenario==="fall-4"){if(won){const card=charCard(f.id);s.wildIds.push(card);s.deck.push(card);f.spent=true}s.reserve=s.reserve.filter(id=>!s.extraSubs.includes(id))}
if(s.scenario==="spring-1"&&!won)s.deck.push(f.id)
if(s.scenario==="spring-4"){for(const k of ["hand","deck","discard","scored"])s[k]=s[k].filter(c=>c<32);s.dialogueChars=[]}}
s.visits++;s.last={target:f.target,score,won,stars:won?(s.scenario==="fall-2"?1:f.stars):0,ruler:f.id};s.pending=null;s.peek=[];s.phase="report"}

function afterAbility(s){const post=s.pending?.post;s.pending=null;s.peek=[];if(s.queuedAbility){s.phase="character-effect";return}if(!s.hand.length||!s.deck.length)endVisit(s);else s.phase=post?"before":"reveal"}

function discardCard(s,c){(s.scenario==="winter-3"?s.storage:s.discard).push(remove(s.hand,c))}

function startDiscard(s,allowed,count){if(count>allowed.length||count===0){return afterAbility(s)}s.pending={kind:"discard",allowed:allowed.slice(),remaining:count};s.phase="ability"}

function setPending(s,kind,extra={}){s.pending={kind,...extra};s.phase="ability"}
function neighbors(s){if(s.scenario==="fall-2")return [];const left=s.fiefs.slice(0,s.current).findLastIndex(f=>f.status==="neutral"),right=s.fiefs.findIndex((f,i)=>i>s.current&&f.status==="neutral");return [left,right].filter(i=>i>=0)}
function sums(cards,target){const out=[];function walk(start,left,picked){if(left===0){out.push(picked);return}for(let i=start;i<cards.length;i++){const v=value(cards[i]);if(v<=left)walk(i+1,left-v,[...picked,cards[i]])}}walk(0,target,[]);return out}
function duplicateChoices(s){return s.hand.filter(c=>s.hand.filter(x=>value(x)===value(c)).length>1)}
function ability(s,id,rng){const c=character(id);const key=c.id;if(s.scenario==="summer-2"&&key==="claws-lady"){if(s.hand.length>=2){setPending(s,"tiger",{first:null});return}return afterAbility(s)}if(s.scenario==="summer-2"&&key==="flowers-king"){const pairs=s.hand.flatMap(a=>s.hand.filter(b=>a!==b&&value(a)+value(b)===9).map(b=>[a,b]));if(pairs.length){setPending(s,"panda",{pairs});return}return afterAbility(s)}if(s.scenario==="summer-4"&&["leaves-lady","leaves-baron"].includes(key)){const friendly=key==="leaves-baron",targets=s.fiefs.flatMap((f,i)=>friendly?f.status==="friendly"&&!f.spent&&!s.subs.includes(i)?[i]:[]:f.status==="neutral"?[i]:[]);if(targets.length){setPending(s,"copy-ruler",{targets});return}return afterAbility(s)}switch(key){
case "claws-jack":draw(s,Math.max(0,8-s.hand.length));break;
case "claws-queen":for(const pile of [s.deck,s.discard,s.scored])if(pile.length)s.hand.push(pile.pop());break;
case "claws-king":{const cards=s.hand.filter(x=>value(x)===Math.max(...s.hand.map(value)));if(cards.length){s.pending={kind:"score-high",allowed:cards};s.phase="ability";return}break;}
case "claws-prince":if(s.deck.length){draw(s,1);if(s.deck.length&&cardSuit(s,s.hand.at(-1))!==trump(s)){setPending(s,"draw-until");return}}break;
case "claws-lady":{const cards=s.hand.filter(c=>value(c)===Math.min(...s.hand.map(value)));if(cards.length){setPending(s,"low-draw",{allowed:cards});return}break}
case "claws-baron":if(s.hand.length){setPending(s,"search-rank");return}break;
case "flowers-prince":if(duplicateChoices(s).length){setPending(s,"duplicates");return}break;
case "flowers-lady":if(s.scenario==="spring-2"){const allowed=s.hand.filter(c=>value(c)===s.hand.length);if(allowed.length){setPending(s,"photo",{allowed});return}return afterAbility(s)}return startDiscard(s,s.hand.filter(c=>value(c)===s.hand.length),1);
case "flowers-baron":{const cards=s.hand.filter(c=>value(c)>=1&&value(c)<=3);return startDiscard(s,cards,cards.length)}
case "flowers-jack":{const cards=s.hand.filter(x=>cardSuit(s,x)===trump(s));return startDiscard(s,cards,cards.length)}
case "flowers-queen":if(s.scored.length)s.deck.push(s.scored.pop());break;
case "flowers-king":{const pairs=s.hand.flatMap(a=>s.hand.filter(b=>a!==b&&value(a)+value(b)===9).map(b=>[a,b]));if(pairs.length){s.pending={kind:"pair9",pairs};s.phase="ability";return}break}
case "eyes-jack":draw(s,2);return startDiscard(s,s.hand,2);
case "eyes-queen":s.peek=s.deck.slice(-3).reverse();s.pending={kind:"peek"};s.phase="ability";return;
case "eyes-king":s.pending={kind:"name-suit"};s.phase="ability";return;
case "eyes-prince":if(s.hand.length){setPending(s,"repeat-exchange",{remaining:Math.max(1,s.used.filter(Boolean).length)});return}break;
case "eyes-lady":{const drawn=s.deck.slice(-2).reverse();draw(s,2);if(drawn.length){const total=drawn.reduce((a,c)=>a+value(c),0);if(total>0||s.hand.some(c=>value(c)===0)){setPending(s,"sum-discard",{remaining:total});return}}break}
case "eyes-baron":s.afterResponse="parity";break;
case "leaves-prince":{const targets=neighbors(s);if(targets.length){setPending(s,"relocate",{targets});return}break}
case "leaves-lady":{draw(s,1);const slots=s.used.flatMap((u,i)=>u&&i!==s.abilitySlot?[i]:[]);if(slots.length){setPending(s,"refresh",{slots});return}break}
case "leaves-baron":setPending(s,"pile-swap",{piles:["discard","scored"]});return;
case "leaves-jack":{const targets=swaps(s);if(targets.length){s.pending={kind:"swap-ruler",targets};s.phase="ability";return}break}
case "leaves-queen":return ability(s,s.fiefs[s.current].id,rng);
case "leaves-king":if(s.deck.length&&s.hand.length){s.peek=s.deck.slice(-1);s.pending={kind:"exchange"};s.phase="ability";return}break;
default:throw Error("Unimplemented ability: "+id);
}afterAbility(s)}

function legalMoves(s){switch(s.phase){
case "choose-den":return DECK.filter(c=>!s.den.some(d=>suit(d)===suit(c))).map(card=>({type:"den-setup",card}));
case "character-effect":return [{type:"activate-character"}];
case "choose-rulers":return roster.filter(c=>!s.fiefs.some(f=>f.id===c.id)&&!s.allies.includes(c.id)&&(s.scenario!=="spring-4"||s.fiefs.filter(f=>f.id&&character(f.id).suit===c.suit).length<2)).map(c=>({type:"choose-ruler",id:c.id}));
case "choose-allies":return roster.filter(c=>!s.allies.includes(c.id)&&!s.fiefs.some(f=>f.id===c.id)&&(s.scenario!=="spring-2"||c.suit===[0,2,3][s.allies.length-1])&&(s.scenario!=="spring-4"||c.suit===s.allies.length)).map(c=>({type:"choose-ally",id:c.id}));
case "arrange":return s.fiefs.flatMap((f,i)=>i>=s.arrangeIndex?[{type:"arrange",fief:i}]:[]);
case "choose":return s.fiefs.flatMap((f,i)=>(s.scenario==="fall-2"||f.status==="neutral"&&(s.scenario!=="winter-2"||s.failedCondition||i===s.visits))?[{type:"visit",fief:i}]:[]);
case "substitute":{const moves=[{type:"begin"}];if(["fall-2","spring-1"].includes(s.scenario))return moves;if(s.scenario==="fall-4"){return [...moves,...s.extraSubs.flatMap((id,slot)=>[...(id?[{type:"clear-extra",slot}]:[]),...s.reserve.filter(id=>!s.extraSubs.includes(id)).map(id=>({type:"reserve-sub",slot,id}))])]}if(s.scenario==="spring-3"){return [...moves,...(s.den.length+s.allies.length<4?s.fiefs.flatMap((f,i)=>f.status==="friendly"&&!f.spent?[{type:"fox-join",fief:i}]:[]):[])]}if(s.scenario==="fall-3"){const eligible=s.fiefs.flatMap((f,i)=>f.status==="friendly"&&!f.spent?[{type:"permanent-join",fief:i}]:[]);return s.challenge&&eligible.length?eligible:[...moves,...eligible]}if(s.scenario==="winter-4"){const limit=s.challenge?3:4;return [...moves,...(s.allies.length<limit?s.reserve.map(id=>({type:"roster-join",id})):[]),...s.allies.map(id=>({type:"roster-remove",id}))]}if(s.challenge&&["summer-4","winter-2","winter-3"].includes(s.scenario))return moves;for(let i=0;i<s.allies.length;i++){if(s.subs[i]!==null)moves.push({type:"clear",slot:i});for(let j=0;j<8;j++){const f=s.fiefs[j];if(f.status==="friendly"&&!f.spent&&!s.subs.includes(j))moves.push({type:"substitute",slot:i,fief:j})}}return moves}
case "before":return [{type:"reveal"},...(s.scenario==="spring-3"?[{type:"fox"}]:[]),...(s.scenario==="fall-4"?s.used.flatMap((u,slot)=>u?[]:[{type:"capture",slot}]):[]),...(s.scenario==="spring-1"?s.used.flatMap((u,slot)=>u?[]:[{type:"trade",slot}]):[]),...(s.scenario==="summer-3"?[{type:"reverse"}]:[]),...(s.scenario==="spring-4"?[]:s.used.flatMap((u,i)=>u?[]:[{type:"ability",slot:i}]))];
case "reveal":return [{type:"reveal"},...(s.scenario==="summer-3"&&!s.flipped?[{type:"reverse"}]:[])];
case "respond":return legalResponses(s.hand,s.statement,s).map(card=>({type:"respond",card}));
case "ability":{const p=s.pending;switch(p.kind){
case "group-response":return s.hand.filter(c=>value(c)===p.rank).map(card=>({type:"group-response",card}));
case "capture":return ["discard","scored"].filter(pile=>s[pile].at(-1)>=32).map(pile=>({type:"capture-wild",pile}));
case "trade":return [{type:"continue"},...s.fiefs.flatMap((f,i)=>f.status==="friendly"?s.hand.filter(card=>suit(card)===suit(f.id)||value(card)===value(f.id)).map(card=>({type:"market-trade",fief:i,card})):[])];
case "fox-draw":return [...(s.deck.length?[{type:"fox-draw-deck"}]:[]),...s.den.map(card=>({type:"fox-draw-den",card}))];
case "fox-discard":return s.hand.flatMap(card=>[{type:"fox-discard",card},...(s.den.length+s.allies.length<4?[{type:"fox-store",card}]:[])]);
case "photo":return p.allowed.flatMap(card=>[...(s.challenge?[]:[{type:"discard",card}]),{type:"photo",card}]);
case "tiger":return s.hand.map(card=>({type:"tiger",card}));
case "panda":return p.pairs.flatMap(cards=>["discard","scored"].map(pile=>({type:"panda",cards,pile})));
case "copy-ruler":return p.targets.map(fief=>({type:"copy-ruler",fief}));
case "low-draw":return p.allowed.map(card=>({type:"low-draw",card}));
case "search-rank":return s.hand.map(card=>({type:"search-rank",card}));
case "duplicates":return duplicateChoices(s).map(card=>({type:"deduplicate",card}));
case "repeat-exchange":return s.hand.map(card=>({type:"repeat-exchange",card}));
case "sum-discard":return [...(p.remaining===0?[{type:"continue"}]:[]),...s.hand.filter(card=>value(card)<=p.remaining&&sums(s.hand.filter(c=>c!==card),p.remaining-value(card)).length).map(card=>({type:"sum-discard",card}))];
case "relocate":return p.targets.map(fief=>({type:"relocate",fief}));
case "refresh":return p.slots.map(slot=>({type:"refresh",slot}));
case "pile-swap":return [{type:"continue"},...p.piles.flatMap(pile=>s[pile].length?s.hand.filter(c=>value(c)===value(s[pile].at(-1))).map(card=>({type:"pile-swap",pile,card})):[])];
case "score-high":return p.allowed.filter(c=>s.hand.includes(c)).map(card=>({type:"score",card}));
case "discard":return p.allowed.filter(c=>s.hand.includes(c)).map(card=>({type:"discard",card}));
case "pair9":return p.pairs.map(cards=>({type:"pair",cards}));
case "peek":return [{type:"continue"}];
case "draw-until":return [{type:"draw"},{type:"stop"}];
case "name-suit":return SUITS.map((_,suit)=>({type:"suit",suit}));
case "swap-ruler":return p.targets.map(fief=>({type:"swap",fief}));
case "exchange":return s.hand.map(card=>({type:"exchange",card}));
default:throw Error("Unknown pending ability")}}
case "report":return [{type:"next"},...(!s.scenario&&s.visits<8&&s.stars+s.fiefs.filter(f=>f.status==="neutral").reduce((a,f)=>a+f.stars,0)<s.difficulty?[{type:"concede"}]:[])];
default:return []
}}

function canonical(m){return JSON.stringify(Object.fromEntries(Object.entries(m).sort(([a],[b])=>a.localeCompare(b))))}

function finishResponse(s,rng){const m={card:s.response};if(s.scenario==="spring-4"&&m.card>=32)s.queuedAbility=cardCharacter(m.card);if(s.afterResponse==="fox-parity"){s.afterResponse=null;if(value(m.card)%2===0&&(s.deck.length||s.den.length)){setPending(s,"fox-draw",{post:true});return}if(value(m.card)%2===1&&s.hand.length){setPending(s,"fox-discard",{post:true});return}}if(s.afterResponse==="parity"){s.afterResponse=null;if(value(m.card)%2===0)draw(s,1);else if(s.hand.length){setPending(s,"discard",{allowed:s.hand.slice(),remaining:1,post:true});return}}if(s.queuedAbility)s.phase="character-effect";else if(!s.hand.length||!s.deck.length)endVisit(s);else s.phase="before";return;}

function applyMove(s,m,rng){if(!legalMoves(s).some(x=>canonical(x)===canonical(m)))throw Error("Illegal move");switch(m.type){
case "den-setup":s.den.push(m.card);if(s.den.length===4)deal(s,rng);else for(const k of ["deck","hand"])if(s[k].includes(m.card))remove(s[k],m.card);break;
case "choose-ruler":s.fiefs[s.arrangeIndex].id=m.id;s.arrangeIndex++;if(s.scenario==="winter-2"&&s.arrangeIndex===7)s.phase="choose-allies";if(s.scenario==="spring-4"&&s.arrangeIndex===8)deal(s,rng);break;
case "choose-ally":s.allies.push(m.id);if(s.allies.length===4){if(s.scenario==="spring-4"){if(s.challenge){const ids=shuffle(SUITS.flatMap((_,i)=>shuffle(roster.filter(c=>c.suit===i&&!s.allies.includes(c.id)&&c.id!=="claws-queen").map(c=>c.id),rng).slice(0,2)),rng);s.fiefs.forEach((f,i)=>f.id=ids[i])}else{s.phase="choose-rulers";s.arrangeIndex=0;break}}if(s.scenario==="spring-2"){const ids=shuffle(SUITS.flatMap((_,i)=>shuffle(roster.filter(c=>c.suit===i&&!s.allies.includes(c.id)).map(c=>c.id),rng).slice(0,2)),rng);s.fiefs.forEach((f,i)=>f.id=ids[i])}deal(s,rng)}break;
case "reserve-sub":s.extraSubs[m.slot]=m.id;break;
case "clear-extra":s.extraSubs[m.slot]=null;break;
case "fox-join":s.allies.push(s.fiefs[m.fief].id);s.used.push(false);s.subs.push(null);s.extraSubs.push(null);s.fiefs[m.fief].spent=true;break;
case "permanent-join":s.allies.push(s.fiefs[m.fief].id);s.used.push(false);s.subs.push(null);s.fiefs[m.fief].spent=true;break;
case "roster-join":s.reserve.splice(s.reserve.indexOf(m.id),1);s.allies.push(m.id);s.used.push(false);s.subs.push(null);break;
case "roster-remove":{const i=s.allies.indexOf(m.id);s.allies.splice(i,1);s.used.splice(i,1);s.subs.splice(i,1);s.reserve.push(m.id);break}
case "arrange":{const i=s.arrangeIndex;[s.fiefs[i].id,s.fiefs[m.fief].id]=[s.fiefs[m.fief].id,s.fiefs[i].id];if(++s.arrangeIndex===8)s.phase="choose";break}
case "reverse":s.reverse=!s.reverse;s.flipped=true;s.phase="reveal";break;
case "visit":s.current=m.fief;s.phase="substitute";break;
case "substitute":s.subs[m.slot]=m.fief;break;
case "clear":s.subs[m.slot]=null;break;
case "begin":if(s.scenario==="spring-4"){s.hand=s.hand.filter(c=>c<32);s.dialogueChars=s.allies.map((_,i)=>charCard(active(s,i)));s.hand.push(...s.dialogueChars)}if(s.scenario==="winter-4"&&s.visits===7&&s.reserve.length)s.failedCondition=true;if(!s.hand.length||!s.deck.length)endVisit(s);else s.phase="before";break;
case "activate-character":{const id=s.queuedAbility;s.queuedAbility=null;s.abilitySlot=-1;ability(s,id,rng);break}
case "capture":s.used[m.slot]=true;if(["discard","scored"].some(p=>s[p].at(-1)>=32))setPending(s,"capture");else afterAbility(s);break;
case "trade":s.used[m.slot]=true;setPending(s,"trade",{remaining:s.challenge?1:3});break;
case "fox":s.afterResponse="fox-parity";s.phase="reveal";break;
case "ability":s.used[m.slot]=true;s.abilitySlot=m.slot;ability(s,active(s,m.slot),rng);break;
case "reveal":s.flipped=false;s.statement=s.deck.pop();s.response=null;s.discard.push(s.statement);s.phase="respond";break;
case "respond":{s.response=m.card;remove(s.hand,m.card);const pile=wins(s.statement,m.card,trump(s),s.reverse,s)?s.scored:s.discard;pile.push(m.card);if(s.scenario==="summer-1"&&s.hand.some(c=>value(c)===value(m.card))){setPending(s,"group-response",{rank:value(m.card),pile:pile===s.scored?"scored":"discard"});break}finishResponse(s,rng);break;}
case "group-response":{const p=s.pending;s[p.pile].push(remove(s.hand,m.card));if(!s.hand.some(c=>value(c)===p.rank)){s.pending=null;finishResponse(s,rng)}break;}
case "capture-wild":{const card=s[m.pile].pop();remove(s.wildIds,card);s.reserve.push(cardCharacter(card));afterAbility(s);break}
case "market-trade":{const f=s.fiefs[m.fief];s.hand.push(f.id);f.id=remove(s.hand,m.card);if(--s.pending.remaining===0)afterAbility(s);break}
case "fox-draw-deck":draw(s,1);afterAbility(s);break;
case "fox-draw-den":s.hand.push(remove(s.den,m.card));afterAbility(s);break;
case "fox-discard":s.discard.push(remove(s.hand,m.card));afterAbility(s);break;
case "fox-store":s.den.push(remove(s.hand,m.card));afterAbility(s);break;
case "tiger":{const first=s.pending.first;discardCard(s,m.card);if(first===null){s.pending.first=value(m.card)}else{draw(s,Math.abs(first-value(m.card)));afterAbility(s)}break}
case "panda":for(const card of m.cards)(m.pile==="scored"?s.scored:s.discard).push(remove(s.hand,card));afterAbility(s);break;
case "copy-ruler":ability(s,s.fiefs[m.fief].id,rng);break;
case "low-draw":discardCard(s,m.card);draw(s,value(m.card));afterAbility(s);break;
case "search-rank":{const found=s.deck.filter(c=>value(c)===value(m.card));s.deck=shuffle(s.deck.filter(c=>value(c)!==value(m.card)),rng);s.hand.push(...found);afterAbility(s);break}
case "deduplicate":discardCard(s,m.card);if(!duplicateChoices(s).length)afterAbility(s);break;
case "repeat-exchange":discardCard(s,m.card);draw(s,1);if(--s.pending.remaining===0||!s.hand.length)afterAbility(s);break;
case "sum-discard":discardCard(s,m.card);s.pending.remaining-=value(m.card);if(!s.pending.remaining)afterAbility(s);break;
case "relocate":s.current=m.fief;afterAbility(s);break;
case "refresh":s.used[m.slot]=false;afterAbility(s);break;
case "pile-swap":{const old=s[m.pile].pop();s[m.pile].push(remove(s.hand,m.card));s.hand.push(old);s.pending.piles=s.pending.piles.filter(p=>p!==m.pile);if(!s.pending.piles.length)afterAbility(s);break}
case "score":s.scored.push(remove(s.hand,m.card));s.pending.allowed=s.pending.allowed.filter(c=>c!==m.card);if(!s.pending.allowed.length)afterAbility(s);break;
case "photo":s.photos.push(remove(s.hand,m.card));afterAbility(s);break;
case "discard":if(s.pending.kind==="photo"){discardCard(s,m.card);afterAbility(s);break}discardCard(s,m.card);s.pending.remaining--;if(!s.pending.remaining)afterAbility(s);break;
case "pair":for(const c of m.cards)discardCard(s,c);afterAbility(s);break;
case "continue":case "stop":afterAbility(s);break;
case "draw":draw(s,1);if(!s.deck.length||cardSuit(s,s.hand.at(-1))===trump(s))afterAbility(s);break;
case "suit":{draw(s,2);const cards=s.hand.filter(c=>cardSuit(s,c)===m.suit);startDiscard(s,cards,cards.length);break}
case "swap":{const f=s.fiefs[s.current],g=s.fiefs[m.fief];[f.id,g.id]=[g.id,f.id];afterAbility(s);break}
case "exchange":{const c=s.deck.pop();s.deck.push(remove(s.hand,m.card));s.hand.push(c);afterAbility(s);break}
case "concede":s.phase="over";break;
case "next":if(s.visits===(s.scenario==="fall-2"&&s.challenge?7:8)||s.scenario==="fall-2"&&s.deliveries>=(s.challenge?6:5))s.phase="over";else deal(s,rng);break;
}return s}

function isOver(s){return s.phase==="over"}

function currentSeat(){return 0}

function scenarioWon(s){if(s.scenario==="fall-2")return s.deliveries>=(s.challenge?6:5);if(s.failedCondition||s.stars<s.difficulty)return false;if(s.scenario==="winter-2")return s.completion.includes("flowers-queen")&&s.completion.includes("eyes-jack")&&s.completion.indexOf("eyes-jack")<s.completion.indexOf("flowers-queen");if(s.scenario==="fall-3")return s.allies.filter(id=>character(id).suit===0).length===s.allies.filter(id=>character(id).suit===1).length;if(s.scenario==="spring-2")return s.photos.length===8&&new Set(s.photos.map(value)).size===8;return true}
function result(s){const score=s.scenario==="fall-2"?s.deliveries:s.stars;return {ranking:[{seat:0,rank:1,score}],coop:{won:scenarioWon(s),score},summary:s.scenario==="fall-2"?score+" / "+(s.challenge?6:5)+" 배송":score+" / 20",detail:{mode:s.mode,scenario:s.scenario,challenge:s.challenge,stars:s.stars,target:s.difficulty,visits:s.visits,fiefs:s.fiefs.map(f=>({target:f.target,stars:f.stars,status:f.status}))}}}

function botChoose(s,traits,rng){const moves=legalMoves(s);const usable=moves.filter(m=>m.type!=="substitute"&&m.type!=="clear");const choices=usable.length?usable:moves;return {move:choices[Math.floor(random(rng)*choices.length)],reason:"contract simulation"}}

function assertState(s){const cards=[...s.deck,...s.hand,...s.discard,...s.scored,...(s.storage||[]),...(s.photos||[]),...(s.den||[]),...(s.scenario==="spring-1"?s.fiefs.filter(f=>f.status!=="hostile").map(f=>f.id):[])];const expected=[...DECK,...(s.wildIds||[]),...(s.dialogueChars||[])];if(cards.length!==expected.length||new Set(cards).size!==expected.length||cards.some(x=>!expected.includes(x)))throw Error("Card conservation");if(s.scenario!=="fall-2"&&s.stars!==s.fiefs.filter(f=>f.status==="friendly").reduce((a,f)=>a+f.stars,0))throw Error("Star conservation");if(s.scenario!=="fall-2"&&s.visits!==s.fiefs.filter(f=>f.status!=="neutral").length)throw Error("Visits");if(!["fall-2","spring-1"].includes(s.scenario)&&!["choose-allies","choose-rulers"].includes(s.phase)&&new Set(s.fiefs.map(f=>f.id)).size!==8)throw Error("Ruler duplication");return true}
export {SUPPORTED_SCENARIOS,visitScore,cardSuit,cardCharacter,charCard,STARS,SUITS,roster,suit,value,character,newGame,active,trump,wins,legalResponses,legalMoves,applyMove,isOver,currentSeat,result,botChoose,assertState};
