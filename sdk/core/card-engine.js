export function cardAspect(value={width:5,height:7}) {
 const {width,height}=value||{};
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(width/height)||width/height<=0)throw new TypeError('invalid card aspect');
 return Object.freeze({width,height});
}

export function cardId(value){if(typeof value!=='string'||!value.trim()||value.length>256)throw new TypeError('invalid card id');return value;}

export function cardRect(v){if(!Array.isArray(v)||v.length!==4||v.some(n=>!Number.isFinite(n))||v[0]<0||v[1]<0||v[2]<=0||v[3]<=0||v[0]+v[2]>1+1e-9||v[1]+v[3]>1+1e-9)throw new TypeError('invalid card rect');return Object.freeze([...v]);}

export function cardArtRef(v){if(!v||!Number.isSafeInteger(v.slot)||v.slot<1||v.slot>999)throw new TypeError('invalid art slot');return Object.freeze({group:cardId(v.group),slot:v.slot});}

export function cardFit(v='contain'){if(!['contain','cover'].includes(v))throw new TypeError('invalid fit');return v;}

export function cardRotation(v=0){if(![0,90,180,270].includes(v))throw new TypeError('invalid rotation');return v;}

export function cardText(v){return typeof v==='string'?v.slice(0,4000):'';}

export function cardColor(v){return typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v)&&[4,5,7,9].includes(v.length)?v:undefined;}

export function cardDefinition(raw){
 if(!raw||typeof raw!=='object')throw new TypeError('invalid definition');
 const renderer=raw.renderer??'layers';if(!['image','layers','vector','custom'].includes(renderer))throw new TypeError('invalid renderer');
 const layers=raw.layers??[];if(!Array.isArray(layers)||layers.length>64)throw new TypeError('invalid layers');
 const seen=new Set();const out=layers.map(l=>{if(!l||!['art','text','number','icon'].includes(l.kind))throw new TypeError('invalid layer');const id=cardId(l.id);if(seen.has(id))throw new TypeError('duplicate layer');seen.add(id);let o={id,kind:l.kind,rect:cardRect(l.rect),fit:cardFit(l.fit),color:cardColor(l.color)};if(l.kind==='art')o.art=cardArtRef(l.art);else if(l.kind==='number'){if(!Number.isFinite(l.value))throw new TypeError('invalid number');o.value=l.value;}else o.text=cardText(l.text);return Object.freeze(o);});
 if(renderer==='image'&&!raw.art)throw new TypeError('image art required');
 const material=raw.material??'none';if(!['none','glare','holo','foil'].includes(material))throw new TypeError('invalid material');
 return Object.freeze({id:cardId(raw.id),aspect:cardAspect(raw.aspect),renderer,fit:cardFit(raw.fit),label:cardText(raw.label)||'카드',art:raw.art?cardArtRef(raw.art):null,back:raw.back?cardArtRef(raw.back):null,layers:Object.freeze(out),material,fallback:Object.freeze({label:cardText(raw.fallback?.label)||cardText(raw.label)||'카드',color:cardColor(raw.fallback?.color)})});
}

export function cardBack(raw){if(!raw||typeof raw!=='object')throw new TypeError('invalid back');return Object.freeze({id:cardId(raw.id),aspect:cardAspect(raw.aspect),art:raw.art?cardArtRef(raw.art):null,label:cardText(raw.label)||'비공개 카드',color:cardColor(raw.color),fit:cardFit(raw.fit)});}

export function cardView(raw){
 if(!raw||typeof raw!=='object'||!['front','back'].includes(raw.face))throw new TypeError('invalid face');
 const keys=raw.face==='back'?['id','face','backKey','aspect','rotation','selectable']:['id','face','definitionId','rotation','selectable','data'];
 if(Object.keys(raw).some(k=>!keys.includes(k)))throw new TypeError('unexpected card view field');
 const o={id:cardId(raw.id),face:raw.face,rotation:cardRotation(raw.rotation),selectable:raw.selectable===true};
 if(raw.face==='back'){o.backKey=cardId(raw.backKey??'common');if(raw.aspect!==undefined)o.aspect=cardAspect(raw.aspect);}
 else {o.definitionId=cardId(raw.definitionId);if(raw.data!==undefined){if(!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))throw new TypeError('invalid public data');const d=Object.create(null);for(const [k,v] of Object.entries(raw.data)){cardId(k);if(!['string','number','boolean'].includes(typeof v)&&v!==null||typeof v==='number'&&!Number.isFinite(v))throw new TypeError('invalid public field');d[k]=typeof v==='string'?cardText(v):v;}o.data=Object.freeze(d);}}
 return Object.freeze(o);
}

export function cardGeometry(aspect,rotation=0){const a=cardAspect(aspect),r=cardRotation(rotation),swap=r===90||r===270;return Object.freeze({aspect:swap?a.height/a.width:a.width/a.height,innerWidth:swap?a.width/a.height*100:100,innerHeight:swap?a.height/a.width*100:100,rotation:r});}

export function safeCardArt(value,base){
 if(typeof value!=='string'||!value||value.length>24*1024*1024||/[\u0000-\u0020\u007f\\]/.test(value))return null;
 if(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value))return value;
 if(value.startsWith('data:')||value.startsWith('//'))return null;
 try{const u=new URL(value,base),b=new URL(base);if(u.protocol==='blob:'&&u.origin===b.origin&&b.origin!=='null')return value;if((u.protocol==='http:'||u.protocol==='https:')&&u.origin===b.origin&&!u.username&&!u.password)return value;}catch{}
 return null;
}

export function indexCards(items,normalizer){const m=new Map();for(const raw of items??[]){const v=normalizer(raw);if(m.has(v.id))throw new TypeError('duplicate definition');m.set(v.id,v);}return m;}
