// Data-independent Faraway expansion rules. Not activated until printed card data is complete.
// Rules: https://ammd.ch/pdfregles/farawaysouslesetoiles.pdf
// Spirits: https://cdn.blackrockgames.fr/items/CAT132FA/GB.pdf
const resources=['stone','chimera','thistle'];
export const explorationKey=c=>2*c.number+Number(!!c.meteor);
export function meteorVisible(path){const units=new Set(path.filter(c=>c.meteor).map(c=>c.number%10));return path.flatMap((c,i)=>units.has(c.number%10)?[i]:[]);}
export function mergeSpirit(region,spirit){if(!spirit)return region;return {...region,wonders:Object.fromEntries(resources.map(k=>[k,(region.wonders?.[k]||0)+(spirit.wonders?.[k]||0)])),clue:Number(region.clue||0)+Number(spirit.clue||0)};}
export function countMetric(cards,key){switch(key){case'low':return cards.filter(c=>Number.isInteger(c.number)&&c.number<20).length;case'noResources':return cards.filter(c=>resources.every(k=>!(c.wonders?.[k]||0))).length;case'clue':return cards.reduce((a,c)=>a+Number(c.clue||0),0);case'night':return cards.filter(c=>c.night).length;default:return resources.includes(key)?cards.reduce((a,c)=>a+(c.wonders?.[key]||0),0):cards.filter(c=>c.biome===key).length;}}
export function eligibleSpirits(offer,catalog,path,sanctuaries,attached,gained){if(!path.length)return [];const current=path.map((c,i)=>mergeSpirit(c,catalog[attached[i]])),all=[...current,...sanctuaries],recent=[path.at(-1),...gained];return offer.filter(id=>{const c=catalog[id];return !!c&&countMetric(all,c.condition.metric)>=c.condition.min&&countMetric(recent,c.condition.metric)>0;});}
export function claimSpirit(state,seat,id,valid){if(state.claimed.includes(seat)||!valid.includes(id)||!state.offer.includes(id))throw Error('Illegal spirit choice');const pos=state.paths[seat].length-1;if(pos<0||state.attached[seat][pos]!=null)throw Error('Invalid attachment');state.offer.splice(state.offer.indexOf(id),1);state.attached[seat][pos]=id;state.claimed.push(seat);}
export function refillSpirits(state){while(state.offer.length<2&&state.deck.length)state.offer.push(state.deck.shift());state.claimed=[];}
export function extendedSettlement({path,sanctuaries,attached=[],spiritCatalog={},decisions={}}){
 const ids=new Set(meteorVisible(path)),active=sanctuaries.slice(),lines=[],destroyed=[];
 const effective=path.map((c,i)=>mergeSpirit(c,spiritCatalog[attached[i]]));let total=0;
 const count=(cards,k)=>countMetric(cards,k),colors=['red','green','blue','yellow'];
 const term=(f,cards,spirits)=>{if(!f)return 0;if(typeof f==='number')return f;const per=f.per,n=typeof per==='object'?count(cards,per.region1)+count(cards,per.region2):per==='colorSet'?Math.min(...colors.map(k=>count(cards,k))):per==='wonderSet'?Math.min(...resources.map(k=>count(cards,k))):per==='spirit'?spirits:count(cards,per);return f.score*n;};
 function visible(){return [...ids].map(i=>effective[i]).concat(active);}
 for(let i=path.length-1;i>=0;i--){ids.add(i);const c=path[i],cs=visible(),missing=Object.fromEntries(Object.entries(c.quest||{}).filter(([k,v])=>count(cs,k)<v).map(([k,v])=>[k,v-count(cs,k)])),cost=c.destroy||0;
 let points=0,removed=[];
 if(!Object.keys(missing).length){if(!cost)points=term(c.fame,cs,0);else if(Object.hasOwn(decisions,i)){const d=decisions[i];if(d!==null){if(!Array.isArray(d)||d.length!==cost||new Set(d).size!==cost||d.some(id=>!active.some(a=>a.tile===id)))throw Error('Illegal sanctuary sacrifice');points=term(c.fame,cs,0);for(const id of d){const j=active.findIndex(a=>a.tile===id);removed.push(id);active.splice(j,1);destroyed.push(id);}}}else if(active.length>=cost)return {pending:{position:i,cost,choices:active.map(c=>c.tile)},total,lines,destroyed};}
 const spirit=spiritCatalog[attached[i]],n=[...ids].filter(j=>spiritCatalog[attached[j]]).length;const spiritPoints=spirit?(Array.isArray(spirit.fame)?spirit.fame:[spirit.fame]).reduce((a,f)=>a+term(f,visible(),n),0):0;
 total+=points+spiritPoints;lines.push({position:i,id:c.number,meteor:!!c.meteor,points,spiritPoints,missing,removed});
 }
 const cs=visible(),sanctuaryLines=active.map(c=>({id:c.tile,points:term(c.fame,cs,0)}));total+=sanctuaryLines.reduce((a,b)=>a+b.points,0);return {total,lines,sanctuaryLines,destroyed};
}
