// Pure geometry and immutable state for experimental physical cards. World units match rendered SVG.
export const W=1000,H=1200,CW=300,CH=420,VERSION=2;
export const MODES=['paper','transparent','mask'],FOLDS=['none','vertical','horizontal'],ROT=[0,90,180,270];
export const HOLES=[[55,58,42,42],[168,190,46,50],[105,315,78,40]];
const copy=c=>({...c});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function turn(x,y,r){switch(r){case 0:return [x,y];case 90:return [-y,x];case 180:return [-x,-y];case 270:return [y,-x];default:throw Error('rotation');}}
export function rect(c){
 if(c.part===0||c.fold==='vertical')return [0,0,150,420];
 if(c.part===1)return [150,0,150,420];
 if(c.fold==='horizontal')return [0,0,300,210];
 return [0,0,CW,CH];
}
export function dimensions(c){const [, ,w,h]=rect(c);return c.rotation%180?[h,w]:[w,h];}
export function offset(c){const [x,y,w,h]=rect(c);return turn(x+w/2-CW/2,y+h/2-CH/2,c.rotation);}
export function originalCenter(c){const [x,y]=offset(c);return [c.x-x,c.y-y];}
export function fit(c){const [w,h]=dimensions(c);return {...c,x:clamp(Math.round(c.x),w/2,W-w/2),y:clamp(Math.round(c.y),h/2,H-h/2)};}
export function full(id,x,y){return {id,base:id,x,y,rotation:0,face:'front',mode:'paper',fold:'none',part:null};}
export function initialFrom(s){return {version:VERSION,setup:s.setup,theme:s.theme,cards:s.cards.map(c=>full(c.id,c.x,c.y))};}
export function restoreLab(raw,setup,theme,ids){
 if(raw?.version!==VERSION||raw.setup!==setup||raw.theme!==theme||!Array.isArray(raw.cards)||raw.cards.length<ids.length||raw.cards.length>ids.length*2)return null;
 const cards=raw.cards;const valid=c=>c&&ids.includes(c.base)&&ROT.includes(c.rotation)&&['front','back'].includes(c.face)&&MODES.includes(c.mode)&&FOLDS.includes(c.fold)&&[null,0,1].includes(c.part)&&Number.isInteger(c.x)&&Number.isInteger(c.y)&&c.id===(c.part===null?c.base:c.base+'.'+c.part)&&(c.part===null||c.fold==='none')&&(c.fold==='none'||c.mode==='paper')&&fit(c).x===c.x&&fit(c).y===c.y;
 if(!cards.every(valid)||new Set(cards.map(c=>c.id)).size!==cards.length)return null;
 for(const id of ids){const p=cards.filter(c=>c.base===id);if(!(p.length===1&&p[0].part===null||p.length===2&&p.some(c=>c.part===0)&&p.some(c=>c.part===1)))return null;}
 return {version:VERSION,setup,theme,cards:cards.map(({id,base,x,y,rotation,face,mode,fold,part})=>({id,base,x,y,rotation,face,mode,fold,part}))};
}
export function replace(s,c,raise=false){const old=s.cards.find(q=>q.id===c.id);if(!old)return s;const n=fit(c);if(JSON.stringify(old)===JSON.stringify(n)&&(!raise||s.cards.at(-1).id===c.id))return s;return {...s,cards:raise?[...s.cards.filter(q=>q.id!==c.id),n]:s.cards.map(q=>q.id===c.id?n:q)};}
export function move(s,id,x,y){const c=s.cards.find(q=>q.id===id);return c&&Number.isFinite(x)&&Number.isFinite(y)?replace(s,{...c,x,y},true):s;}
export function canJoin(s,id,tolerance=28){
 const c=s.cards.find(q=>q.id===id);if(!c||c.part===null)return false;
 const other=s.cards.find(q=>q.base===c.base&&q.part===1-c.part);if(!other||other.rotation!==c.rotation||other.face!==c.face||other.mode!==c.mode)return false;
 const a=originalCenter(c),b=originalCenter(other);return Math.hypot(a[0]-b[0],a[1]-b[1])<=tolerance;
}
export function transform(s,id,op){
 const c=s.cards.find(q=>q.id===id);if(!c)return s;
 if(op==='rotate')return replace(s,{...c,rotation:(c.rotation+90)%360});
 if(op==='flip'&&c.part===null&&c.fold==='none')return replace(s,{...c,face:c.face==='front'?'back':'front'});
 if(op==='mode'&&c.part===null&&c.fold==='none')return replace(s,{...c,mode:MODES[(MODES.indexOf(c.mode)+1)%MODES.length]});
 if((op==='fold-v'||op==='fold-h')&&c.part===null&&c.mode==='paper'){
  const f=op==='fold-v'?'vertical':'horizontal';if(c.fold!=='none'&&c.fold!==f)return s;
  const [x,y]=originalCenter(c),n={...c,fold:c.fold===f?'none':f};const [dx,dy]=offset(n);return replace(s,{...n,x:x+dx,y:y+dy});
 }
 if(op==='split'&&c.part===null&&c.fold==='none'){
  const pieces=[0,1].map(part=>{const n={...c,id:c.base+'.'+part,part};const [dx,dy]=offset(n),[gx,gy]=turn(part===0?-18:18,0,c.rotation);return fit({...n,x:c.x+dx+gx,y:c.y+dy+gy});});
  return {...s,cards:s.cards.flatMap(q=>q.id===id?pieces:[q])};
 }
 if(op==='join'&&canJoin(s,id)){
  const other=s.cards.find(q=>q.base===c.base&&q.part===1-c.part),a=originalCenter(c),b=originalCenter(other);
  const n=fit({...c,id:c.base,part:null,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2});
  return {...s,cards:[...s.cards.filter(q=>q.base!==c.base),n]};
 }
 if(op==='lower'&&s.cards[0].id!==id)return {...s,cards:[c,...s.cards.filter(q=>q.id!==id)]};
 return s;
}
// SVG even-odd cut-outs are also the authoritative hole geometry for future validators.
export function maskPath(){return 'M0 0H300V420H0Z '+HOLES.map(([x,y,w,h])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z').join(' ');}
export function isHole(x,y){return HOLES.some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);}
export function foldMatrix(fold){return fold==='vertical'?'matrix(-1 0 0 1 300 0)':fold==='horizontal'?'matrix(1 0 0 -1 0 420)':'';}
export function localToWorld(c,x,y){const [a,b,w,h]=rect(c),[dx,dy]=turn(x-a-w/2,y-b-h/2,c.rotation);return [c.x+dx,c.y+dy];}
export function worldToLocal(c,x,y){const [a,b,w,h]=rect(c),[dx,dy]=turn(x-c.x,y-c.y,(360-c.rotation)%360);return [dx+a+w/2,dy+b+h/2];}
export const key=(setup,theme)=>'ba.sealed-puzzle-lab.v2:'+setup+':'+theme;
