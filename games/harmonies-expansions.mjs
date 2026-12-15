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
