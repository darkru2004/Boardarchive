import {cardId,cardText,cardAspect,cardView} from './card-engine.js';
import {layoutOptions} from './card-layout.js';
export function normalizeZone(raw,validateView=()=>{}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new TypeError('invalid zone');
 const keys=['id','role','label','layout','cards','count','backKey','aspect','order','selection','maxSelection','inspect','minCardPx','preferredCardPx','gap','minHitPx','overlap','fanAngle','lift','padding','columns'];
 if(Object.keys(raw).some(k=>!keys.includes(k)))throw new TypeError('unexpected zone field');
 const id=cardId(raw.id),role=raw.role??'custom',pile=role==='deck'||role==='discard';
 if(!['hand','deck','discard','market','tableau','combat','reserved','collection','custom'].includes(role))throw new TypeError('invalid zone role');
 const order=raw.order??(pile?'locked':'display'),selection=raw.selection??(pile?'none':'single'),inspect=raw.inspect??'none',maxSelection=raw.maxSelection??null;
 if(!['locked','display','intent'].includes(order)||!['none','single','multi'].includes(selection)||!['none','front','public-list'].includes(inspect)||maxSelection!==null&&(!Number.isSafeInteger(maxSelection)||maxSelection<0))throw new TypeError('invalid zone policy');
 if(!Array.isArray(raw.cards??[]))throw new TypeError('invalid cards');
 const ids=new Set(),cards=(raw.cards??[]).map(c=>{let v=cardView(c);if(ids.has(v.id))throw new TypeError('duplicate card in zone');ids.add(v.id);validateView(v);if(selection==='none'&&v.selectable)v=cardView({...v,selectable:false});return v;});
 const count=raw.count??null;
 if(count!==null&&(!Number.isSafeInteger(count)||count<cards.length))throw new TypeError('invalid public count');
 const backKey=cardId(raw.backKey??'common'),aspect=raw.aspect===undefined?null:cardAspect(raw.aspect);
 if(aspect&&((aspect.width/aspect.height)<.01||(aspect.width/aspect.height)>100))throw new TypeError('invalid zone aspect');
 const config=layoutOptions({mode:raw.layout??(pile?'stack':role==='market'?'grid':'row'),minCardPx:raw.minCardPx,preferredCardPx:raw.preferredCardPx??Math.max(84,raw.minCardPx??48),gap:raw.gap,minHitPx:raw.minHitPx,overlap:raw.overlap,fanAngle:raw.fanAngle,lift:raw.lift,padding:raw.padding,columns:raw.columns});
 return Object.freeze({id,role,label:cardText(raw.label),layout:config,order,selection,maxSelection,inspect,count,backKey,aspect,cards:Object.freeze(cards)});
}

export function normalizeEvent(raw,zones){
 if(!raw||typeof raw!=='object'||Object.keys(raw).some(k=>!['id','type','fromZone','toZone','cardIds','publicCount','power'].includes(k)))throw new TypeError('invalid event');
 const id=cardId(raw.id),type=raw.type;
 if(!['deal','draw','play','discard','shuffle','reveal','transfer','reorder','remove'].includes(type))throw new TypeError('unknown event');
 const out={id,type};
 for(const k of ['fromZone','toZone'])if(raw[k]!==undefined){out[k]=cardId(raw[k]);if(!zones.has(out[k]))throw new TypeError('unknown event zone');}
 if(raw.cardIds!==undefined){if(!Array.isArray(raw.cardIds))throw new TypeError('invalid event ids');const ids=raw.cardIds.map(cardId);if(new Set(ids).size!==ids.length)throw new TypeError('duplicate event card');out.cardIds=Object.freeze(ids);}
 if(raw.publicCount!==undefined){if(!Number.isSafeInteger(raw.publicCount)||raw.publicCount<0)throw new TypeError('invalid event count');out.publicCount=raw.publicCount;}
 if(raw.power!==undefined){if(![1,2,3].includes(raw.power))throw new TypeError('invalid event power');out.power=raw.power;}
 return Object.freeze(out);
}

export function normalizeSnapshot(raw,previous=null,validateView=()=>{}){
 if(!raw||typeof raw!=='object'||Object.keys(raw).some(k=>!['revision','zones','events','fullSync'].includes(k))||!Number.isSafeInteger(raw.revision)||raw.revision<0||!Array.isArray(raw.zones)||raw.fullSync!==undefined&&typeof raw.fullSync!=='boolean')throw new TypeError('invalid snapshot');
 if(previous&&raw.revision<=previous.revision)return null;
 const ids=new Set(),zoneIds=new Set(),zones=raw.zones.map(z=>{const v=normalizeZone(z,validateView);if(zoneIds.has(v.id))throw new TypeError('duplicate zone');zoneIds.add(v.id);for(const c of v.cards){if(ids.has(c.id))throw new TypeError('card in multiple zones');ids.add(c.id);}return v;});
 const animate=!!previous&&!raw.fullSync&&raw.revision===previous.revision+1;
 const eventZones=new Set([...zoneIds,...(previous?.zones??[]).map(z=>z.id)]);
 if(!Array.isArray(raw.events??[]))throw new TypeError('invalid events');
 const knownIds=new Set([...ids,...(previous?.zones??[]).flatMap(z=>z.cards.map(c=>c.id))]),eventIds=new Set();
 const events=(raw.events??[]).map(e=>{const v=normalizeEvent(e,eventZones);if(eventIds.has(v.id))throw new TypeError('duplicate event');eventIds.add(v.id);if(v.cardIds?.some(id=>!knownIds.has(id)))throw new TypeError('non-public event card');return v;});
 return Object.freeze({revision:raw.revision,zones:Object.freeze(zones),events:Object.freeze(animate?events:[]),animate});
}

// Presentation-only millimetre-like CSS depth, bounded to the previous 10px
// shadow budget. Unknown count never implies a stack of hidden cards.
export function publicPileThickness(count){
 if(!Number.isSafeInteger(count)||count<=1)return 0;
 if(count<=5)return count-1;
 if(count<=10)return 5;
 if(count<=20)return 6;
 if(count<=40)return 7;
 if(count<=80)return 8;
 return 10;
}
export function projectZone(zone){
 const scatter=zone.layout.mode==='scatter-stack'&&!zone.cards.some(c=>c.selectable),stack=(zone.layout.mode==='stack'||scatter)&&!zone.cards.some(c=>c.selectable),pile=zone.role==='deck'||zone.role==='discard';
 const top=zone.cards.at(-1)??null;
 // Public count does not create logical instances. A decorative back is rendered separately.
 const cards=scatter?zone.cards.slice(-5):stack?(top?[top]:[]):zone.cards.slice();
 return Object.freeze({cards:Object.freeze(cards),placeholder:stack&&!top&&zone.count!==null&&zone.count>0,depth:stack?Math.min(5,Math.max(0,(zone.count??(top?1:0))-1)):0,thickness:stack?publicPileThickness(zone.count):0,empty:zone.count===0||!pile&&!zone.cards.length,publicList:zone.inspect==='public-list'?Object.freeze(zone.cards.filter(c=>c.face==='front')):Object.freeze([])});
}
