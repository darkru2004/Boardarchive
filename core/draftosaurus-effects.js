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
 return {anchor,type,water:e.area==='river',aerial:e.area.startsWith('m:'),pair:!!e.pair,hatch:!!e.hatch,hatchAnchor:hatch,marine,complete:!!cap&&count===cap&&prior<cap,delta:after.scores[seat].total-before.scores[seat].total,roundEnd:after.phase==='draft'&&after.round>before.round,round:after.round+1,done:after.phase==='done'};
}
export function playDraftEffects(fx,e,locate,scoreNode,{eventId='',roundBanner=true}={}){
 if(!fx||!e)return Promise.resolve();
 const jobs=[];const call=(name,...args)=>{try{const p=fx[name]?.(...args);if(p?.then)jobs.push(Promise.resolve(p).catch(()=>{}));return p}catch{return undefined}};
 const node=locate(e.anchor),level=fx.level??2;
 const audio=e.hatch?'reveal':e.pair||e.complete?'res.gain':e.type==='trex'&&!e.water?'hit.light':e.aerial?'card.slide':e.water?'tile.place':'tile.place';
 call('sfx',audio,{pitch:e.water?.8:e.type==='trex'?.85:1,gain:.8,eventId:eventId||undefined,subject:'placement'});
 if(!fx.on||level===0)return Promise.allSettled(jobs);
 const ring=(n,color,power=1)=>{if(n)call('ring',n,{color,power})};
 const burst=(n,color,kind='star',count=8,spread=40)=>{if(n&&level>=2)call('burst',n,{color,kind,n:count,spread,dur:600})};
 const label=(n,text,color='#ffe6a3',subject=text)=>{if(n)call('float',n,text,{color,size:20,dy:-35,dur:750,eventId:eventId||undefined,subject})};
 if(e.water){ring(node,'#83e7ff',1.3);burst(node,['#80dfff','#d5f9ff'],'spark',12,44);}
 else if(e.aerial){ring(node,'#b5f7e9',1.15);burst(node,['#b6fff0','#ffffff'],'star',9,45);}
 else {if(node&&level>=2)call('dust',node,{color:'#e6cb96',n:7,power:.8});if(e.type==='trex'){ring(node,'#ff9a63',1.45);burst(node,['#ff975c','#ffdc9b'],'ember',9,45);if(level>=3)call('buzz',15,{eventId:eventId||undefined,subject:'placement'})}else ring(node,'#e7d6a9',.7)}
 if(e.pair){ring(node,'#ff86b5',1.35);burst(node,['#ff7eac','#ffe4b7'],'star',12,55);label(node,'♥ 짝 완성','#ffcadc')}
 if(e.hatch){const at=e.hatchAnchor?locate(e.hatchAnchor):node;ring(at,'#fff0a0',1.45);burst(at,['#fff0a0','#e9ffca','#ffffff'],'star',14,55);label(at,'부화!','#fff6c0')}
 // Limit simultaneous water effects to the three furthest moved pieces.
 if(e.marine.length){for(const move of [...e.marine].sort((a,b)=>b.to-a.to).slice(0,3)){const at=locate('marine:'+move.to);ring(at,'#70e9ff',1.2);burst(at,['#89dfff','#ffffff'],'spark',7,35)}label(node,'수로 통과 ×'+e.marine.length,'#bbf8ff');if(audio!=='res.gain')call('sfx','fx.sparkle',{gain:.55,eventId:eventId||undefined,subject:'marine'})}
 if(e.complete){if(node)call('glow',node,'#ffd76a');burst(node,['#ffd76a','#fff6cc'],'star',16,65);label(node,'우리 완성!','#ffe5a0')}
 if(e.delta!==0){label(scoreNode,(e.delta>0?'+':'')+e.delta,e.delta>0?'#ffe6a3':'#ff8175','score');if(level>=2&&scoreNode)call('glow',scoreNode,e.delta>0?'#ffe4a0':'#ff8175')}
 if(e.roundEnd&&roundBanner)call('play','roundEnd',{text:'라운드 '+e.round,sub:'새로운 공룡을 받아요',color:'#d7edb0',eventId:eventId?eventId+':round':undefined});
 return Promise.allSettled(jobs);
}
