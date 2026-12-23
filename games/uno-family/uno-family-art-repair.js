// Explicit, local-only recovery of previously approved UNO family PNG artwork.
// Recovery may be requested explicitly or by the UNO game art loader; never overwrite valid local artwork.
import {importImages,isSafePortrait} from '../../sdk/core/backup.js';
const ROOT='https://raw.githubusercontent.com/darkru2004/Boardarchive/57fa65ebcd356c6201dc0b8f7ea65e7c2572178e/';
const SLOTS=Object.freeze({
 "art:uno:icon-skip:01": "assets/uno-family/icon-skip.png",
 "art:uno:icon-reverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno:icon-draw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno:icon-wild:01": "assets/uno-family/icon-wild.png",
 "art:uno:icon-wild4:01": "assets/uno-family/icon-wild4.png",
 "art:uno-expansion:icon-skip:01": "assets/uno-family/icon-skip.png",
 "art:uno-expansion:icon-reverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno-expansion:icon-draw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno-expansion:icon-wild:01": "assets/uno-family/icon-wild.png",
 "art:uno-expansion:icon-wild4:01": "assets/uno-family/icon-wild4.png",
 "art:uno-expansion:icon-stack1:01": "assets/uno-family/icon-stack1.png",
 "art:uno-expansion:icon-stack2:01": "assets/uno-family/icon-stack2.png",
 "art:uno-expansion:icon-wildStack3:01": "assets/uno-family/icon-wildStack3.png",
 "art:uno-expansion:icon-wildStackNumber:01": "assets/uno-family/icon-wildStackNumber.png",
 "art:uno-expansion:icon-reverseDraw2:01": "assets/uno-family/icon-reverseDraw2.png",
 "art:uno-expansion:icon-reverseSkip:01": "assets/uno-family/icon-reverseSkip.png",
 "art:uno-expansion:icon-wildPowerReverse:01": "assets/uno-family/icon-wildPowerReverse.png",
 "art:uno-expansion:icon-wildNoU:01": "assets/uno-family/icon-wildNoU.png",
 "art:uno-expansion:icon-wildForceTrade:01": "assets/uno-family/icon-wildForceTrade.png",
 "art:uno-expansion:icon-wildPassHands:01": "assets/uno-family/icon-wildPassHands.png",
 "art:uno-expansion:icon-wildDoubleSpeed:01": "assets/uno-family/icon-wildDoubleSpeed.png",
 "art:uno-expansion:icon-revealHands:01": "assets/uno-family/icon-revealHands.png",
 "art:uno-expansion:icon-wildColorChallenge:01": "assets/uno-family/icon-wildColorChallenge.png",
 "art:uno-expansion:icon-wildRedirect:01": "assets/uno-family/icon-wildRedirect.png",
 "art:uno-expansion:icon-refreshHand:01": "assets/uno-family/icon-refreshHand.png",
 "art:uno-expansion:icon-wildBlockRebound:01": "assets/uno-family/icon-wildBlockRebound.png",
 "art:uno-expansion:icon-wildBlockDeflect:01": "assets/uno-family/icon-wildBlockDeflect.png",
 "art:uno-expansion:icon-swap1:01": "assets/uno-family/icon-swap1.png",
 "art:uno-all-wild:icon-wild:01": "assets/uno-family/icon-wild.png",
 "art:uno-all-wild:icon-wildDraw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno-all-wild:icon-wildDraw4:01": "assets/uno-family/icon-wild4.png",
 "art:uno-all-wild:icon-wildSkip:01": "assets/uno-family/icon-skip.png",
 "art:uno-all-wild:icon-wildReverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno-all-wild:icon-wildForcedSwap:01": "assets/uno-family/icon-wildForceTrade.png",
 "art:uno-no-mercy:icon-draw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno-no-mercy:icon-skip:01": "assets/uno-family/icon-skip.png",
 "art:uno-no-mercy:icon-reverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno-no-mercy:icon-draw4:01": "assets/uno-family/icon-draw4.png",
 "art:uno-spin:icon-skip:01": "assets/uno-family/icon-skip.png",
 "art:uno-spin:icon-reverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno-spin:icon-draw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno-spin:icon-wild:01": "assets/uno-family/icon-wild.png",
 "art:uno-spin:icon-wild4:01": "assets/uno-family/icon-wild4.png",
 "art:uno-golf:icon-reverse:01": "assets/uno-family/icon-reverse.png",
 "art:uno-golf:icon-skip:01": "assets/uno-family/icon-skip.png",
 "art:uno-golf:icon-draw2:01": "assets/uno-family/icon-draw2.png",
 "art:uno-expansion:icon-wildPassColor:01": "assets/uno-family/icon-wildPassColor.png",
 "art:uno-expansion:icon-trickWild:01": "assets/uno-family/icon-trickWild.png",
 "art:uno-expansion:icon-wildBlock:01": "assets/uno-family/icon-wildBlock.png",
 "art:uno-no-mercy:icon-skipEveryone:01": "assets/uno-family/icon-skipEveryone.png",
 "art:uno-no-mercy:icon-discardAll:01": "assets/uno-family/icon-discardAll.png",
 "art:uno-no-mercy:icon-wildColorRoulette:01": "assets/uno-family/icon-wildColorRoulette.png",
 "art:uno-no-mercy:icon-wildDiscardAll:01": "assets/uno-family/icon-wildDiscardAll.png",
 "art:uno-spin:icon-mark-spin:01": "assets/uno-family/icon-mark-spin.png",
 "art:uno-expansion:icon-mark-speed:01": "assets/uno-family/icon-mark-speed.png",
 "art:uno-no-mercy:icon-mark-replay:01": "assets/uno-family/icon-mark-replay.png",
 "art:uno:frame-red:01": "assets/uno-family/frame-red.png",
 "art:uno:frame-yellow:01": "assets/uno-family/frame-yellow.png",
 "art:uno:frame-green:01": "assets/uno-family/frame-green.png",
 "art:uno:frame-blue:01": "assets/uno-family/frame-blue.png",
 "art:uno:frame-wild:01": "assets/uno-family/frame-wild.png",
 "art:uno-expansion:frame-red:01": "assets/uno-family/frame-red.png",
 "art:uno-expansion:frame-yellow:01": "assets/uno-family/frame-yellow.png",
 "art:uno-expansion:frame-green:01": "assets/uno-family/frame-green.png",
 "art:uno-expansion:frame-blue:01": "assets/uno-family/frame-blue.png",
 "art:uno-expansion:frame-wild:01": "assets/uno-family/frame-wild.png",
 "art:uno-all-wild:frame-wild:01": "assets/uno-family/frame-wild.png",
 "art:uno-no-mercy:frame-red:01": "assets/uno-family/frame-red.png",
 "art:uno-no-mercy:frame-yellow:01": "assets/uno-family/frame-yellow.png",
 "art:uno-no-mercy:frame-green:01": "assets/uno-family/frame-green.png",
 "art:uno-no-mercy:frame-blue:01": "assets/uno-family/frame-blue.png",
 "art:uno-no-mercy:frame-wild:01": "assets/uno-family/frame-wild.png",
 "art:uno-spin:frame-red:01": "assets/uno-family/frame-red.png",
 "art:uno-spin:frame-yellow:01": "assets/uno-family/frame-yellow.png",
 "art:uno-spin:frame-green:01": "assets/uno-family/frame-green.png",
 "art:uno-spin:frame-blue:01": "assets/uno-family/frame-blue.png",
 "art:uno-spin:frame-wild:01": "assets/uno-family/frame-wild.png",
 "art:uno-golf:frame-red:01": "assets/uno-family/frame-red.png",
 "art:uno-golf:frame-yellow:01": "assets/uno-family/frame-yellow.png",
 "art:uno-golf:frame-green:01": "assets/uno-family/frame-green.png",
 "art:uno-golf:frame-blue:01": "assets/uno-family/frame-blue.png",
 "art:uno:back:01": "assets/uno-family/back-classic.png",
 "art:uno-expansion:back:01": "assets/uno-family/back-classic.png",
 "art:uno-all-wild:back:01": "assets/uno-family/back-all-wild.png",
 "art:uno-no-mercy:back:01": "assets/uno-family/back-deathmatch.png",
 "art:uno-spin:back:01": "assets/uno-family/back-spin.png",
 "art:uno-golf:back:01": "assets/uno-family/back-golf.png"
});
const pngUrl=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
export async function repairUnoFamilySymbols(app,onProgress=()=>{},{gameId=null,timeoutMs=12000,reload=true}={}){
 const registered=new Set(app.games.flatMap(g=>(g.art?.groups||[]).map(x=>'art:'+g.id+':'+x.id+':01')));
 const keys=Object.keys(SLOTS).filter(k=>registered.has(k)&&(!gameId||k.startsWith('art:'+gameId+':')));
 const rows=await app.storage.getMany('portraits',keys);
 const existing=new Map(rows.map(r=>[r.key,r.value]));
 const missing=keys.filter(k=>!isSafePortrait(existing.get(k)?.dataUrl));
 const groups=new Map();for(const k of missing){const p=SLOTS[k];if(!groups.has(p))groups.set(p,[]);groups.get(p).push(k);}
 const paths=[...groups.keys()],portraits={},failed=[];let completed=0;const deadline=Date.now()+timeoutMs;
 for(let i=0;i<paths.length;i+=4)await Promise.all(paths.slice(i,i+4).map(async p=>{
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),Math.max(1,deadline-Date.now()));
  try{
   if(Date.now()>=deadline)throw Error('Recovery deadline');
   const response=await fetch(ROOT+p,{signal:ctl.signal});if(!response.ok)throw Error('HTTP '+response.status);
   const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length<24||bytes.length>4*1024*1024||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))throw Error('Invalid PNG');
   const dataUrl=await pngUrl(new Blob([bytes],{type:'image/png'}));if(!isSafePortrait(dataUrl))throw Error('Invalid image data');
   for(const k of groups.get(p))portraits[k]={dataUrl,updatedAt:new Date().toISOString()};
  }catch(e){failed.push(p);}finally{clearTimeout(timer);completed++;onProgress(completed,paths.length);}
 }));
 // Recheck storage after network work, so concurrently installed artwork is never replaced.
 const latest=new Map((await app.storage.getMany('portraits',Object.keys(portraits))).map(r=>[r.key,r.value]));
 for(const k of Object.keys(portraits))if(isSafePortrait(latest.get(k)?.dataUrl))delete portraits[k];
 const summary=await importImages(app.storage,{format:'boardarchive-images',schemaVersion:1,data:{portraits}});
 if(reload)await app.loadPortraits();
 else for(const k of Object.keys(portraits)){const v=await app.storage.get('portraits',k);if(isSafePortrait(v?.dataUrl))app.portraits.set(k,v.dataUrl);}
 return {...summary,failed:failed.length,already:keys.length-missing.length,total:keys.length};
}
