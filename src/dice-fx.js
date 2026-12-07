export function makeDiceImpact({fx=null,surface=()=> 'felt',clock=()=>performance.now(),fallback=null,vibrate=false}={}){
 let last=-Infinity;return e=>{const now=clock();if(now-last<45||!Number.isFinite(e.strength)||e.strength<.45)return;last=now;if(fx&&typeof fx.sfx==='function'){const pitch=Math.max(.65,Math.min(1.6,(surface()==='wood'?1.2:surface()==='leather'?.85:1)*(e.kind==='die'?1.2:1)*(.85+e.strength*.06)));fx.sfx(({floor:'dice.floor',wall:'dice.wall',die:'dice.clack',settle:'dice.settle'})[e.kind]||'dice.floor',{pitch});if(vibrate&&e.strength>4)fx.buzz?.(10)}else fallback?.impact(e,surface())};
}

/** Shared contact audio. Existing slots and FX owner; no additional audio context. */
const DIE_SOUND=Object.freeze({resin:[1,1],ivory:[.94,.88],wood:[.78,.82],metal:[1.18,1.12],stone:[.83,1.07],crystal:[1.25,.92]});
export function makeDiceImpactV4({fx=null,surface=()=> 'felt',material=()=> 'resin',clock=()=>performance.now()}={}){
 const slots={floor:'dice.floor',wall:'dice.wall',die:'dice.clack',settle:'dice.settle'},last=new Map();
 let recent=[];
 return e=>{
   if(!fx||typeof fx.sfx!=='function'||!slots[e.kind]||!Number.isFinite(e.strength)||e.strength<.25)return;
   const now=clock(),key=e.kind+':'+e.id;
   if(now-(last.get(key)??-Infinity)<42)return;
   recent=recent.filter(t=>now-t<100);if(recent.length>=4)return;
   recent.push(now);last.set(key,now);if(last.size>64)last.delete(last.keys().next().value);
   const tray=surface(),kind=material(),[tone,weight]=Object.hasOwn(DIE_SOUND,kind)?DIE_SOUND[kind]:DIE_SOUND.resin;
   const gain=Math.max(.12,Math.min(.92,(.18+Math.sqrt(e.strength)*.18)*weight))*(e.kind==='settle'?.48:1);
   const pitch=Math.max(.65,Math.min(1.45,tone*(e.kind==='die'?1:tray==='wood'?1.16:tray==='leather'?.94:.82)*(.88+Math.min(e.strength,7)*.045)*(1+((Number(e.id)||0)%5-2)*.035)));
   try{fx.sfx(slots[e.kind],{gain,pitch})}catch{}
 };
}
