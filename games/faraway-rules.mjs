// Faraway base rules, catalog injected separately; no original card data/assets included.
// Rules: https://www.rulespal.com/faraway/rulebook ; tie: https://www.regledujeu.fr/faraway/
// Base and People from Below rules; sanctuary shortage limited to available cards.
export function createFarawayRules(catalog){
 const colors=["red","green","blue","yellow"], wonders=["stone","chimera","thistle"];
 const regions=Object.fromEntries(catalog.regions.map(c=>[c.number,c])), sanctuaries=Object.fromEntries(catalog.sanctuaries.map(c=>[c.tile,c]));
 if(![68,77].includes(catalog.regions.length)||![45,53].includes(catalog.sanctuaries.length))throw Error('Invalid catalog');
 const copy=x=>JSON.parse(JSON.stringify(x));
 function shuffled(ids,rng){const a=ids.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng.next()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function counts(cards){const c={red:0,green:0,blue:0,yellow:0,colorless:0,night:0,clue:0,stone:0,chimera:0,thistle:0};for(const a of cards){if(a.biome in c)c[a.biome]++;c.night+=Number(!!a.night);c.clue+=Number(!!a.clue);for(const k of wonders)c[k]+=a.wonders?.[k]??0;}return c;}
 function evaluate(card,c){const missing=Object.fromEntries(wonders.filter(k=>(card.quest?.[k]??0)>c[k]).map(k=>[k,card.quest[k]-c[k]]));const f=card.fame;let multiplier=0,points=0;if(!Object.keys(missing).length){if(typeof f==="number"){multiplier=1;points=f;}else if(f){const p=f.per;multiplier=typeof p==="object"?c[p.region1]+c[p.region2]:p==="colorSet"?Math.min(...colors.map(k=>c[k])):p==="wonderSet"?Math.min(...wonders.map(k=>c[k])):c[p];if(!Number.isFinite(multiplier))throw Error("Unknown scoring icon");points=multiplier*f.score;}}return {points,missing,multiplier};}
 function score(path,shrines){const visible=shrines.map(i=>sanctuaries[i]);const regionLines=[];for(let i=path.length-1;i>=0;i--){const card=regions[path[i]];visible.push(card);regionLines.push({position:i,id:path[i],...evaluate(card,counts(visible))});}const all=counts(visible),sanctuaryLines=shrines.map(id=>({id,...evaluate(sanctuaries[id],all)}));return {total:[...regionLines,...sanctuaryLines].reduce((a,b)=>a+b.points,0),regionLines,sanctuaryLines};}
 function setup(s,mode){const n=s.players.length;const expansion=mode===1||mode===3,advanced=mode>=2;s.expansion=expansion;s.advanced=advanced;s.deck=s.deck.filter(id=>expansion||(id>=1&&id<=68));s.shrineDeck=s.shrineDeck.filter(id=>expansion||id<=45);s.hands=s.players.map(()=>s.deck.splice(0,advanced?5:3));s.next=0;s.phase=advanced?'opening':'play';if(!advanced)s.market=s.deck.splice(0,n+1);}
 function newGame({players,rng,mode,chooseMode=false}){const n=players.length;if(n<2||n>(catalog.regions.length===77?7:6))throw Error('2–7 players');const deck=shuffled(catalog.regions.map(c=>c.number),rng),shrineDeck=shuffled(catalog.sanctuaries.map(c=>c.tile),rng);const s={players:players.map((p,seat)=>({seat,human:!!p.human,characterId:p.characterId??null})),deck,shrineDeck,hands:players.map(()=>[]),market:[],paths:players.map(()=>[]),shrines:players.map(()=>[]),offers:players.map(()=>[]),pending:players.map(()=>null),discard:[],openingReturns:[],round:1,phase:'setup',next:Math.max(0,players.findIndex(p=>p.human)),order:[],cursor:0,over:false,revision:0,last:null,expansion:false,advanced:false};if(!chooseMode)setup(s,mode??(n===7?1:0));return s;}
 const currentSeat=s=>s.next,isOver=s=>s.over;
 function legalMoves(s){if(s.over)return [];const i=s.next;if(s.phase==="setup")return (s.players.length===7?[1,3]:catalog.regions.length===77?[0,1,2,3]:[0,2]).map(id=>({type:"setup",id}));if(s.phase==="opening")return s.hands[i].map(id=>({type:"opening",id}));if(s.phase==="play")return s.hands[i].map(id=>({type:"play",id}));if(s.phase==="draft")return s.market.map(id=>({type:"draft",id}));if(s.phase==="sanctuary")return s.offers[i].map(id=>({type:"sanctuary",id}));throw Error("Unknown phase");}
 function advance(s){while(++s.cursor<s.order.length){s.next=s.order[s.cursor];if(s.round<8){s.phase="draft";return;}if(s.offers[s.next].length){s.phase="sanctuary";return;}}s.discard.push(...s.market);s.market=[];if(s.round===8){s.over=true;s.phase="end";s.next=-1;return;}s.round++;s.market=s.round===8?[]:s.deck.splice(0,s.players.length+1);s.pending.fill(null);s.order=[];s.cursor=0;s.next=0;s.phase="play";}
 function reveal(s){const n=s.players.length;for(let i=0;i<n;i++){const id=s.pending[i];s.hands[i].splice(s.hands[i].indexOf(id),1);s.paths[i].push(id);}s.order=Array.from({length:n},(_,i)=>i).sort((a,b)=>s.pending[a]-s.pending[b]);for(const i of s.order){const p=s.paths[i];if(p.length>1&&p.at(-1)>p.at(-2)){const c=counts([...p.map(id=>regions[id]),...s.shrines[i].map(id=>sanctuaries[id])]);s.offers[i]=s.shrineDeck.splice(0,Math.min(s.shrineDeck.length,1+c.clue));}}s.last={type:"reveal",round:s.round,played:s.pending.slice(),order:s.order.slice()};s.pending.fill(null);s.cursor=-1;advance(s);}
 function applyMove(s,m,rng){if(!legalMoves(s).some(x=>x.type===m?.type&&x.id===m?.id))throw Error("Illegal move");const i=s.next,id=m.id;s.revision++;if(m.type==="setup"){setup(s,id);return;}if(m.type==="opening"){s.hands[i].splice(s.hands[i].indexOf(id),1);s.openingReturns.push(id);if(s.hands[i].length===3){if(i+1<s.players.length)s.next++;else{s.deck.push(...s.openingReturns);s.openingReturns=[];if(rng)s.deck=shuffled(s.deck,rng);s.market=s.deck.splice(0,s.players.length+1);s.next=0;s.phase="play";}}return;}if(m.type==="play"){s.pending[i]=id;if(i+1<s.players.length)s.next++;else reveal(s);return;}if(m.type==="draft"){s.market.splice(s.market.indexOf(id),1);s.hands[i].push(id);s.last={type:"draft",seat:i,id};if(s.offers[i].length)s.phase="sanctuary";else advance(s);return;}s.shrines[i].push(id);s.shrineDeck.push(...s.offers[i].filter(x=>x!==id));s.offers[i]=[];s.last={type:"sanctuary",seat:i,id};advance(s);}
 function result(s){const details=s.paths.map((p,i)=>score(p,s.shrines[i]));const rows=details.map((d,seat)=>({seat,score:d.total,lowest:Math.min(...s.paths[seat])})).sort((a,b)=>b.score-a.score||a.lowest-b.lowest);return {ranking:rows.map((r,i)=>({...r,rank:i+1})),summary:"역순 탐험 명성 정산",detail:{players:details}};}
 function viewFor(s,seat){return {players:copy(s.players),hands:s.hands.map((h,i)=>i===seat?h.slice():h.map(()=>null)),offers:s.offers.map((h,i)=>i===seat?h.slice():h.map(()=>null)),paths:copy(s.paths),shrines:copy(s.shrines),market:s.market.slice(),deckCount:s.deck.length,expansion:!!s.expansion,advanced:!!s.advanced,shrineDeckCount:s.shrineDeck.length,round:s.round,phase:s.phase,next:s.next,order:s.order.slice(),over:s.over,revision:s.revision,last:copy(s.last),readySeats:s.phase==='play'?(s.netReadySeats??s.pending.flatMap((x,i)=>x===null?[]:[i])).slice():[],submitted:s.phase==='play'&&(s.netReadySeats?s.netReadySeats.includes(seat):s.pending[seat]!==null)};}
 return {newGame,currentSeat,isOver,legalMoves,applyMove,result,viewFor,score,counts,evaluate};
}

// Host-only simultaneous region commitments. Rule state remains untouched until all seats submit.
// Only public seat numbers are attached to the network snapshot; card choices never leave this closure.
export function createFarawayOnline(E){
 const choices=new Map();let epoch=null;
 const key=s=>s.phase==='play'&&!s.over?s.round+':'+s.revision:null;
 function reset(s){const k=key(s);if(k!==epoch){choices.clear();epoch=k;}return k!==null;}
 function ready(s){reset(s);return [...choices.keys()].sort((a,b)=>a-b);}
 function snapshot(s){return {...s,netReadySeats:ready(s)};}
 function legal(s,seat,m){
  if(s.over||!Number.isInteger(seat)||seat<0||seat>=s.players.length||!m||Object.keys(m).some(k=>!['type','id','revision'].includes(k))||m.revision!==s.revision||!Number.isInteger(m.id))return null;
  if(s.phase==='play'){reset(s);return !choices.has(seat)&&m.type==='play'&&s.hands[seat].includes(m.id)?{type:'play',id:m.id}:null;}
  return s.next===seat?E.legalMoves(s).find(x=>x.type===m.type&&x.id===m.id)||null:null;
 }
 function submit(s,seat,m){if(s.phase!=='play')return false;const a=legal(s,seat,m);if(!a)return false;choices.set(seat,a);return true;}
 function complete(s,rng){
  if(!reset(s)||choices.size!==s.players.length)return false;
  const moves=s.players.map((_,i)=>choices.get(i));
  // Validate the entire batch before committing, then preserve the original reveal order.
  if(moves.some((m,i)=>m?.type!=='play'||!s.hands[i].includes(m.id))||s.next!==0||s.pending.some(x=>x!==null))throw Error('Invalid simultaneous batch');
  for(const m of moves)E.applyMove(s,m,rng);choices.clear();epoch=null;return true;
 }
 return {ready,snapshot,legal,submit,complete};
}
