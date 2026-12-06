// Pure resource deck and final ranking helpers, independent of turn state.
export function resourceDeck(rng){
 const deck=[..."WWWYYYRRRGGGSSS"];for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;
}

export function startSolo(rng){const deck=resourceDeck(rng);return {face:deck.splice(0,3),deck};}

export function chooseSolo(state,slot){if(!Number.isInteger(slot)||slot<0||slot>=3)throw Error("Illegal resource card");const face=state.face.slice(),deck=state.deck.slice(),resource=face[slot];deck.push(resource);face[slot]=deck.shift();return {resource,state:{face,deck}};}

export function startTownHall(rng){const deck=resourceDeck(rng);return {round:0,discard:deck.splice(0,5),deck};}

export function nextTownHall(state,rng){let {round}=state;const deck=state.deck.slice(),discard=state.discard.slice();let resource=null;if(round%3!==2){if(!deck.length){for(let i=discard.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[discard[i],discard[j]]=[discard[j],discard[i]];}deck.push(...discard.splice(0));discard.push(...deck.splice(0,5));}resource=deck.shift();discard.push(resource);}return {resource,individual:round%3===2,state:{round:round+1,deck,discard}};}

export function rankTowns(towns){const sorted=towns.slice().sort((a,b)=>b.score-a.score||a.masterTurns-b.masterTurns||a.empty-b.empty||b.cottages-a.cottages);const same=(a,b)=>a.score===b.score&&a.masterTurns===b.masterTurns&&a.empty===b.empty&&a.cottages===b.cottages;return sorted.map((t,i)=>({...t,rank:i&&same(t,sorted[i-1])?sorted.findIndex(x=>same(t,x))+1:i+1}));}
