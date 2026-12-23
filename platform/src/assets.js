// 설정 > 데이터 > ④ 자산 JSON: 게임마다 그림·소리·원작 문구를 JSON 하나로 내보내고, 어떤 자산 파일이든 한 버튼으로 가져온다.
// 형식 규칙은 sdk/core/assets.js 머리 주석, 원칙은 docs/AI-GAME-RULES.md 2장.
import { h, toast, downloadJson } from '../../sdk/src/ui.js';
import { exportGameAssets, exportCommonAssets } from '../../sdk/core/assets.js';
import { runAssetImport, assetCtx } from '../../sdk/src/sounds.js';

const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; };

export function assetCard(app, plainName) {
  const fin = h('input', { type: 'file', multiple: true, id: 'assetFile', style: 'display:none',
    onchange: async e => {
      const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
      try { await runAssetImport(app, fs, 'all'); app.render(); } catch (err) { toast(err.message); }
    } });
  const sel = h('select', { id: 'assetGame' }, h('option', { value: 'all' }, '공용 (본체 아트·소리·초상화·UI 틀·폰트)'),
    ...app.games.map(g => h('option', { value: g.id }, plainName(g.name))));
  return h('div', { class: 'paper taped', id: 'assetCard', style: '--r:.3deg' },
    h('h3', {}, '④ 자산 JSON', h('small', { style: 'margin-left:8px' }, '그림·소리·원작 문구')),
    h('div',{class:'muted',id:'archiveArtStatus',style:'margin-bottom:8px'},`본체 아트 ${[...app.portraits.keys()].filter(k=>k.startsWith('archive:')).length}/18 · boardarchive-ui-assets.json을 가져오면 적용됩니다.`),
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
