export function makeDiceImpact({fx=null,surface=()=> 'felt',clock=()=>performance.now(),fallback=null,vibrate=false}={}){
 let last=-Infinity;return e=>{const now=clock();if(now-last<45||!Number.isFinite(e.strength)||e.strength<.45)return;last=now;if(fx&&typeof fx.sfx==='function'){const pitch=Math.max(.65,Math.min(1.6,(surface()==='wood'?1.2:surface()==='leather'?.85:1)*(e.kind==='die'?1.2:1)*(.85+e.strength*.06)));fx.sfx(e.kind==='die'?'chip':'tap',{pitch});if(vibrate&&e.strength>4)fx.buzz?.(10)}else fallback?.impact(e,surface())};
}
