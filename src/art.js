// 게임별 일러스트 슬롯: 사용자가 올린 그림을 portraits 칸에 `art:<게임id>:<그룹>:<번호>` 키로 저장한다.
// 게임은 ctx.art(그룹) → 그림 주소 배열만 받는다(없으면 빈 배열 → 게임이 기본 그림을 쓴다).
import { h, modal, toast, fileToCover } from './ui.js';
import {registeredArtNumber,requestedArtSlot} from '../core/art-slot.js';

export const artKey = (gameId, group, n) => `art:${gameId}:${group}:${String(n).padStart(2, '0')}`;
export function artList(app, gameId, group) {
  const pre = `art:${gameId}:${group}:`;
  return [...app.portraits.keys()].filter(k => k.startsWith(pre)).sort().map(k => app.portraits.get(k)).filter(v=>typeof v==='string');
}
// 번호 그대로의 칸 배열(빈 칸 null, 길이 = 가장 큰 번호). artList는 빈 칸을 건너뛰고 글자순(100번 이상에서 어긋남)이라
// 카드 번호 = 그림 번호인 그룹(젝스님트 cards 1~104 등)은 이것을 쓴다.
export function artSlots(app, gameId, group) {
  const pre = `art:${gameId}:${group}:`, out = [];
  for (const k of app.portraits.keys()) { if (!k.startsWith(pre)) continue; const n = Number(k.slice(pre.length)); if (Number.isInteger(n) && n >= 1 && n <= 999) out[n - 1] = typeof app.portraits.get(k)==='string'?app.portraits.get(k):null; }
  if(!out[0]&&['uno-expansion','uno-all-wild','uno-no-mercy','uno-spin','uno-golf'].includes(gameId)&&/^num-(?:[0-9]|plus|times)$/.test(group)){
    const shared=app.portraits.get(artKey('uno',group,1));if(typeof shared==='string')out[0]=shared;
  }
  return Array.from(out, x => x || null);
}
const slotsOf = (app, gameId, group) => {const pre=`art:${gameId}:${group.id}:`,num=k=>registeredArtNumber(k,pre,group.max);return [...app.portraits.keys()].filter(k=>num(k)!==null&&app.portraits.get(k)).sort((a,b)=>num(a)-num(b));};

// Manual game-art upload: transparent components retain alpha and full silhouette.
// Opaque illustrations keep the existing center-crop/JPEG behavior.
export async function fileToGameArt(file,w,h) {
  if (/^image\/(?:jpeg|jpg)$/i.test(file.type||'')) return fileToCover(file,w,h);
  const bitmap=await createImageBitmap(file);
  try {
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    const scale=Math.min(w/bitmap.width,h/bitmap.height);
    const dw=Math.max(1,Math.min(w,Math.round(bitmap.width*scale))),dh=Math.max(1,Math.min(h,Math.round(bitmap.height*scale)));
    const x=Math.floor((w-dw)/2),y=Math.floor((h-dh)/2);
    ctx.drawImage(bitmap,x,y,dw,dh);
    // Check only the drawn rectangle, not the letterbox.
    const data=ctx.getImageData(x,y,dw,dh).data;
    let alpha=false;for(let i=3;i<data.length;i+=4){if(data[i]<255){alpha=true;break;}}
    if(alpha)return cv.toDataURL('image/png');
    ctx.clearRect(0,0,w,h);
    const k=Math.max(w/bitmap.width,h/bitmap.height),sw=w/k,sh=h/k;
    ctx.drawImage(bitmap,(bitmap.width-sw)/2,(bitmap.height-sh)/2,sw,sh,0,0,w,h);
    return cv.toDataURL('image/jpeg',0.84);
  }finally{bitmap.close?.();}
}

async function saveArt(app, entry, grp, file, n) {
  const dataUrl = await fileToGameArt(file, grp.w, grp.h);
  const key = artKey(entry.id, grp.id, n);
  await app.storage.put('portraits', key, { dataUrl, updatedAt: new Date().toISOString() });
  app.portraits.set(key, dataUrl);
}
function freeSlot(app, entry, grp) {
  for (let n = 1; n <= grp.max; n++) if (!app.portraits.has(artKey(entry.id, grp.id, n))) return n;
  return null;
}

