// Pure 4x4 geometry. Only ordinary resource construction; event-driven exceptions belong in the future rules engine.
export function orientations(pattern){
 const pts=pattern.split("/").flatMap((line,y)=>[...line].flatMap((r,x)=>r==="."?[]:[{x,y,r}]));
 if(!pts.length||pts.some(p=>!"WYRGS*X".includes(p.r)))throw new Error("Invalid pattern");
 const seen=new Map();
 for(const mirror of [1,-1])for(let rotation=0;rotation<4;rotation++){
 const transformed=pts.map(p=>{let x=p.x*mirror,y=p.y;for(let i=0;i<rotation;i++)[x,y]=[-y,x];return {x,y,r:p.r};});
 const minX=Math.min(...transformed.map(p=>p.x)),minY=Math.min(...transformed.map(p=>p.y));
 const normalized=transformed.map(p=>({x:p.x-minX,y:p.y-minY,r:p.r})).sort((a,b)=>a.y-b.y||a.x-b.x);
 const key=normalized.map(p=>`${p.x},${p.y}:${p.r}`).join(";");
 seen.set(key,normalized);
 }
 return [...seen.values()];
}

export function matchesResource(actual,expected){
 if(typeof actual!=="string"||actual.length!==1||!"WYRGS".includes(actual))return false;
 return expected==="*"||expected==="X"&&"WS".includes(actual)||actual===expected;
}

export function findMatches(board,pattern,size=4){
 if(!Number.isInteger(size)||size<1||board.length!==size*size)throw new Error("Invalid board");
 const found=new Map();
 for(const shape of orientations(pattern)){
 const w=1+Math.max(...shape.map(p=>p.x)),h=1+Math.max(...shape.map(p=>p.y));
 for(let y=0;y<=size-h;y++)for(let x=0;x<=size-w;x++){
 const cells=shape.map(p=>({index:(y+p.y)*size+x+p.x,expected:p.r}));
 if(cells.every(p=>matchesResource(board[p.index],p.expected))){
 const indices=cells.map(p=>p.index).sort((a,b)=>a-b);
 const key=cells.map(p=>`${p.index}:${p.expected}`).sort().join(";");
 found.set(key,{indices,cells,targets:indices});
 }
 }
 }
 return [...found.values()];
}

export function placeResource(board,index,resource){
 if(!Number.isInteger(index)||index<0||index>=board.length||board[index]!==null||!matchesResource(resource,resource))throw new Error("Illegal resource placement");
 const next=board.slice();next[index]=resource;return next;
}

export function buildOrdinary(board,pattern,indices,target,buildingId,size=4){
 if(typeof buildingId!=="string"||!buildingId||!Array.isArray(indices)||new Set(indices).size!==indices.length)throw new Error("Illegal construction");
 const key=indices.slice().sort((a,b)=>a-b).join(",");
 const match=findMatches(board,pattern,size).find(m=>m.indices.join(",")===key&&m.targets.includes(target));
 if(!match)throw new Error("Illegal construction");
 const next=board.slice();for(const i of match.indices)next[i]=null;
 next[target]={buildingId};return next;
}
