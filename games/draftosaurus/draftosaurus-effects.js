// Presentation only. Derive effects from resolved, seat-projected events.
import core from './draftosaurus-rules.js';
export function draftEffects(before,after,seat){
 if(!before||!after||after.turn!==before.turn+1||before.mode.side!==after.mode.side)return null;
 const e=after.events.find(x=>x.seat===seat);if(!e)return null;
 const type=core.sp(e.id),p=after.parks[seat],old=before.parks[seat];
 const cap={same:6,alternate:6,different:6,trio:3,pyramid:6}[e.area];
 const count=p.areas[e.area]?.filter(Boolean).length??0,prior=old.areas[e.area]?.filter(Boolean).length??0;
 const marine=Object.entries(p.marine).filter(([id,pos])=>pos>0&&pos>(old.marine[id]??0)&&Object.hasOwn(old.marine,id)).map(([id,pos])=>({id,from:old.marine[id],to:pos}));
 const hatch=e.hatch?Object.entries(p.areas).flatMap(([key,ids])=>ids.flatMap((id,i)=>id&&old.eggs.includes(id)&&!old.areas[key]?.includes(id)?[key==='pyramid'?key+':'+i:key]:[]))[0]??null:null;
 const anchor=e.area==='pyramid'?e.area+':'+e.slot:e.area;
 return {anchor,id:e.id,type,land:core.pens(after).find(x=>x[0]===e.area)?.[2]||null,water:e.area==='river',aerial:e.area.startsWith('m:'),pair:!!e.pair,hatch:!!e.hatch,hatchAnchor:hatch,marine,complete:!!cap&&count===cap&&prior<cap,delta:after.scores[seat].total-before.scores[seat].total,roundEnd:after.phase==='draft'&&after.round>before.round,round:after.round+1,done:after.phase==='done'};
}
export function playDraftEffects(fx,e,locate,scoreNode,{eventId='',roundBanner=true}={}){
 if(!fx||!e)return Promise.resolve();
 const jobs=[];const call=(name,...args)=>{try{const p=fx[name]?.(...args);if(p?.then)jobs.push(Promise.resolve(p).catch(()=>{}));return p}catch{return undefined}};
 const node=locate(e.anchor),level=fx.level??2;
 const audio=e.hatch?'reveal':e.pair||e.complete?'res.gain':e.type==='trex'&&!e.water?'hit.light':e.aerial?'card.slide':e.water?'tile.place':'tile.place';
 call('sfx',audio,{pitch:e.water?.8:e.type==='trex'?.85:1,gain:.8,eventId:eventId||undefined,subject:'placement'});
 if(!fx.on||level===0)return Promise.allSettled(jobs);
 const ground=locate(e.anchor,true,e.id);
 const nature=(n,kind,power=1,subject=kind)=>{if(n)call('play','nature',{el:n,kind,power,eventId:eventId?eventId+':nature:'+subject:undefined})};
 const label=(n,text,color='#ffe6a3',subject=text)=>{if(n)call('float',n,text,{color,size:20,dy:-35,dur:750,eventId:eventId||undefined,subject})};
 if(e.water)nature(ground,'splash',1.15,'placement');
 else if(e.aerial){nature(ground,'wind',1.1,'placement');if(level>=2)nature(ground,'stone',.65);}
 else if(e.type==='trex'){nature(ground,'earth',1.3,'placement');if(level>=2)nature(ground,e.land==='wood'?'leaf':'grass',.8);if(level>=3)call('buzz',15,{eventId:eventId||undefined,subject:'placement'});}
 else nature(ground,e.land==='wood'?'leaf':'grass',1,'placement');
 if(e.pair){nature(ground,'petal',1.1);label(node,'♥ 짝 완성','#ffcadc')}
 if(e.hatch){nature(ground,'hatch',1.15);const at=e.hatchAnchor?locate(e.hatchAnchor,true):ground;nature(at,'life',1.1,'hatched');label(e.hatchAnchor?locate(e.hatchAnchor):node,'부화!','#fff6c0')}
 // Limit simultaneous water effects to three actual moved pieces.
 if(e.marine.length){for(const move of [...e.marine].sort((a,b)=>b.to-a.to).slice(0,3)){const at=locate('marine:'+move.to,true,move.id);nature(at,'ripple',1.15,'marine:'+move.id)}label(node,'수로 통과 ×'+e.marine.length,'#bbf8ff');if(audio!=='res.gain')call('sfx','fx.sparkle',{gain:.55,eventId:eventId||undefined,subject:'marine'})}
 if(e.complete){nature(ground,'life',1.4,'complete');nature(ground,'petal',1.15,'complete-petals');label(node,'우리 완성!','#ffe5a0')}
 if(e.delta!==0){label(scoreNode,(e.delta>0?'+':'')+e.delta,e.delta>0?'#ffe6a3':'#ff8175','score');if(level>=2&&scoreNode)call('glow',scoreNode,e.delta>0?'#ffe4a0':'#ff8175')}
 if(e.roundEnd&&roundBanner)call('play','roundEnd',{text:'라운드 '+e.round,sub:'새로운 공룡을 받아요',color:'#d7edb0',eventId:eventId?eventId+':round':undefined});
 return Promise.allSettled(jobs);
}
