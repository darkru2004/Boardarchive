// Official Crescendo rulebook pp.8–9, Pulse symmetry rule, pp.4–7/10–12 mechanics.
// Board coordinates use flat-top axial (q,r), with integer half-row y=2*r+q.
// C layout transcribed from official diagram: 26 spaces; central hole (3,0).
const build=(columns)=>Object.freeze(columns.flatMap((ys,q)=>ys.map(y=>Object.freeze([q,(y-q)/2]))));
export const C_CELLS=build([[2,4,6],[1,3,5,7],[0,2,4,6],[-1,1,5,7],[0,2,4,6],[1,3,5,7],[2,4,6]]);
// D: 25 spaces. Ordinary mask transcribed from official diagram p.9; the secondary review's count disagrees, so D is not yet exposed in setup.
export const D_CELLS=build([[2,4],[1,3,5],[2,4,6],[1,3,5,7],[2,4,6],[1,3,5,7],[0,2,4,6],[1,3]]);
export const D_ORDINARY=Object.freeze(D_CELLS.flatMap(([q,r],i)=>[[0,1],[0,2],[1,0],[1,2],[6,-3],[7,-3],[7,-2]].some(([a,b])=>a===q&&b===r)?[i]:[]));
const dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
export function makeGeometry(cells){
 const index=new Map(cells.map((p,i)=>[p.join(','),i]));
 const neighbors=Object.freeze(cells.map(([q,r])=>Object.freeze(dirs.map(([a,b])=>index.get([q+a,r+b].join(','))).filter(i=>i!==undefined))));
 return {cells,index,neighbors};
}
export function orientations(pattern,mirror=false){
 const out=[];
 for(const reflected of mirror?[false,true]:[false])for(let k=0;k<6;k++){
  const p=pattern.map(([q,r,stack])=>{if(reflected)[q,r]=[q,-q-r];for(let i=0;i<k;i++)[q,r]=[-r,q+r];return [q,r,stack]});
  if(!out.some(x=>JSON.stringify(x)===JSON.stringify(p)))out.push(p);
 }
 return out;
}
// Rules helpers only; no guessed card or tile definitions enter the playable deck.
export function whisperPoints(whispers,cubes){return whispers.reduce((n,id,i)=>n+(id==null?0:cubes[i]==null?2:5),0)}
export function sanctuaryPoints(board,neighbors,cell,colors){
 return 3*neighbors[cell].filter(i=>colors.includes(board[i].at(-1))).length;
}
export function canUseSanctuaryLastCube(card,held,colors){
 return !card.spirit&&!card.whisper&&held.placed===card.points.length-1&&colors.includes(card.pattern.find(([q,r])=>q===0&&r===0)?.[2]?.at(-1));
}
export function irrigationMask(board,neighbors,ordinary,exclude=[]){
 const excluded=new Set(exclude),normal=new Set(ordinary);
 return board.map((_,i)=>normal.has(i)||neighbors[i].some(j=>!excluded.has(j)&&board[j].at(-1)===1));
}
export function sanctuaryContinuation(stack,color,pattern){
 return stack.length<pattern.length&&stack.every((v,i)=>v===pattern[i])&&pattern[stack.length]===color;
}

// Data-independent sanctuary state machine. A tile is a verified {id,stack,colors}.
// A player holds {sanctuaries:[{id,cell:null|index,complete,animals:[]}], board,cubes,whispers?}.
// No placeholder definitions are supplied to live games.
export function sanctuaryMoves(player,tiles,color,cell){
 const stack=player.board[cell];
 if(!stack?.length||player.cubes[cell]!=null||player.whispers?.[cell]!=null)return [];
 const owned=player.sanctuaries??[],claimed=owned.find(x=>x.cell===cell);
 return owned.filter(x=>!x.complete&&(!claimed||claimed.id===x.id)&&(x.cell==null||x.cell===cell)&&sanctuaryContinuation(stack,color,tiles[x.id]?.stack??[])).map(x=>x.id);
}
export function advanceSanctuary(player,tiles,id,cell,color){
 if(!sanctuaryMoves(player,tiles,color,cell).includes(id))throw Error('illegal sanctuary placement');
 const held=player.sanctuaries.find(x=>x.id===id);
 held.cell=cell;player.board[cell].push(color);
 held.complete=player.board[cell].length===tiles[id].stack.length;
 return held;
}
export function sanctuaryCubeTargets(player,tiles,card,held){
 return (player.sanctuaries??[]).filter(s=>s.complete&&canUseSanctuaryLastCube(card,held,tiles[s.id].colors)).map(s=>s.id);
}
export function settleSanctuary(player,tiles,id,card,held){
 if(!sanctuaryCubeTargets(player,tiles,card,held).includes(id))throw Error('illegal sanctuary cube');
 const tile=player.sanctuaries.find(s=>s.id===id);held.placed++;tile.animals.push(card.id);
}
export function openCardSlots(player,cards){
 return Math.max(0,4-player.cards.filter(c=>c.placed<cards[c.id].points.length).length-(player.sanctuaries??[]).filter(s=>!s.complete).length);
}
export function whisperTargets(player,card,held,geometry){
 if(!card.whisper||held.placed>=2)return [];
 const blocked=new Set((player.sanctuaries??[]).filter(s=>s.cell!==null).map(s=>s.cell));
 const pats=orientations(card.pattern,!!card.mirror);
 return geometry.cells.flatMap(([q,r],i)=>player.whispers[i]!=null||blocked.has(i)?[]:pats.some(p=>p.every(([a,b,expected])=>{
  const at=geometry.index.get([q+a,r+b].join(','));if(at===undefined)return false;
  const st=player.board[at];return expected[0]===0?st.length===2&&st[1]===6&&[2,3,6].includes(st[0]):st.length===expected.length&&st.every((x,j)=>x===expected[j]);
 }))?[i]:[]);
}
export function settleWhisper(player,card,held,cell,geometry){
 if(!whisperTargets(player,card,held,geometry).includes(cell))throw Error('illegal whisper placement');
 player.whispers[cell]=card.id;held.placed++;
}
