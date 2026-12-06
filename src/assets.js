// 설정 > 데이터 > ④ 자산 JSON: 게임마다 그림·소리·원작 문구를 JSON 하나로 내보내고, 어떤 자산 파일이든 한 버튼으로 가져온다.
// 형식 규칙은 core/assets.js 머리 주석, 원칙은 docs/AI-GAME-RULES.md 2장.
import { h, toast, downloadJson } from './ui.js';
import {isSafePortrait} from '../core/backup.js';

// Existing app artwork IDs, kept in their current import namespace.
export const ARCHIVE_ART_LABELS=Object.freeze({'logo-wide':'가로 로고','logo-emblem':'엠블럼','banner-pc':'PC 배너','banner-mobile':'모바일 배너','bg-main':'메인 배경','texture-panel':'패널 질감','icon-play':'게임 아이콘','icon-album':'도감 아이콘','icon-record':'기록 아이콘','icon-settings':'설정 아이콘','medal-bronze':'동메달','medal-silver':'은메달','medal-gold':'금메달','medal-locked':'잠긴 메달','frame-game':'게임 프레임','frame-favorite':'즐겨찾기 프레임','loading-pc':'PC 로딩','loading-mobile':'모바일 로딩'});
export function archiveArtInventory(portraits){return Object.entries(ARCHIVE_ART_LABELS).map(([id,label])=>({id,label,installed:isSafePortrait(portraits.get('archive:'+id))}));}
import { exportGameAssets, exportCommonAssets } from '../core/assets.js';
import { runAssetImport, assetCtx } from './sounds.js';

const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };

export function assetCard(app, plainName) {
  const fin = h('input', { type: 'file', multiple: true, id: 'assetFile', style: 'display:none',
    onchange: async e => {
      const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
      try { await runAssetImport(app, fs, 'all'); app.render(); } catch (err) { toast(err.message); }
    } });
  const sel = h('select', { id: 'assetGame' }, h('option', { value: 'all' }, '공용 (본체 아트·소리·초상화·UI 틀·폰트)'),
    ...app.games.map(g => h('option', { value: g.id }, plainName(g.name))));
  const archive=archiveArtInventory(app.portraits);
  return h('div', { class: 'paper taped', id: 'assetCard', style: '--r:.3deg' },
    h('h3', {}, '자산 가져오기·내보내기'),
    h('details',{id:'archiveArtInventory',class:'archive-art-inventory'},h('summary',{id:'archiveArtStatus'},'공용 아트 '+archive.filter(x=>x.installed).length+'/'+archive.length+'종 설치'),
      h('p',{class:'muted'},'미설치 항목은 기본 디자인으로 표시됩니다. 자산 JSON으로 설치하세요.'),
      h('div',{class:'archive-art-slots'},...archive.map(x=>h('div',{'data-archive-art':x.id,class:'archive-art-slot'},h('b',{},x.label),h('small',{class:x.installed?'asset-ready':'muted'},x.installed?'설치됨':'기본 표시'))))),
    h('div', { class: 'muted', style: 'margin-bottom:10px' }, '게임 하나의 그림·소리·원작 문구를 JSON 파일 하나로 옮겨요. 게임이 업데이트돼도 다시 넣을 필요 없어요. 가져오기는 예전 이미지 JSON·소리 팩·BGM 백업 파일도 그대로 받아요.'),
    h('div', { class: 'row wrap', style: 'gap:6px;align-items:center' }, sel,
      h('button', { class: 'btn go', id: 'btnExportAssets', onclick: async ev => {
        const b = ev.currentTarget, id = sel.value; b.disabled = true;
        try {
          const ctx = assetCtx(app), o = id === 'all' ? await exportCommonAssets(app.storage, ctx) : await exportGameAssets(app.storage, id, ctx);
          downloadJson(o, `boardarchive-assets-${id}-${stamp()}.json`);
          const nArt = Object.values(o.art || {}).reduce((a, l) => a + l.filter(Boolean).length, 0) + Object.keys(o.images || {}).length;
          toast(`그림 ${nArt}개 · 소리 ${Object.keys(o.sound || {}).length}칸${o.text ? ` · 문구 ${Object.keys(o.text).length}개` : ''}을 묶었어요`);
        } catch (err) { toast(err.message); }
        b.disabled = false;
      } }, '내보내기', h('small', {}, 'EXPORT'))),
    h('div', { class: 'row wrap', style: 'margin-top:8px' },
      h('button', { class: 'btn', id: 'btnImportAssets', onclick: () => fin.click() }, '자산 가져오기', h('small', {}, 'IMPORT'))),
    h('div', { class: 'muted', style: 'margin-top:8px' }, '여러 파일을 한꺼번에 골라도 돼요. 같은 칸은 새 파일로 바뀌고, 파일에 없는 칸은 그대로예요. 모르는 칸은 건너뛰고 알려 줘요.'), fin);
}
