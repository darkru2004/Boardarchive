// Refreshed expansion face transcription, stage 02. Provisional pending independent
// source comparison; never replace the classic IDs or use the 2017 rule set.
// W,U,G,R,K in all vectors.
export const MODULES=Object.freeze({city:1,post:2,stronghold:4,orient:8});
export const hasModule=(mask,name)=>!!(mask&MODULES[name]);
export function checkMask(mask){if(!Number.isInteger(mask)||mask<0||mask>15)throw Error('invalid Splendor module mask');return mask;}
const orient=[];
function add(lv,cost,pts,col,units,effect,sacrifice=null){
  const num=orient.filter(c=>c.lv===lv).length+1;
  orient.push(Object.freeze({id:'orient-'+lv+'-'+String(num).padStart(2,'0'),lv,deck:'orient',cost:cost&&Object.freeze(cost),pts,col,units,effect,sacrifice:sacrifice&&Object.freeze(sacrifice)}));
}
const v=(...a)=>a;
for(let i=0;i<5;i++)add(1,Array.from({length:5},(_,k)=>k===i?3:0),0,null,0,'virtualGold2');
for(const cost of [v(3,0,0,2,0),v(0,3,2,0,0),v(0,0,3,0,2),v(0,2,0,3,0),v(2,0,0,0,3)])add(1,cost,0,null,0,'copy');
[v(0,0,3,4,0),v(0,0,0,3,4),v(4,0,0,0,3),v(3,4,0,0,0),v(0,3,4,0,0)].forEach((cost,col)=>add(2,cost,1,col,2,'none'));
for(const cost of [v(4,3,0,0,1),v(0,4,0,1,3),v(3,1,4,0,0),v(1,0,3,4,0),v(0,0,1,3,4)])add(2,cost,1,null,0,'copyThenFree1');
[v(0,6,3,1,0),v(0,0,6,3,1),v(1,0,0,6,3),v(3,1,0,0,6),v(6,3,1,0,0)].forEach((cost,col)=>add(3,cost,1,col,1,'free2'));
[2,3,4,0,1].forEach((color,col)=>add(3,null,3,col,1,'none',{color,count:2}));
export const ORIENT=Object.freeze(orient);
const cities=[
 ['madrid',[12,v(3,0,3,3,3),0],[12,v(0,3,3,3,3),0]],
 ['amboise',[13,v(0,0,3,0,4),0],[13,v(0,0,0,4,3),0]],
 ['timbuktu',[13,v(3,4,0,0,0),0],[13,v(4,0,0,3,0),0]],
 ['delhi',[13,v(0,3,4,0,0),0],[14,v(2,2,2,2,2),0]],
 ['samarkand',[14,v(4,0,0,0,0),4],[14,v(0,0,0,0,4),4]],
 ['seoul',[15,v(0,0,0,0,0),5],[13,v(0,0,0,0,0),6]],
 ['krakow',[16,v(1,1,1,1,1),0],[17,v(0,0,0,0,0),0]]
];
export const CITIES=Object.freeze(cities.flatMap(([tile,...faces])=>faces.map(([pts,req,other],i)=>Object.freeze({id:tile+'-'+(i?'b':'a'),tile,side:i,pts,req:Object.freeze(req),other}))));
export const POSTS=Object.freeze([
 ['buy-gem',v(1,0,0,3,0)],['take-two-extra',v(2,0,0,0,0)],['gold-double',v(0,3,0,0,1)],['post-prestige',v(0,0,5,0,0)],['reserve-choice',v(0,0,0,0,3)]
].map(([id,req])=>Object.freeze({id,req:Object.freeze(req)})));
export const makeRegistry=base=>new Map([...base.map(c=>[c.id,{...c,deck:'base',units:1,effect:'none',sacrifice:null}]),...ORIENT.map(c=>[c.id,c])]);
export function chooseCities(rng){
  const ids=rng.shuffle(cities.map(c=>c[0])).slice(0,3);
  return ids.map(id=>rng.pick(CITIES.filter(c=>c.tile===id)).id);
}
