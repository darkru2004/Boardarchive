// Independent C3 base topology. Edges N E S W; field halves clockwise from NW.
// Each entry: id, count, city groups, road groups, field groups, shield, monastery.
const rows=[
 ['A',2,[],['2'],['01234567'],0,1],['B',4,[],[],['01234567'],0,1],
 ['C',1,['0123'],[],[],1,0],['D',4,['0'],['13'],['27','3456'],0,0],
 ['E',5,['0'],[],['234567'],0,0],['F',2,['13'],[],['01','45'],1,0],['G',1,['13'],[],['01','45'],0,0],
 ['H',3,['0','2'],[],['2367'],0,0],['I',2,['0','3'],[],['2345'],0,0],
 ['J',3,['0'],['12'],['34','2567'],0,0],['K',3,['0'],['23'],['56','2347'],0,0],
 ['L',3,['0'],['1','2','3'],['27','34','56'],0,0],['M',2,['03'],[],['2345'],1,0],['N',3,['03'],[],['2345'],0,0],
 ['O',2,['03'],['12'],['34','25'],1,0],['P',3,['03'],['12'],['34','25'],0,0],
 ['Q',1,['013'],[],['45'],1,0],['R',3,['013'],[],['45'],0,0],['S',2,['013'],['2'],['4','5'],1,0],['T',1,['013'],['2'],['4','5'],0,0],
 ['U',8,[],['02'],['1234','0567'],0,0],['V',9,[],['23'],['56','012347'],0,0],
 ['W',4,[],['1','2','3'],['0127','34','56'],0,0],['X',1,[],['0','1','2','3'],['12','34','56','70'],0,0]
];
export const TILES=Object.fromEntries(rows.map(([id,count,c,r,f,shield,monastery])=>{
 const groups=[...c.map((p,i)=>({type:'city',ports:[...p].map(Number),shield:i===0?shield:0})),...r.map(p=>({type:'road',ports:[...p].map(Number)})),...f.map(p=>({type:'field',ports:[...p].map(Number)})),...(monastery?[{type:'monastery',ports:[]}]:[])];
 // A farm touches a city if their boundaries meet at a tile corner/edge endpoint.
 for(const g of groups.filter(g=>g.type==='field'))g.cities=groups.flatMap((c,i)=>c.type==='city'&&c.ports.some(d=>g.ports.includes((2*d+7)%8)||g.ports.includes((2*d+2)%8))?[i]:[]);
 const edges=Array.from({length:4},(_,i)=>c.some(p=>p.includes(i))?'city':r.some(p=>p.includes(i))?'road':'field');
 return [id,{id,count,edges,groups}];
}));
// C3.1 Big Box tile list p.22: each listed G marks one garden variant.
export const BASE_IDS=Object.freeze(Object.keys(TILES));
export const GARDEN_IDS=Object.freeze(['E','H','I','M','N','R','U','V']);
for(const id of GARDEN_IDS){const t=TILES[id];TILES[id+'-g']={...t,id:id+'-g',count:0,baseId:id,groups:[...t.groups,{type:'garden',ports:[]}]};}
export const START='D';
export const DIR=[[0,-1],[1,0],[0,1],[-1,0]];
export function rotated(id,r){const t=TILES[id];return {...t,edges:Array.from({length:4},(_,d)=>t.edges[(d-r+4)%4]),groups:t.groups.map(g=>({...g,ports:g.ports.map(p=>(p+(g.type==='field'?2*r:r))%(g.type==='field'?8:4))}))};}
export function validateTiles(){let n=0;for(const t of Object.values(TILES)){n+=t.count;for(let d=0;d<4;d++){const gs=t.groups.filter(g=>g.type==='city'||g.type==='road').filter(g=>g.ports.includes(d));if(gs.length!==Number(t.edges[d]!=='field'))throw Error('edge '+t.id);for(let p=2*d;p<2*d+2;p++){if(t.groups.filter(g=>g.type==='field'&&g.ports.includes(p)).length!==Number(t.edges[d]!=='city'))throw Error('field '+t.id+' '+p);}}}if(n!==72||BASE_IDS.length!==24)throw Error('inventory');return n;}
