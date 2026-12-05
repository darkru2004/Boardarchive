// SEALED research only. No scenario data, recipes, or legacy save access.
export const W=1000,H=1200,CW=300,CH=420,VERSION=1;
export const SETUPS=Object.freeze({
  pair:Object.freeze({label:'두 장 작업대',cards:['a','b'],positions:[[230,320],[770,800]]}),
  trio:Object.freeze({label:'세 장 배열',cards:['a','b','c'],positions:[[200,320],[500,320],[800,820]]}),
  quartet:Object.freeze({label:'네 장 정리',cards:['a','b','c','d'],positions:[[240,300],[760,300],[240,900],[760,900]]})
});
const own=(o,k)=>Object.hasOwn(o,k);
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function initial(setup='pair',theme='storybook'){
 if(!own(SETUPS,setup)||!['storybook','noir'].includes(theme))throw Error('invalid setup');
 return {version:VERSION,setup,theme,cards:SETUPS[setup].cards.map((id,i)=>({id,x:SETUPS[setup].positions[i][0],y:SETUPS[setup].positions[i][1]}))};
}
export function restore(raw,setup,theme){
 if(!own(SETUPS,setup)||!['storybook','noir'].includes(theme)||raw?.version!==VERSION||raw.setup!==setup||raw.theme!==theme||!Array.isArray(raw.cards))return null;
 const ids=SETUPS[setup].cards;
 if(raw.cards.length!==ids.length||new Set(raw.cards.map(c=>c?.id)).size!==ids.length||raw.cards.some(c=>!c||!ids.includes(c.id)||!Number.isInteger(c.x)||!Number.isInteger(c.y)||c.x<CW/2||c.x>W-CW/2||c.y<CH/2||c.y>H-CH/2))return null;
 return {version:VERSION,setup,theme,cards:raw.cards.map(({id,x,y})=>({id,x,y}))};
}
export function move(state,id,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!state.cards.some(c=>c.id===id))return state;
 const p={id,x:clamp(Math.round(x),CW/2,W-CW/2),y:clamp(Math.round(y),CH/2,H-CH/2)};
 const c=state.cards.find(c=>c.id===id);
 if(c.x===p.x&&c.y===p.y&&state.cards.at(-1).id===id)return state;
 return {...state,cards:[...state.cards.filter(c=>c.id!==id),p]};
}
export const key=(setup,theme)=>'ba.sealed-puzzle-lab.v1:'+setup+':'+theme;