export async function openArtManager(app, entry) {
  if(app.loadGameArt&&!await app.loadGameArt(entry.id))return null;
  const groups = (entry.art && entry.art.groups) || [];
  let m;
  const body = h('div', { class: 'artm', id: 'artManager' });
  const redraw = () => {
    body.replaceChildren(
      h('h3', { style: 'margin:0 0 4px' }, `${entry.name.replace(/\s*\(.*\)\s*$/, '')} · 카드 일러스트`),
      h('div', { class: 'muted', style: 'margin-bottom:8px' }, '번호가 지정된 그림은 해당 슬롯에 저장돼요. 빈 칸은 기본 그림을 사용하며, 순환 사용 그룹만 예외예요. 번호가 있는 파일은 해당 칸을 교체합니다. 투명 그림은 PNG로 저장해 투명 영역을 유지합니다.'),
      h('div', { class: 'row wrap', style: 'gap:6px;margin-bottom:8px' },
        h('button', { class: 'btn small go', id: 'artBulk', onclick: () => bulk.click() }, '여러 장 한꺼번에'),
        h('small', { style: 'align-self:center' }, '파일 이름이 card-r-01.png 처럼 그룹 이름으로 시작하면 자동으로 분류해요')),
      ...groups.map(g => {
        const keys = slotsOf(app, entry.id, g);
        const one = document.createElement('input'); one.type = 'file'; one.accept = 'image/*'; one.multiple = g.max > 1; one.style.display = 'none';
        one.onchange = async e => {
          const files = [...e.target.files]; e.target.value = ''; let ok = 0, miss=0;
          for (const f of files) { const requested=requestedArtSlot(g,f.name);const n=requested===undefined?freeSlot(app,entry,g):requested;if(n==null){miss++;continue;}try{await saveArt(app,entry,g,f,n);ok++;}catch{miss++;} }
          toast(`${ok}장 저장 · ${miss}장 건너뜀`); redraw();
        };
        return h('div', { class: 'artg', 'data-g': g.id },
          h('div', { class: 'row', style: 'align-items:center;gap:6px' }, h('b', { class: 'grow' }, g.label), h('small', {}, `${keys.length}/${g.max}`),
            h('button', { class: 'btn small', onclick: () => one.click() }, g.max === 1 && keys.length ? '바꾸기' : '추가'), one),
          h('div', { class: 'muted', style: 'font-size:11px' }, `${g.hint || ''} · 권장 ${g.w * 1.5}×${g.h * 1.5}px (자동으로 ${g.w}×${g.h}로 줄여 저장)`),
          keys.length ? h('div', { class: 'row wrap', style: 'gap:6px;margin-top:5px' }, ...keys.map(k => h('div', { class: 'athumb', style: `background-image:url(${app.portraits.get(k)})`, 'data-k': k,title:'슬롯 '+Number(k.split(':').at(-1)) },
            h('span',{style:'position:absolute;left:0;bottom:0;background:#000b;color:white;padding:1px 4px;font-size:10px;border-radius:3px;pointer-events:none'},String(Number(k.split(':').at(-1)))),
            h('button', { class: 'ax', 'aria-label': '지우기', onclick: async () => { await app.storage.del('portraits', k); app.portraits.delete(k); redraw(); } }, '×')))) : null);
      }),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn go grow', onclick: () => m.close() }, '닫기')), bulk);
  };
  const bulk = document.createElement('input'); bulk.type = 'file'; bulk.accept = 'image/*'; bulk.multiple = true; bulk.style.display = 'none'; bulk.id = 'artBulkFile';
  bulk.onchange = async e => {
    const files = [...e.target.files]; e.target.value = ''; let ok = 0, miss = 0;
    const byLen = groups.slice().sort((a, b) => b.id.length - a.id.length);
    for (const f of files) {
      const name = f.name.toLowerCase().replace(/\.[a-z0-9]+$/, '');
      const g = byLen.find(x => {const id=x.id.toLowerCase();return name===id||name.startsWith(id+'-')||name.startsWith(id+'_');});
      if (!g) { miss++; continue; }
      const requested=requestedArtSlot(g,f.name);
      const n=requested===undefined?freeSlot(app,entry,g):requested;
      if (n == null) { miss++; continue; }
      try { await saveArt(app, entry, g, f, n); ok++; } catch { miss++; }
    }
    toast(`${ok}장 저장${miss ? ` · ${miss}장은 이름을 못 알아봤거나 자리가 없어요` : ''}`); redraw();
  };
  m = modal(body, { onClose: () => app.render() });
  redraw();
  return m;
}
