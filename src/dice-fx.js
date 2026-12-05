export function makeDiceImpact({fx=null,surface=()=> 'felt',clock=()=>performance.now(),fallback=null,vibrate=false}={}){
 let last=-Infinity;return e=>{const now=clock();if(now-last<45||!Number.isFinite(e.strength)||e.strength<.45)return;last=now;if(fx&&typeof fx.sfx==='function'){const pitch=Math.max(.65,Math.min(1.6,(surface()==='wood'?1.2:surface()==='leather'?.85:1)*(e.kind==='die'?1.2:1)*(.85+e.strength*.06)));fx.sfx(e.kind==='die'?'chip':'tap',{pitch});if(vibrate&&e.strength>4)fx.buzz?.(10)}else fallback?.impact(e,surface())};
}

/** V4 contact audio. Uses the common FX owner, mute and volume; no new audio context. */
export function makeDiceImpactV4({fx=null,surface=()=> 'felt',clock=()=>performance.now()}={}){
 const slots={floor:'dice.floor',wall:'dice.wall',die:'dice.clack',settle:'dice.settle'},last=new Map();
 let recent=[];
 return e=>{
   if(!fx||fx.on===false||!slots[e.kind]||!Number.isFinite(e.strength)||e.strength<.25)return;
   const now=clock(),key=e.kind+':'+e.id;
   if(now-(last.get(key)??-Infinity)<42)return;
   recent=recent.filter(t=>now-t<100);if(recent.length>=4)return;
   recent.push(now);last.set(key,now);if(last.size>64)last.delete(last.keys().next().value);
   const material=surface(),gain=Math.max(.12,Math.min(.92,.18+Math.sqrt(e.strength)*.18))*(e.kind==='settle'?.48:1);
   const pitch=Math.max(.65,Math.min(1.45,(e.kind==='die'?1:material==='wood'?1.16:material==='leather'?.94:.82)*(.88+Math.min(e.strength,7)*.045)*(1+((Number(e.id)||0)%5-2)*.035)));
   try{fx.sfx(slots[e.kind],{gain,pitch})}catch{}
 };
}
