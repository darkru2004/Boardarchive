import {middleArt,middleImage,middleVisual,middleCardArt,middleSymbols,middleArtCss} from './middle-art.mjs';
import {baseArt,baseArtCss,renderBaseArtCard,hasV8Frames,isFrameV8} from './base-art.mjs';
// Duel presentation adapter: only public views and rule-approved intents cross this boundary.
import {createCardRenderer} from '../../../sdk/src/card-renderer.js';
import {createCardInspector} from '../../../sdk/src/card-inspector.js';
import {mountTokenEngine} from '../../../sdk/src/token-engine.js';
import {BoardSpace} from '../../../sdk/core/board-space.js';
import sevenLayouts from './data/layouts.mjs';
import {BoardDrag} from '../../../sdk/src/board-drag.js';
const pos={lindon:[46,47],arnor:[130,36],rhovanion:[263,57],enedwaith:[115,123],rohan:[235,137],gondor:[181,208],mordor:[339,168]};
const glyph={brown:'◆',grey:'◇',yellow:'●',blue:'★',red:'⚔',green:'✦',purple:'♜',senator:'♟'};
const match=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

const sevenRes={wood:'목',stone:'석',clay:'점',glass:'유',papyrus:'파'};
const sevenSci={triangle:'△',wheel:'⚙',quill:'✒',mortar:'⚗',sundial:'☀',globe:'◎',law:'⚖'};
function sevenMini(e){if(!e)return '';switch(e.op){
 case 'produce':return (sevenRes[e.resource]??e.resource)+' '+e.amount;
 case 'produce_choice':return e.resources.map(k=>sevenRes[k]??k).join('/')+' '+e.amount;
 case 'science':return (sevenSci[e.symbol]??'✦')+' 과학';
 case 'shields':return '⚔ '+e.amount;
 case 'vp':return '★ '+e.amount;
 case 'coins':return '주화 +'+e.amount;
 case 'trade_discount':return e.resources.map(k=>sevenRes[k]??k).join('/')+' '+'주화 '+e.price;
 case 'extra_turn':return '추가 턴';
 case 'coins_per_own':case 'coins_per_max_city':return '주화 보너스';
 case 'vp_per_max_city':case 'vp_richest_city':return '승점 보너스';
 default:return '';
 }}
function sevenCardCost(c){if(c.senator)return '의원 비용';const r=c.cost?.resources??{};return [c.cost?.coins?'●'+c.cost.coins:'',...Object.entries(r).map(([k,n])=>(sevenRes[k]??k)+n)].filter(Boolean).join(' ')||'무료';}
const css=`
.g-duel{--dw:clamp(35px,min(13.8vw,6.25vh),78px);--dh:calc(var(--dw)*1.4);--ds:calc(var(--dh)*.45);width:100%;max-width:1320px!important;gap:4px!important;padding:5px!important;background:radial-gradient(ellipse at 45% 35%,#594b33,#2e291f 85%)!important;border:1px solid #88724e;border-radius:10px}
.g-duel.g-duel-middle-earth{background:radial-gradient(ellipse at 45% 35%,#435943,#182b23 85%)!important}
.g-duel .duel-panel{background:#191b1580!important;border-color:#a18c605c!important;padding:4px 6px!important;min-width:0}
.g-duel .duel-seat{position:relative;display:flex;flex-wrap:wrap;gap:3px 6px;min-height:36px!important}
.g-duel .duel-seat strong{font-size:13px}.g-duel .duel-seat .duel-city{flex-basis:100%;display:flex;gap:3px;align-items:center;min-height:18px}
.g-duel .duel-city span{font-size:10px;border-radius:3px;padding:1px 4px;color:white;white-space:nowrap}
.g-duel .duel-draft{position:relative;height:calc(var(--dh) + var(--ds)*var(--rows) + 3px);width:100%;min-width:0;isolation:isolate}
.g-duel .duel-card{position:absolute;display:block!important;width:var(--dw)!important;height:var(--dh)!important;min-height:0!important;transform:translateX(-50%);padding:0!important;border:0!important;border-radius:5px!important;overflow:visible!important;background:transparent!important;touch-action:none}
.g-duel .duel-card:disabled{opacity:1!important;pointer-events:none}.g-duel .duel-card:enabled{outline:1.5px solid #e8ca7b;outline-offset:1px}.g-duel .duel-card[data-chosen=true]{outline:3px solid #fff0a8;z-index:20!important}
.g-duel .duel-card .ba-card{width:100%;height:100%}.g-duel .duel-card .ba-card-body{border:1px solid #c8b080;color:#fdf1da;box-shadow:0 2px 5px #000a}
.g-duel .duel-face{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:1px;padding:4%;border:1px solid #fff3;border-radius:6%;background:linear-gradient(150deg,#fff2,transparent 45%,#0003);overflow:hidden;color:#fff;text-shadow:0 1px 1px #0009}
.g-duel .duel-face b{width:100%;text-align:center;font-size:clamp(8px,15cqw,30px);line-height:1.06;overflow-wrap:anywhere}
.g-duel .duel-face .duel-symbol{font-size:clamp(12px,32cqw,85px);line-height:1}
.g-duel .duel-face small{font-size:clamp(7px,11cqw,22px);line-height:1.1;text-align:center;max-height:none;overflow:hidden;display:block}
.g-duel .duel-back-art{position:absolute;inset:8%;border:1px solid #c9b27c;border-radius:5%;display:grid;place-items:center;font-size:clamp(12px,28cqw,80px);color:#e4c990;box-shadow:inset 0 0 0 3px #342c23}
.g-duel .duel-dropbar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
.g-duel .duel-dropbar button{padding:4px 1px;min-height:29px;font-size:11px;background:#6e5734;border-color:#bda372}
.g-duel .duel-dropbar button[data-valid=true],.g-duel .duel-regions button[data-valid=true]{outline:2px solid #ffe181;background:#58734b}
.g-duel .duel-track{display:block!important}.g-duel .duel-military{display:grid;grid-template-columns:repeat(19,minmax(0,1fr));height:30px;align-items:stretch;gap:1px}
.g-duel .duel-military-cell{position:relative;font-size:8px;display:flex;align-items:flex-end;justify-content:center;background:#a0524933;padding:1px!important;overflow:visible}
.g-duel .duel-military-cell:nth-child(n+10){background:#688d6e44}.g-duel .duel-military-cell:nth-child(10){background:#d5c18a44}
.g-duel .duel-military-cell .duel-token-anchor{position:absolute;inset:0;display:flex;justify-content:center;align-items:center;pointer-events:none}
.g-duel .duel-progress{display:flex;gap:3px;align-items:center;justify-content:center;min-height:26px}.g-duel .duel-progress-item{display:flex;align-items:center;gap:2px;font-size:8px;min-width:0}
.g-duel .duel-token-anchor{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:22px;min-height:23px;padding:0!important;background:none!important}
.g-duel .duel-map{height:clamp(105px,16vh,210px);overflow:hidden;border-radius:6px;border:1px solid #9d8c65}
.g-duel .duel-regions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;margin-top:3px}
.g-duel .duel-regions button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-height:31px;font-size:9px;padding:2px;line-height:1.05;background:#314537;min-width:0}
.g-duel .duel-regions .duel-token-anchor{min-height:18px;min-width:17px}
.g-duel .duel-region-pieces{display:flex;gap:0;align-items:center;justify-content:center}
.g-duel .duel-ring{display:flex;align-items:center;justify-content:space-between;font-size:10px;margin-bottom:2px}
.g-duel .duel-ring-track{flex:1;height:8px;background:#70614c;position:relative;border-radius:5px;margin:0 6px}
.g-duel .duel-ring-track i{position:absolute;top:-3px;width:14px;height:14px;border-radius:50%;border:2px solid #f8de8d;background:#937b39;transform:translateX(-50%)}
.g-duel .duel-actions{max-height:104px!important;gap:3px!important}.g-duel .duel-actions button{min-height:29px;font-size:11px!important;padding:4px!important}
.g-duel .duel-speech{z-index:30!important;top:100%;left:6px;max-width:82%;box-shadow:0 2px 10px #0009}
.g-duel .duel-status{min-height:29px}.g-duel .duel-status button{min-height:27px;padding:3px 5px;font-size:11px}
.g-duel .duel-count{font-size:12px!important;display:inline-flex;align-items:center;gap:2px}
.g-duel .duel-detail{flex:1 1 100%;font-size:11px!important}.g-duel .duel-muted{font-size:10px!important}
.g-duel .ba-card-inspector{color:#fff;background:#282820}
@media(min-width:1000px){.g-duel{--dw:clamp(57px,7.5vh,90px);--ds:calc(var(--dh)*.48)}.g-duel .duel-body{display:grid!important;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:start;gap:7px}.g-duel .duel-status,.g-duel .duel-opponent,.g-duel .duel-seat:not(.duel-opponent){grid-column:1/-1}.g-duel .duel-draft{grid-column:1;grid-row:3/6}.g-duel .duel-track{grid-column:2;grid-row:3}.g-duel .duel-dropbar,.g-duel .duel-actions{grid-column:2}.g-duel .duel-map{height:235px}}

/* Seven Wonders only: the portrait board owns all remaining viewport height.
   Card aspect, logical covering graph, legal actions and asset IDs stay intact. */
@media(max-width:700px) and (orientation:portrait){
 .g-duel.g-7-wonders-duel{height:calc(100dvh - 10px - env(safe-area-inset-bottom));min-height:0;max-width:none!important;margin:0!important;padding:4px!important;gap:0!important;border-radius:6px}
 .g-7-wonders-duel .duel-body{display:flex!important;flex:1 1 0;min-height:0;min-width:0;flex-direction:column;gap:4px}
 .g-7-wonders-duel .duel-body>*{flex:0 0 auto;min-width:0}
 .g-7-wonders-duel .duel-status{padding-right:38px;min-height:44px;flex-wrap:wrap;justify-content:flex-start}
 .g-7-wonders-duel .duel-status strong{flex:1 1 auto}
 .g-7-wonders-duel .duel-status button,.g-7-wonders-duel .duel-dropbar button,.g-7-wonders-duel .duel-actions button{min-height:44px!important;font-size:12px!important}
 .g-7-wonders-duel .duel-draft{flex:1 1 0!important;height:auto!important;min-height:calc(44px + var(--rows)*15px);container-type:size}
 .g-7-wonders-duel .duel-draft[data-empty=true]{display:none}
 .g-7-wonders-duel .duel-draft .duel-card{
   --dw:max(1px,min(calc((100cqw - 8px - var(--duel-gaps)*2px)/var(--duel-cols)),calc((100cqh - 8px)/var(--duel-height-factor))));
   --dh:calc(var(--dw)*1.4);--ds:calc(var(--dh)*.45);--duel-pitch:calc(var(--dw) + 2px);
   --duel-offset:calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2);
 }
 .g-7-wonders-duel .duel-seat{min-height:48px!important}
 .g-7-wonders-duel .duel-city{flex-wrap:wrap}
 .g-7-wonders-duel .duel-progress{justify-content:space-around;flex-wrap:wrap}
 .g-7-wonders-duel .duel-progress-item{min-width:0;max-width:19%}
 .g-7-wonders-duel .duel-progress-item small{overflow-wrap:anywhere}
 .g-7-wonders-duel .duel-exp-header button{min-height:32px}
 .g-7-wonders-duel .duel-exp-cell{min-height:44px!important}
 .g-7-wonders-duel .duel-dropbar{grid-template-columns:repeat(4,minmax(0,1fr))}
 .g-7-wonders-duel .duel-dropbar:empty{display:none}
 .g-7-wonders-duel .duel-actions{max-height:min(122px,19dvh)!important;min-height:0;overflow:auto;align-content:start}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions{flex:1 1 0;max-height:none!important;align-content:center}
}

.g-7-wonders-duel .duel-owned-row{flex-basis:100%;display:flex;align-items:stretch;gap:3px;min-width:0;overflow-x:auto;overscroll-behavior-inline:contain;scrollbar-width:thin}
.g-7-wonders-duel .duel-owned-row button{flex:0 0 auto;min-width:65px;max-width:112px;min-height:44px;padding:3px 5px;font-size:11px;line-height:1.12;white-space:normal;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-owned-row .duel-owned-all{position:sticky;left:0;z-index:1;background:#373329;min-width:52px}
.g-7-wonders-duel .duel-owned-row .duel-owned-empty{font-size:11px;align-self:center;opacity:.8}
.g-7-wonders-duel .duel-owned-row .duel-wonder{border-color:#c9ad69;background:#54452c}
.g-7-wonders-duel .duel-wonder[data-built=true]{background:#45634b;border-color:#b7d49e}
.g-7-wonders-duel .duel-city span{font-size:11px}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-draft .duel-card{--ds:clamp(calc(var(--dh)*.45),calc((100cqh - var(--dh) - 8px)/max(1,var(--rows))),calc(var(--dh)*.85))}
 .g-7-wonders-duel .duel-seat{gap:2px 5px}
}

/* Seven-only playable table. The board owns layout; SDK keeps card/token/drag rendering. */
.g-7-wonders-duel .duel-face.seven-face{display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;gap:2%;padding:5%;background:linear-gradient(165deg,#ffffff20,#00000018);text-shadow:0 1px 1px #0008;text-align:center}
.g-7-wonders-duel .seven-face .seven-card-head{display:flex;justify-content:center;align-items:center;gap:3%;font-size:clamp(10px,20cqw,42px);font-weight:800;line-height:1;white-space:normal}
.g-7-wonders-duel .seven-face b{font-size:clamp(9px,14cqw,31px);line-height:1.05;word-break:keep-all;overflow-wrap:anywhere}
.g-7-wonders-duel .seven-face .seven-card-cost{align-self:center;font-size:clamp(8px,12cqw,27px);line-height:1.1;background:#0004;border-radius:4px;padding:4%;max-height:none}
.g-7-wonders-duel .seven-face .seven-card-effect{font-size:clamp(8px,11cqw,25px);line-height:1.15;max-height:none;display:block}
.g-7-wonders-duel .ba-card-inspector .seven-face .seven-card-effect{overflow:visible}
.g-7-wonders-duel .duel-card[data-face=front]:disabled .ba-card-body{filter:brightness(.73) saturate(.78)}
.g-7-wonders-duel .duel-card[data-face=front]:enabled .ba-card-body{box-shadow:0 0 0 1px #e6c87d,0 2px 6px #0009}
.g-7-wonders-duel .duel-peek{position:absolute;transform:translateX(-50%);background:transparent;border:0;padding:0;min-height:0;outline:none;width:var(--dw);height:var(--dh);touch-action:manipulation}
.g-7-wonders-duel .duel-peek:focus-visible{outline:2px solid #ffe7ad}
.g-7-wonders-duel .duel-seat{border-radius:5px;gap:2px 5px;align-items:center}
.g-7-wonders-duel .duel-seat .duel-city{gap:3px;flex-wrap:nowrap;overflow:auto;scrollbar-width:none;min-height:20px}
.g-7-wonders-duel .duel-city span{padding:2px 4px;font-size:11px;font-weight:650;flex:none}.g-7-wonders-duel .duel-progress-owned{min-height:24px;font-size:11px;padding:2px 4px;flex:none;background:#3e5e42}
.g-7-wonders-duel .duel-owned-row{gap:3px;scrollbar-width:none}
.g-7-wonders-duel .duel-owned-row button{min-height:44px;min-width:56px;max-width:94px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px;border-radius:4px}
.g-7-wonders-duel .duel-owned-row button small{font-size:10px;line-height:1;opacity:.96;max-height:unset}
.g-7-wonders-duel .duel-owned-row[data-owned="불가사의"] .duel-wonder{flex:1 0 55px;max-width:unset}
.g-7-wonders-duel .duel-owned-row .duel-owned-all{flex:0 0 45px;min-width:45px;font-size:10px}
.g-7-wonders-duel .duel-owned-row .duel-owned-empty{font-size:10px}
.g-7-wonders-duel .duel-track{padding:3px!important}
.g-7-wonders-duel .duel-military-label{display:flex;justify-content:space-between;font-size:10px;line-height:1.1;color:#e9d8b8}
.g-7-wonders-duel .duel-progress{gap:2px;flex-wrap:nowrap;min-height:28px}
.g-7-wonders-duel .duel-progress-item{display:flex;flex:1;gap:1px;justify-content:center;align-items:center;font-size:10px;padding:1px!important;max-width:none}
.g-7-wonders-duel .duel-progress-item small{font-size:10px;line-height:1.05;white-space:normal;word-break:keep-all}
.g-7-wonders-duel .duel-progress-item button{min-height:28px;font-size:10px;padding:0;background:none;border:0}
.g-7-wonders-duel .duel-dropbar.seven-dock{display:flex;flex-direction:column;gap:3px}
.g-7-wonders-duel .seven-select-line{display:flex;align-items:center;gap:5px;min-width:0}
.g-7-wonders-duel .seven-select-line .seven-selected{flex:1;min-width:0;line-height:1.2;font-size:12px}
.g-7-wonders-duel .seven-select-line .seven-selected small{display:block;font-size:11px;line-height:1.15;color:#e6d3a8;overflow-wrap:anywhere}.g-7-wonders-duel .seven-select-line .seven-selected small:last-child{color:#ffe4a2}
.g-7-wonders-duel .seven-select-line button{flex:none;min-width:56px;min-height:44px}
.g-7-wonders-duel .seven-drag-zones{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.g-7-wonders-duel .seven-drag-zones span{min-height:36px;display:grid;place-items:center;border:1px dashed #ac9365;border-radius:5px;background:#423829;color:#e9d8b8;font-size:11px;text-align:center}
.g-7-wonders-duel .seven-drag-zones span[data-valid=true]{background:#506c44;outline:2px solid #f6d481}
.g-7-wonders-duel .duel-actions{align-content:start}
.g-7-wonders-duel .duel-actions[data-phase=selected]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:none!important;overflow:visible}.g-7-wonders-duel .duel-actions[data-phase=selected]:has(.duel-wonder-action:nth-child(3)):not(:has(.duel-wonder-action:nth-child(4))){grid-template-columns:repeat(3,minmax(0,1fr))}
.g-7-wonders-duel .duel-actions[data-phase=selected] button{min-height:44px!important;font-size:12px!important}
.g-7-wonders-duel .duel-actions .duel-build-action{background:#436b48;border-color:#b0d093}
.g-7-wonders-duel .duel-actions .duel-sell-action{background:#745729;border-color:#debc70}
.g-7-wonders-duel .duel-actions .duel-wonder-action{background:#5c4a70;border-color:#bba1d7}
.g-7-wonders-duel .duel-action-unavailable{display:grid;place-items:center;font-size:11px;color:#f1c1b4;border:1px solid #a96c5b;border-radius:5px;padding:4px;text-align:center}
.g-7-wonders-duel .duel-actions[data-phase=idle]{max-height:32px!important;min-height:0}
.g-7-wonders-duel .duel-actions[data-phase=wonder-draft]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);align-content:stretch;max-height:none!important;overflow:auto}
.g-7-wonders-duel .duel-actions[data-phase=wonder-draft] .duel-prompt{grid-column:1/-1;grid-row:auto;align-self:center}
.g-7-wonders-duel .duel-draft-wonder{min-height:72px!important;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;background:#5b4831;border:1px solid #c0a370;border-radius:7px;text-align:center;padding:7px!important}
.g-7-wonders-duel .duel-draft-wonder strong{font-size:14px;line-height:1.15}
.g-7-wonders-duel .duel-draft-wonder span{font-size:11px;line-height:1.15}
.g-7-wonders-duel .duel-exp-dialog-card strong{color:#302516}
.g-7-wonders-duel .duel-exp-dialog-card p{color:#302516}
.g-7-wonders-duel dialog:not(.ba-card-inspector){width:min(94vw,600px)}
.g-7-wonders-duel dialog:not(.ba-card-inspector) button{min-height:44px;margin:2px}
.g-7-wonders-duel .duel-speech{top:100%;position:absolute}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-status{min-height:44px;flex-wrap:nowrap;gap:3px}
 .g-7-wonders-duel .duel-status strong{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .g-7-wonders-duel .duel-status button{font-size:10px!important;max-width:96px;white-space:normal;line-height:1.1}
 .g-7-wonders-duel .duel-body{gap:3px}
 .g-7-wonders-duel .duel-draft{min-height:calc(44px + var(--rows)*15px)}
 .g-7-wonders-duel .duel-draft .duel-peek{
   --dw:max(1px,min(calc((100cqw - 8px - var(--duel-gaps)*2px)/var(--duel-cols)),calc((100cqh - 8px)/var(--duel-height-factor))));
   --dh:calc(var(--dw)*1.4);--ds:clamp(calc(var(--dh)*.45),calc((100cqh - var(--dh) - 8px)/max(1,var(--rows))),calc(var(--dh)*.85));
   --duel-pitch:calc(var(--dw) + 2px);--duel-offset:calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2);
 }
 .g-7-wonders-duel .duel-exp-panel{display:grid;grid-template-columns:48px minmax(0,1fr);align-items:stretch;gap:3px}
 .g-7-wonders-duel .duel-exp-panel .duel-exp-header{display:flex;flex-direction:column;justify-content:center;align-items:center;font-size:9px;text-align:center;gap:0;line-height:1}
 .g-7-wonders-duel .duel-exp-panel .duel-exp-header button{min-height:30px;font-size:10px;padding:1px 2px}
 .g-7-wonders-duel .duel-exp-panel>.duel-exp-row{gap:2px}
 .g-7-wonders-duel .duel-exp-panel>.duel-exp-header:not(div){grid-column:1/-1;min-height:36px}
 .g-7-wonders-duel .duel-exp-cell{font-size:9px!important;min-height:44px!important;line-height:1.05}
 .g-7-wonders-duel .duel-exp-cell small{font-size:8px;line-height:1.05}
 .g-7-wonders-duel .duel-actions[data-phase=choice]{max-height:min(144px,20dvh)!important}
 .g-7-wonders-duel .duel-actions[data-phase=wonder-draft] .duel-prompt{grid-row:1;min-height:20px}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions[data-phase=wonder-draft]{grid-template-rows:24px repeat(2,minmax(72px,1fr));align-content:stretch}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions:not([data-phase=wonder-draft]){justify-content:center}
}
@media(min-width:1000px){
 .g-duel.g-7-wonders-duel{height:calc(100dvh - 16px);max-width:1450px!important}
 .g-7-wonders-duel .duel-body{flex:1;min-height:0;display:grid!important;grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);grid-template-rows:auto auto auto minmax(0,1fr) auto auto;align-items:start;gap:6px}
 .g-7-wonders-duel .duel-status{grid-column:1/-1;grid-row:1}
 .g-7-wonders-duel .duel-opponent{grid-column:1/-1;grid-row:2}
 .g-7-wonders-duel .duel-draft{grid-column:1;grid-row:3/5;height:100%;min-height:0;container-type:size;align-self:stretch}
 .g-7-wonders-duel .duel-draft[data-empty=true]{display:none}
 .g-7-wonders-duel .duel-draft .duel-card,.g-7-wonders-duel .duel-draft .duel-peek{
   --dw:max(1px,min(120px,calc((100cqw - 12px - var(--duel-gaps)*4px)/var(--duel-cols)),calc((100cqh - 10px)/var(--duel-height-factor))));
   --dh:calc(var(--dw)*1.4);--ds:clamp(calc(var(--dh)*.45),calc((100cqh - var(--dh) - 10px)/max(1,var(--rows))),calc(var(--dh)*.85));
   --duel-pitch:calc(var(--dw) + 4px);--duel-offset:calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2);
 }
 .g-7-wonders-duel .duel-track{grid-column:2;grid-row:3}
 .g-7-wonders-duel .duel-expansions{grid-column:2;grid-row:4}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent){grid-column:1/-1;grid-row:5}
 .g-7-wonders-duel .duel-dropbar{grid-column:1;grid-row:6}
 .g-7-wonders-duel .duel-actions{grid-column:2;grid-row:6}
 .g-7-wonders-duel .duel-actions[data-phase=wonder-draft]{grid-column:1;grid-row:3/5;height:100%;align-self:stretch}
}

@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-owned-row[data-empty=true]{display:none}
 .g-7-wonders-duel .duel-owned-row button{height:44px;min-height:44px;max-height:44px;overflow:hidden;line-height:1.1}
 .g-7-wonders-duel .duel-owned-row button small{white-space:nowrap;overflow:hidden;max-width:100%;text-overflow:ellipsis}
 .g-7-wonders-duel .duel-exp-panel .duel-exp-cell{height:48px;min-height:48px!important;max-height:48px;overflow:hidden}
 .g-7-wonders-duel .duel-exp-cell b,.g-7-wonders-duel .duel-exp-cell small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
 .g-7-wonders-duel .duel-exp-panel .duel-exp-header span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions[data-phase=wonder-draft]{grid-template-rows:24px repeat(2,minmax(64px,1fr));min-height:0}
 .g-7-wonders-duel .duel-draft-wonder{min-height:64px!important;overflow:auto}
}

@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-seat .duel-city{height:24px;min-height:24px;align-items:center;overflow-x:auto;overflow-y:hidden}
 .g-7-wonders-duel .duel-seat .duel-count{min-height:26px;max-height:30px}
 .g-7-wonders-duel .duel-seat .duel-count .duel-token-anchor{min-height:23px;height:23px}
 .g-7-wonders-duel .duel-owned-row{height:44px;min-height:44px}
 .g-7-wonders-duel .duel-progress{height:32px;min-height:32px;max-height:32px;align-items:center}
 .g-7-wonders-duel .duel-progress-item{min-width:0;min-height:0;height:30px;gap:0}
 .g-7-wonders-duel .duel-progress-item .duel-token-anchor{flex:0 0 17px;min-width:17px;min-height:20px;height:20px}
 .g-7-wonders-duel .duel-progress-item button{font-size:9px;line-height:1.1;min-height:28px;max-height:30px;overflow:hidden;overflow-wrap:anywhere}
 .g-7-wonders-duel .duel-actions[data-phase=choice]{max-height:108px!important;overflow:auto}
 .g-7-wonders-duel[data-duel-mode=combined] .duel-seat .duel-owned-row{flex:1 1 calc(50% - 3px);width:calc(50% - 3px);min-width:0}
 .g-7-wonders-duel[data-duel-mode=combined] .duel-owned-row[data-owned="불가사의"] .duel-wonder{flex:0 0 58px}
}
@media(max-width:700px) and (orientation:portrait) and (max-height:780px){
 .g-7-wonders-duel .duel-seat .duel-owned-row{flex:1 1 calc(50% - 3px);width:calc(50% - 3px);min-width:0}
 .g-7-wonders-duel .duel-owned-row[data-owned="불가사의"] .duel-wonder{flex:0 0 58px}
}

/* Color-group tableau: honest 5:7 cards, visible top effects, complete pile on tap. */
.g-7-wonders-duel .duel-owned-row.seven-stacks{--stack-height:74px;--stack-card-w:37px;--stack-step:10px;flex:1 1 100%;width:100%;height:var(--stack-height);min-height:var(--stack-height);max-height:var(--stack-height);display:flex;align-items:stretch;gap:3px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}
.g-7-wonders-duel .seven-stacks .duel-owned-all{min-width:44px;max-width:44px;flex:0 0 44px;height:100%;max-height:none;min-height:44px;align-self:stretch}
.g-7-wonders-duel .seven-stacks .seven-stack{position:relative;display:block;flex:1 0 44px;min-width:44px;max-width:80px;height:100%;min-height:44px;max-height:none;padding:0!important;border:0;background:none!important;overflow:hidden;isolation:isolate;white-space:normal;touch-action:pan-x}
.g-7-wonders-duel .seven-stack .seven-stack-card{position:absolute;left:50%;top:calc(1px + var(--stack-i)*var(--stack-step));width:var(--stack-card-w);height:calc(var(--stack-card-w)*1.4);transform:translateX(-50%);border:1px solid #d4bd91;border-radius:4px;background:var(--stack-color);color:#fff6e5;box-shadow:0 1px 3px #0008;display:block;overflow:hidden;pointer-events:none;box-sizing:border-box}
.g-7-wonders-duel .seven-stack-card .seven-stack-effect{display:block;font-size:9px;line-height:10px;max-width:100%;height:var(--stack-step);overflow:hidden;white-space:nowrap;text-align:center;background:#0003;font-weight:750}
.g-7-wonders-duel .seven-stack-card .seven-stack-title{display:block;font-size:9px;line-height:1.12;margin:2px 1px;overflow-wrap:anywhere;text-align:center}
.g-7-wonders-duel .seven-stack .seven-stack-count{position:absolute;right:0;bottom:0;border-radius:4px;background:#221b13;color:#ffebbb;border:1px solid #b9a179;font-size:10px;line-height:13px;padding:0 3px;z-index:5;pointer-events:none}
.g-7-wonders-duel .seven-stack:focus-visible{outline:2px solid #f6dc9b;outline-offset:-2px}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-owned-row.seven-stacks[data-empty=true]{display:none}
 .g-7-wonders-duel[data-duel-mode=combined] .duel-owned-row.seven-stacks{--stack-height:56px;--stack-card-w:28px;--stack-step:7px;flex:1 1 calc(50% - 3px);width:calc(50% - 3px)}
 .g-7-wonders-duel[data-duel-mode=combined] .seven-stack-effect{font-size:7px;line-height:7px}
 .g-7-wonders-duel[data-duel-mode=combined] .seven-stack-title{font-size:8px}
}
@media(max-width:700px) and (orientation:portrait) and (max-height:780px){
 .g-7-wonders-duel .duel-owned-row.seven-stacks{--stack-height:56px;--stack-card-w:28px;--stack-step:7px;flex:1 1 calc(50% - 3px);width:calc(50% - 3px)}
 .g-7-wonders-duel .seven-stack-effect{font-size:7px;line-height:7px}
 .g-7-wonders-duel .seven-stack-title{font-size:8px}
}
@media(min-width:1000px){
 .g-7-wonders-duel .duel-owned-row.seven-stacks{--stack-height:84px;--stack-card-w:44px;--stack-step:10px;flex:1 1 48%;width:48%}
 .g-7-wonders-duel .duel-owned-row[data-owned="불가사의"]{flex:1 1 48%;width:48%}
}

/* Phase 1: an open game table, not a dashboard. Seven only. */
.g-duel.g-7-wonders-duel{border:0!important;border-radius:0!important;background-color:#35291f!important;color:#fff4df;--seven-shade:linear-gradient(180deg,#17110e72 0%,#211a1440 28%,#20191026 62%,#17110e85 100%)}
.g-duel.g-7-wonders-duel[data-seven-bg]{background-image:var(--seven-shade),var(--seven-portrait)!important;background-size:cover!important;background-position:center!important}
@media(orientation:landscape){.g-duel.g-7-wonders-duel[data-seven-bg]{background-image:var(--seven-shade),var(--seven-landscape)!important}}
.g-duel.g-7-wonders-duel .duel-body>.duel-panel{background:transparent!important;background-image:none!important;border:0!important;border-image:none!important;box-shadow:none!important;border-radius:0!important}
.g-duel.g-7-wonders-duel .duel-body>.duel-panel::before,.g-duel.g-7-wonders-duel .duel-body>.duel-panel::after{content:none!important}
.g-7-wonders-duel .duel-seat{--seat-accent:#81c9ea;position:relative;gap:2px 5px;padding:2px 3px!important;text-shadow:0 1px 3px #000,0 0 6px #0008}
.g-7-wonders-duel .duel-seat.duel-opponent{--seat-accent:#e5a08d}
.g-7-wonders-duel .duel-seat .seven-avatar{box-sizing:border-box;flex:0 0 34px;width:34px!important;height:34px!important;border-radius:50%!important;overflow:hidden;border:2px solid var(--seat-accent)!important;box-shadow:0 1px 4px #0009;display:grid;place-items:center;color:#fff;background:#34291f}
.g-7-wonders-duel .seven-avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.g-7-wonders-duel .duel-seat>strong{font-size:13px;color:var(--seat-accent);flex:1 1 45px;min-width:0;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-seat>.duel-count{flex:0 0 auto;gap:3px;background:transparent!important;font-variant-numeric:tabular-nums}
.g-7-wonders-duel .duel-seat .duel-city{flex:1 1 100%;gap:3px;min-height:24px;height:auto;align-items:center;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.g-7-wonders-duel .duel-city .seven-resource{display:inline-flex;align-items:center;gap:2px;padding:1px 3px!important;border:0!important;background:transparent!important;box-shadow:none!important;font-variant-numeric:tabular-nums;min-height:22px}
.g-7-wonders-duel .seven-resource img{width:19px;height:19px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 2px #0009)}
.g-7-wonders-duel .seven-resource .seven-resource-value{padding:0!important;color:#fff4df;font-weight:800;font-family:var(--fd,system-ui);font-size:12px}
.g-7-wonders-duel .duel-city [data-duel-science]{background:#294d3baa!important;margin-left:auto}
.g-7-wonders-duel .duel-status{gap:4px;text-shadow:0 1px 3px #000}
.g-7-wonders-duel .duel-status strong{flex:1 1 auto;min-width:0;white-space:normal;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-status button{padding:2px 5px!important;line-height:1.1}
.g-7-wonders-duel .duel-track .duel-military-label{color:#fff0d0;text-shadow:0 1px 2px #000}
.g-7-wonders-duel .duel-draft{background:transparent!important;border:0!important;box-shadow:none!important}
.g-7-wonders-duel .duel-draft .duel-card[data-face=front]:disabled .ba-card-body{filter:brightness(.88) saturate(.92)}
.g-7-wonders-duel .duel-draft .duel-card:enabled{outline-offset:0}
@media(max-width:700px) and (orientation:portrait){
 .g-duel.g-7-wonders-duel{padding:2px 3px!important}
 .g-7-wonders-duel .duel-body{gap:2px}
 .g-7-wonders-duel .duel-status{min-height:44px;gap:2px;padding-right:36px}
 .g-7-wonders-duel .duel-status strong{font-size:11px;white-space:normal;overflow:visible}
 .g-7-wonders-duel .duel-seat{min-height:34px!important}
 .g-7-wonders-duel .duel-seat .duel-city{min-height:23px;height:23px}
 .g-7-wonders-duel .duel-draft .duel-card,.g-7-wonders-duel .duel-draft .duel-peek{--dw:max(1px,min(calc((100cqw - 4px - var(--duel-gaps)*2px)/var(--duel-cols)),calc((100cqh - 4px)/var(--duel-height-factor))));--ds:clamp(calc(var(--dh)*.45),calc((100cqh - var(--dh) - 4px)/max(1,var(--rows))),calc(var(--dh)*.85));--duel-offset:max(0px,calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2))}
}
@media(min-width:1000px){.g-7-wonders-duel .duel-seat .duel-city{flex:1 1 auto}.g-7-wonders-duel .duel-seat>strong{flex:0 1 auto}}

/* Table surfaces are game elements, not generic UI panels. */
.g-duel.g-7-wonders-duel .duel-status{border:0!important;border-image:none!important;box-shadow:none!important;background:none!important;border-radius:0!important;padding-left:5px}
.g-duel.g-7-wonders-duel .duel-seat{display:grid;grid-template-columns:34px repeat(5,minmax(0,1fr));align-items:center;column-gap:6px;row-gap:3px}
.g-7-wonders-duel .duel-seat>.seven-avatar{grid-column:1;grid-row:1}
.g-7-wonders-duel .duel-seat>strong{grid-column:2/5;grid-row:1;text-align:left}
.g-7-wonders-duel .duel-seat>.duel-count{grid-row:1;grid-column:5;min-height:25px;padding:0 3px;border:0!important;border-image:none!important;box-shadow:none!important}
.g-7-wonders-duel .duel-seat>.duel-count[data-duel-coin]{grid-column:6}
.g-7-wonders-duel .duel-seat>.duel-city{grid-column:1/-1;grid-row:2;width:100%;justify-content:space-between}
.g-7-wonders-duel .duel-seat>.duel-owned-row{grid-row:3;height:58px;min-height:58px;max-height:58px;width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;align-self:start}
.g-7-wonders-duel .duel-seat>.seven-stacks{--stack-height:58px;--stack-card-w:29px;--stack-step:7px;grid-column:1/4}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{grid-column:4/7}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-empty=true]{display:none}
.g-7-wonders-duel .duel-seat>.seven-stacks:has(+[data-empty=true]),.g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]+.duel-owned-row{grid-column:1/-1}
.g-7-wonders-duel .duel-seat>.duel-owned-row .duel-owned-all{background:#292019c4!important;border:0!important}
.g-7-wonders-duel .duel-seat>.duel-owned-row .duel-wonder{height:52px;min-height:44px;max-height:52px;flex:0 0 64px;background:#3c2c1bcc;border:1px solid #c2a47490}
.g-7-wonders-duel .duel-seat .seven-stack .seven-stack-effect{font-size:8px;line-height:var(--stack-step)}
.g-7-wonders-duel .duel-seat .seven-stack-title{font-size:8px}
.g-7-wonders-duel .duel-seat .duel-city .seven-resource{gap:1px;padding:0 1px!important}
.g-7-wonders-duel .duel-seat .duel-city .seven-resource img{width:20px;height:20px}
.g-7-wonders-duel .duel-seat .duel-city [data-duel-science]{margin-left:0}
.g-7-wonders-duel .duel-speech{position:absolute;top:100%;left:5px}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-seat{grid-template-columns:34px repeat(5,minmax(0,1fr))}
 .g-7-wonders-duel .duel-seat>.seven-stacks{grid-column:1/4}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{grid-column:4/7}
 .g-7-wonders-duel .duel-seat>.seven-stacks:has(+[data-empty=true]),.g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]+.duel-owned-row{grid-column:1/-1}
 .g-7-wonders-duel .duel-seat>.duel-city{font-size:10px;gap:1px}
 .g-7-wonders-duel .duel-seat>.duel-owned-row{height:54px;min-height:54px;max-height:54px}
 .g-7-wonders-duel .duel-seat>.seven-stacks{--stack-height:54px;--stack-card-w:28px}
}
@media(min-width:1000px){
 .g-7-wonders-duel .duel-seat{grid-template-columns:34px minmax(45px,1fr) minmax(30px,1fr) minmax(30px,1fr) auto auto minmax(240px,2fr)}
 .g-7-wonders-duel .duel-seat>.duel-city{grid-column:7;grid-row:1}
 .g-7-wonders-duel .duel-seat>.seven-stacks{grid-column:1/4}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{grid-column:4/8}
 .g-7-wonders-duel .duel-seat>.seven-stacks:has(+[data-empty=true]),.g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]+.duel-owned-row{grid-column:1/-1}
}

/* Legibility pass: paint only behind information, not across the entire illustration. */
.g-duel.g-7-wonders-duel{--seven-shade:linear-gradient(180deg,#17110ec2 0%,#17110e99 26%,#17110e30 49%,#17110e30 66%,#17110ebf 89%,#17110ee8 100%);font-family:system-ui,sans-serif!important}
.g-7-wonders-duel .duel-seat>strong,.g-7-wonders-duel .duel-count,.g-7-wonders-duel .duel-status strong{font-family:system-ui,sans-serif!important;font-weight:750;color:#fff7df!important;text-shadow:0 1px 3px #000,0 0 4px #000}
.g-7-wonders-duel .duel-seat>.duel-count{display:flex!important;align-items:center!important;justify-content:center;flex-wrap:nowrap!important;white-space:nowrap;min-width:0;font-size:13px!important}
.g-7-wonders-duel .duel-seat>.duel-count[data-duel-coin]{gap:3px}
.g-7-wonders-duel .duel-count[data-duel-coin] .duel-token-anchor{flex:0 0 24px!important;width:24px;min-width:24px;height:24px!important;min-height:24px!important}
.g-7-wonders-duel .duel-count[data-duel-coin]>span:last-child{font:800 15px/1 system-ui,sans-serif;color:#fff}
.g-7-wonders-duel .duel-city .seven-resource-value,.g-7-wonders-duel .duel-city [data-duel-science]{font:800 12px/1.15 system-ui,sans-serif!important;color:#fff}
.g-duel.g-7-wonders-duel .duel-body>.duel-track{background:#18130ed9!important;border-radius:5px!important;padding:3px 4px!important}
.g-7-wonders-duel .duel-military-label{font:700 10px/1.2 system-ui,sans-serif!important;color:#fff5df!important;margin-bottom:3px}
.g-7-wonders-duel .duel-military{height:29px;gap:1px}
.g-7-wonders-duel .duel-military-cell{color:#fff;font:700 10px/1 system-ui,sans-serif;background:#a23c35b8!important;border-radius:2px;align-items:flex-end;padding-bottom:2px!important;text-shadow:0 1px 2px #000}
.g-7-wonders-duel .duel-military-cell:nth-child(n+11){background:#245e8dc9!important}
.g-7-wonders-duel .duel-military-cell:nth-child(10){background:#98713d!important}
.g-7-wonders-duel .duel-military-cell[data-current=true]{outline:2px solid #fff0ab;outline-offset:-1px;z-index:2}
.g-7-wonders-duel .duel-military-cell .duel-token-anchor{top:-7px;bottom:auto;height:26px;min-height:26px;z-index:3}
.g-7-wonders-duel .duel-progress{min-height:34px;height:34px;max-height:34px}
.g-7-wonders-duel .duel-progress-item{min-width:0;gap:2px}
.g-7-wonders-duel .duel-progress-item button{font:700 10px/1.15 system-ui,sans-serif!important;color:#fff!important;text-shadow:0 1px 2px #000;word-break:keep-all;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-progress-item .duel-token-anchor{width:23px;min-width:23px;flex:0 0 23px}
.g-7-wonders-duel .duel-owned-row button{font-family:system-ui,sans-serif!important;font-weight:700;color:#fff8e7!important}
.g-7-wonders-duel .duel-seat>.duel-owned-row .duel-wonder{background:#302217ed!important}
.g-7-wonders-duel .duel-seat>.duel-owned-row .duel-wonder[data-built=true]{background:#23482fee!important}
.g-7-wonders-duel .duel-owned-row button small{white-space:normal!important;text-overflow:clip!important;font-size:10px!important;line-height:1.14;opacity:1;overflow-wrap:anywhere}
.g-7-wonders-duel .seven-selected{background:#17120eea;padding:6px 8px;border-radius:4px}
.g-7-wonders-duel .seven-select-line .seven-selected b{font:800 14px/1.2 system-ui,sans-serif!important;color:#fff}
.g-7-wonders-duel .seven-select-line .seven-selected small{font:600 12px/1.3 system-ui,sans-serif!important;color:#fff3cf!important}
.g-7-wonders-duel .seven-city-summary{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:3px;align-items:center;font:700 11px/1.1 system-ui,sans-serif;color:#fff}
.g-7-wonders-duel .seven-city-summary button{display:flex;align-items:center;justify-content:center;gap:2px;flex:1 1 0;min-width:0;min-height:25px!important;padding:3px 2px!important;font:700 10px/1.1 system-ui,sans-serif!important;color:#fff!important;border:1px solid #ffffff60;border-radius:4px;background:var(--city-color)!important;white-space:nowrap}
.g-7-wonders-duel .seven-city-summary button span{font-size:13px;font-weight:800}
.g-7-wonders-duel .seven-city-summary button[data-empty=true]{opacity:.75}
.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-city-summary{grid-row:4}
.g-7-wonders-duel .duel-seat.duel-opponent>.seven-city-summary{display:none}
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-draft{flex:1 1 0!important;min-height:calc(44px + var(--rows)*15px)}
 .g-7-wonders-duel .duel-draft .duel-card,.g-7-wonders-duel .duel-draft .duel-peek{--ds:calc(var(--dh)*.46);--duel-offset:max(0px,calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2))}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row{height:66px;min-height:66px;max-height:66px}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row .duel-wonder{height:64px;min-height:64px;max-height:64px}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks{--stack-height:66px}
 .g-7-wonders-duel .duel-actions[data-phase=idle]{display:none}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-city-summary{min-height:26px}
}

.g-7-wonders-duel .duel-draft .duel-card[data-face=front]:disabled{opacity:1!important}
.g-7-wonders-duel .duel-draft .duel-card[data-face=front]:disabled .ba-card-body{filter:saturate(.82) brightness(.94)}
.g-7-wonders-duel .seven-city-summary button:nth-child(2),.g-7-wonders-duel .seven-city-summary button:nth-child(6){color:#21180e!important}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-owned-all{flex:0 0 40px;min-width:40px;max-width:40px}
.g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]+.duel-owned-row[data-owned="불가사의"]>.duel-wonder{flex:1 1 0;min-width:0;max-width:none;font-size:11px!important;padding:2px!important}
.g-7-wonders-duel .seven-select-line .seven-selected{min-height:40px}
.g-7-wonders-duel .duel-status>strong{font-size:12px!important}

/* The V8 effect strip ends at 30.6%; 35% row pitch leaves a safe visible margin. */
@media(max-width:700px) and (orientation:portrait), (min-width:1000px){
 .g-7-wonders-duel .duel-draft[data-frame-layout=v8] .duel-card,.g-7-wonders-duel .duel-draft[data-frame-layout=v8] .duel-peek{--ds:calc(var(--dh)*.35);--duel-offset:max(0px,calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2))}
}

/* Seven: shared board camera, local DOM artwork layer. */
.g-7-wonders-duel .duel-draft.seven-map-mounted{overflow:hidden;touch-action:none;min-height:0;isolation:isolate}
.g-7-wonders-duel .seven-map-viewport{position:absolute;inset:0 36px 0 0;overflow:hidden;touch-action:none}.g-7-wonders-duel .seven-map-pan{position:absolute;inset:0;touch-action:none;z-index:0}
.g-7-wonders-duel .seven-map-world{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;z-index:1;--dw:100px;--dh:140px}
.g-7-wonders-duel .duel-draft.seven-map-mounted .seven-map-world .duel-card,.g-7-wonders-duel .duel-draft.seven-map-mounted .seven-map-world .duel-peek{--dw:100px;--dh:140px;pointer-events:auto;width:100px!important;height:140px!important}
.g-7-wonders-duel .duel-draft[data-map-moving=true] .seven-map-pan{z-index:3;cursor:grab}
.g-7-wonders-duel .seven-map-tools{position:absolute;bottom:3px;right:2px;display:flex;flex-direction:column;gap:2px;z-index:6}
.g-7-wonders-duel .seven-map-tools button{min-height:30px!important;min-width:30px;padding:3px 2px!important;font:700 11px/1 system-ui;background:#211b13ec!important;border:1px solid #bcaa83;color:#fff4d3}
.g-7-wonders-duel .seven-map-tools button[aria-pressed=true]{background:#376e86!important}
.g-7-wonders-duel .seven-map-mini{z-index:6;right:38px;top:3px;width:78px;height:56px;background:#201910dd}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{position:relative;display:block!important;padding:0!important;overflow:hidden;border-radius:4px;min-width:48px;max-width:none}
.g-7-wonders-duel .seven-wonder-thumb{position:relative;display:block;width:100%;height:100%;overflow:hidden;background:#543d26}
.g-7-wonders-duel .seven-wonder-thumb>img{width:100%;height:100%;object-fit:cover;display:block}
.g-7-wonders-duel .seven-wonder-title{position:absolute;left:0;right:0;bottom:0;background:#19130feb;color:#fff3d4;font:700 10px/1.12 var(--ufk,var(--fk,serif));padding:2px 1px;text-align:center;overflow-wrap:anywhere}
.g-7-wonders-duel .seven-wonder-built{position:absolute;right:2px;top:2px;padding:1px 4px;background:#265b37;color:#fff;border-radius:4px;font-size:12px}
.g-7-wonders-duel .seven-wonder-fallback{position:relative;width:100%;aspect-ratio:10/7;overflow:hidden;border-radius:5px;background:#493620}
.g-7-wonders-duel .seven-wonder-fallback img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.g-7-wonders-duel .seven-wonder-fallback strong{position:absolute;bottom:0;left:0;right:0;background:#23190de8;color:#fff4cf;padding:4px}
.g-7-wonders-duel .duel-draft-wonder>.duel-asset-wonder,.g-7-wonders-duel .duel-draft-wonder>.seven-wonder-fallback{width:100%;max-width:210px;height:auto;flex:0 1 auto}
.g-7-wonders-duel .duel-draft-wonder{min-width:0;padding:3px!important;gap:2px!important}
.g-7-wonders-duel .duel-draft-wonder>span{font-size:11px;line-height:1.15;overflow-wrap:anywhere}
.g-7-wonders-duel .duel-actions[data-phase=wonder-draft]{grid-template-rows:auto repeat(2,minmax(0,1fr))!important;align-items:stretch}
.g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions[data-phase=wonder-draft]{flex:1 1 0;min-height:0;overflow:auto}
@media(orientation:landscape) and (min-width:650px),(min-width:1000px){
 .g-duel.g-7-wonders-duel{height:calc(100dvh - 8px - env(safe-area-inset-bottom));width:100%;max-width:none!important;margin:0!important;padding:3px!important}
 .g-7-wonders-duel .duel-body{display:grid!important;flex:1;min-height:0;grid-template-columns:minmax(125px,23fr) minmax(0,54fr) minmax(125px,23fr);grid-template-rows:auto auto auto minmax(0,1fr) auto auto;gap:3px;align-items:stretch}
 .g-7-wonders-duel .duel-status{grid-column:1/-1;grid-row:1;min-height:32px;max-height:38px;padding-right:38px;flex-wrap:nowrap}
 .g-7-wonders-duel .duel-status button{min-height:30px!important}
 .g-7-wonders-duel .duel-body>.duel-muted{grid-column:2;grid-row:2;font-size:10px;text-align:center}
 .g-7-wonders-duel .duel-opponent{grid-column:1;grid-row:2/7}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent){grid-column:3;grid-row:2/7}
 .g-duel.g-7-wonders-duel .duel-seat{display:grid;grid-template-columns:30px minmax(0,1fr) auto;grid-template-rows:auto auto auto auto minmax(0,1fr);align-content:start;align-items:start;gap:4px;padding:4px!important;background:linear-gradient(#221b16df,#221b1688)!important;border-radius:4px!important;min-height:0}
 .g-7-wonders-duel .duel-seat>.seven-avatar{grid-column:1;grid-row:1;width:28px!important;height:28px!important}
 .g-7-wonders-duel .duel-seat>strong{grid-column:2;grid-row:1;font-size:11px;align-self:center}
 .g-7-wonders-duel .duel-seat>.duel-count:not([data-duel-coin]){grid-column:3;grid-row:1;align-self:center;font-size:10px!important}
 .g-7-wonders-duel .duel-seat>.duel-count[data-duel-coin]{grid-column:1/-1;grid-row:2;justify-content:flex-start}
 .g-7-wonders-duel .duel-seat>.duel-city{grid-column:1/-1;grid-row:3;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));height:auto!important;overflow:visible;gap:1px}
 .g-7-wonders-duel .duel-seat>.duel-city .seven-resource img{width:15px;height:15px}
 .g-7-wonders-duel .duel-seat>.duel-city .seven-resource-value{font-size:11px}
 .g-7-wonders-duel .duel-seat>.duel-city [data-duel-science]{font-size:9px!important}
 .g-7-wonders-duel .duel-seat>.seven-stacks{grid-column:1/-1!important;grid-row:4;width:100%;height:48px;min-height:48px;max-height:48px;--stack-height:48px;--stack-card-w:25px}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{grid-column:1/-1!important;grid-row:5;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(44px,1fr);height:auto!important;min-height:0;max-height:none;overflow:auto;gap:3px}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-owned-all{grid-column:1/-1;width:100%;max-width:none;min-height:22px;height:22px;position:static;font-size:10px}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{height:auto!important;min-height:44px!important;max-height:85px!important;aspect-ratio:10/7;width:100%;min-width:0}
 .g-7-wonders-duel .duel-seat>.seven-city-summary{display:none}
 .g-7-wonders-duel .duel-track{grid-column:2;grid-row:3}
 .g-7-wonders-duel .duel-draft{grid-column:2;grid-row:4;height:100%!important;min-height:0!important;align-self:stretch}
 .g-7-wonders-duel .duel-expansions{grid-column:2;grid-row:2;max-height:55px;overflow:auto}
 .g-7-wonders-duel .duel-dropbar{grid-column:2;grid-row:5}
 .g-7-wonders-duel .duel-actions{grid-column:2;grid-row:6}
 .g-7-wonders-duel .duel-actions[data-phase=idle]{display:none}
 .g-7-wonders-duel .duel-actions[data-phase=wonder-draft]{grid-column:2;grid-row:4/7;height:100%;align-self:stretch;overflow:auto}
 .g-7-wonders-duel .duel-actions[data-phase=selected] button{min-height:34px!important}
 .g-7-wonders-duel .duel-actions[data-phase=selected]{grid-template-columns:repeat(3,minmax(0,1fr))}
 .g-7-wonders-duel .seven-drag-zones span{min-height:30px}
 .g-7-wonders-duel .duel-draft-wonder>.duel-asset-wonder,.g-7-wonders-duel .duel-draft-wonder>.seven-wonder-fallback{max-width:130px}
 .g-7-wonders-duel .duel-military{height:24px}
 .g-7-wonders-duel .duel-progress{height:28px;min-height:28px;max-height:28px}
}

.g-7-wonders-duel .duel-body>.duel-draft[data-empty=true]{display:none!important}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"][data-empty=true]{display:none!important}
.g-7-wonders-duel .duel-draft-wonder>.duel-asset-wonder{min-height:0}
.g-7-wonders-duel .duel-exp-dialog-card>.seven-wonder-fallback{width:min(360px,85vw);margin:5px auto}
.g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-owned-all{color:#fff3d4}
@media(orientation:landscape) and (max-height:450px){
 .g-7-wonders-duel .seven-map-tools button{min-height:26px!important;font-size:10px}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{grid-auto-rows:minmax(34px,1fr)}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{min-height:34px!important;max-height:64px!important}
 .g-7-wonders-duel .duel-seat>.seven-stacks{height:42px;min-height:42px;max-height:42px;--stack-height:42px}
 .g-7-wonders-duel .duel-draft-wonder>span{font-size:10px}
}

/* Always fit the complete pyramid into the actual screen. Map controls use the military header, not card width. */
.g-7-wonders-duel .seven-map-viewport{inset:0!important;width:auto!important;max-width:none!important}
.g-7-wonders-duel .seven-map-world{max-width:none!important;max-height:none!important}
.g-7-wonders-duel .seven-map-tools{position:static!important;flex-direction:row!important;align-items:center;justify-content:center;gap:2px;min-width:0}
.g-7-wonders-duel .seven-map-tools button{min-width:26px!important;min-height:23px!important;height:23px!important;max-height:23px;padding:2px 4px!important;font-size:10px!important;white-space:nowrap}
.g-7-wonders-duel .duel-military-label{align-items:center;gap:4px;white-space:nowrap}
.g-7-wonders-duel .seven-map-mini{right:3px;top:3px}
.g-duel.g-7-wonders-duel dialog:not(.ba-card-inspector){position:fixed!important;inset:0!important;margin:auto!important;transform:none!important;translate:none!important;scale:none!important;box-sizing:border-box!important;width:min(calc(100vw - 20px),540px)!important;max-width:calc(100vw - 20px)!important;min-width:0!important;height:fit-content!important;max-height:calc(100dvh - 32px)!important;min-height:0!important;overflow-x:hidden!important;overflow-y:auto!important;padding:12px!important}
.g-7-wonders-duel dialog:not(.ba-card-inspector) .duel-exp-dialog-card{box-sizing:border-box!important;display:block;width:100%!important;max-width:100%!important;min-width:0!important;overflow:hidden;padding:6px!important}
.g-7-wonders-duel dialog:not(.ba-card-inspector)>h3,.g-7-wonders-duel dialog:not(.ba-card-inspector) p{overflow-wrap:anywhere;max-width:100%;min-width:0}
.g-7-wonders-duel dialog:not(.ba-card-inspector) .duel-exp-dialog-card>.duel-asset-wonder,.g-7-wonders-duel dialog:not(.ba-card-inspector) .duel-exp-dialog-card>.seven-wonder-fallback{width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;aspect-ratio:10/7;display:block;margin:4px auto!important}
.g-7-wonders-duel dialog:not(.ba-card-inspector)>button:last-child{display:block;width:100%;margin:6px 0 0!important}

/* One-line title scaled to its actual thumbnail width. */
.g-7-wonders-duel .seven-wonder-thumb{container-type:inline-size}
.g-7-wonders-duel .seven-wonder-title{white-space:nowrap!important;overflow:hidden!important;overflow-wrap:normal!important;word-break:keep-all!important;font-size:clamp(5px,min(14cqw,calc(92cqw / var(--wonder-name-units,8))),13px)!important;line-height:1.15;padding:2px 1px}
.g-7-wonders-duel .seven-wonder-nav{display:grid;gap:4px;margin-bottom:6px}
.g-7-wonders-duel .seven-wonder-nav-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
.g-7-wonders-duel .seven-wonder-nav-row>small{grid-column:1/-1;font-size:11px;color:#f9e9c8}
.g-7-wonders-duel .seven-wonder-nav-row>.seven-wonder-nav-button{display:block;position:relative;min-width:0!important;width:100%;min-height:0!important;height:auto;aspect-ratio:1.6;padding:0!important;margin:0!important;overflow:hidden}
.g-7-wonders-duel .seven-wonder-nav-button[data-current=true]{outline:2px solid #ffda79;outline-offset:-2px}
.g-7-wonders-duel dialog.seven-wonder-inspect>h3{margin:0 0 7px;font-size:16px}
.g-7-wonders-duel .seven-wonder-inspect-card p{margin:3px 0}
.g-7-wonders-duel dialog.seven-wonder-inspect .seven-wonder-inspect-card>.duel-asset-wonder{max-width:min(100%,calc(50dvh * 10 / 7))!important}
@media(orientation:landscape) and (min-width:550px){
 /* Center dominates; left/right cities remain compact and cannot impose track heights. */
 .g-duel.g-7-wonders-duel{height:calc(100dvh - 4px - env(safe-area-inset-bottom))!important;min-height:0!important;max-height:100dvh!important;padding:2px!important;gap:0!important;overflow:hidden}
 .g-7-wonders-duel .duel-body{display:grid!important;width:100%;height:100%;min-height:0;min-width:0;grid-template-columns:minmax(86px,16fr) minmax(0,68fr) minmax(86px,16fr);grid-template-rows:30px auto minmax(0,1fr) auto;gap:2px;align-items:stretch;overflow:hidden}
 .g-7-wonders-duel .duel-status{grid-column:1/-1;grid-row:1;min-height:0!important;height:30px!important;max-height:30px!important;padding:0 36px 0 3px!important}
 .g-7-wonders-duel .duel-status button{min-height:24px!important;height:26px!important}
 .g-7-wonders-duel .duel-opponent{grid-column:1;grid-row:2/5}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent){grid-column:3;grid-row:2/5}
 .g-duel.g-7-wonders-duel .duel-seat{min-height:0!important;max-height:100%;min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:2px;padding:3px!important}
 .g-7-wonders-duel .duel-seat>.seven-avatar{width:23px!important;height:23px!important;align-self:center}
 .g-7-wonders-duel .duel-seat>strong{text-align:center;flex:0 0 auto;font-size:10px!important;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .g-7-wonders-duel .duel-seat>.duel-count{min-height:16px!important;height:16px!important;flex:0 0 auto;justify-content:center!important;font-size:10px!important}
 .g-7-wonders-duel .duel-seat>.duel-city{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));flex:0 0 auto;gap:1px;min-height:0!important}
 .g-7-wonders-duel .duel-seat>.duel-city .seven-resource{padding:0!important;justify-content:center;gap:1px}
 .g-7-wonders-duel .duel-seat>.duel-city .seven-resource img{width:12px;height:12px}
 .g-7-wonders-duel .duel-seat>.duel-city .seven-resource-value{font-size:10px}
 .g-7-wonders-duel .duel-seat>.duel-city [data-duel-science]{font-size:8px!important;padding:0!important}
 .g-7-wonders-duel .duel-seat>.seven-stacks{flex:0 0 34px;height:34px;min-height:34px;max-height:34px;--stack-height:34px;--stack-card-w:20px;--stack-step:5px;width:100%!important}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]{flex:1 1 0;width:100%!important;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:18px repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:2px;min-height:0!important;max-height:none!important;height:auto!important;overflow:hidden;align-self:stretch;align-items:stretch}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-owned-all{min-height:0!important;height:18px!important;font-size:9px!important;padding:0!important}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{height:100%!important;min-height:0!important;max-height:none!important;aspect-ratio:auto!important;width:100%;min-width:0}
 .g-7-wonders-duel .duel-seat>.seven-city-summary{display:none!important}
 .g-7-wonders-duel .duel-track{grid-column:2;grid-row:2;min-height:0;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(65px,29%);grid-template-rows:20px 23px;gap:1px;align-items:center;padding:2px!important}
 .g-7-wonders-duel .duel-military-label{grid-column:1/-1;grid-row:1;margin:0!important;height:20px;font-size:9px!important}
 .g-7-wonders-duel .duel-military-label>span{padding:0!important}
 .g-7-wonders-duel .duel-military{grid-column:1;grid-row:2;height:22px!important}
 .g-7-wonders-duel .duel-progress{grid-column:2;grid-row:2;height:22px!important;min-height:0!important;max-height:22px!important;gap:1px;flex-wrap:nowrap}
 .g-7-wonders-duel .duel-progress-item{height:22px;flex:1;min-width:0;padding:0!important;gap:0}
 .g-7-wonders-duel .duel-progress-item button{position:absolute;width:100%;height:100%;min-height:0!important;opacity:0;padding:0}
 .g-7-wonders-duel .duel-progress-item{position:relative}
 .g-7-wonders-duel .duel-progress-item .duel-token-anchor{width:17px;min-width:0;flex:1;pointer-events:none}
 .g-7-wonders-duel .duel-draft{grid-column:2;grid-row:3;height:100%!important;min-height:0!important;max-height:none!important;align-self:stretch}
 .g-7-wonders-duel .duel-dropbar{grid-column:2;grid-row:4;min-height:0;align-self:end}
 .g-7-wonders-duel .duel-actions{grid-column:2;grid-row:4;min-height:0;align-self:end}
 .g-7-wonders-duel .duel-dropbar:empty,.g-7-wonders-duel .duel-actions[data-phase=idle],.g-7-wonders-duel .duel-actions:empty{display:none!important}
 .g-7-wonders-duel .duel-body:has(.duel-actions[data-phase=selected]) .duel-dropbar{grid-column:2;grid-row:4;align-self:start;padding-bottom:31px}
 .g-7-wonders-duel .duel-actions[data-phase=selected]{z-index:2;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px!important}
 .g-7-wonders-duel .duel-actions[data-phase=selected] button{min-height:28px!important;height:28px;padding:2px!important;font-size:10px!important}
 .g-7-wonders-duel .seven-select-line .seven-selected{min-height:0!important;padding:2px!important;line-height:1.05}
 .g-7-wonders-duel .seven-select-line .seven-selected b,.g-7-wonders-duel .seven-select-line .seven-selected small{font-size:10px!important;line-height:1.1!important}
 .g-7-wonders-duel .seven-select-line button{min-height:26px!important;min-width:38px;font-size:10px!important}
 .g-7-wonders-duel .seven-drag-zones span{min-height:25px!important}
 .g-7-wonders-duel .duel-actions[data-phase=wonder-draft]{grid-column:2;grid-row:3/5;height:100%;max-height:none!important;overflow:auto}
 .g-7-wonders-duel .duel-expansions{grid-column:2;grid-row:3;align-self:start;max-height:40px;overflow:auto;z-index:3;background:#211a13e8}
 .g-7-wonders-duel .duel-body:has(.duel-expansions) .duel-draft{margin-top:42px;height:calc(100% - 42px)!important}
 .g-7-wonders-duel .duel-body>.duel-muted{grid-column:2;grid-row:2;align-self:start;display:none}
 .g-7-wonders-duel dialog.seven-wonder-inspect{width:min(78vw,670px)!important}
 .g-7-wonders-duel dialog.seven-wonder-inspect[open]{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,2fr);gap:5px}
 .g-7-wonders-duel dialog.seven-wonder-inspect>h3{grid-column:1/-1}
 .g-7-wonders-duel .seven-wonder-nav{grid-column:1;grid-row:2;align-self:start}
 .g-7-wonders-duel .seven-wonder-nav-row{grid-template-columns:repeat(2,minmax(0,1fr))}
 .g-7-wonders-duel .seven-wonder-inspect-card{grid-column:2;grid-row:2}
 .g-7-wonders-duel dialog.seven-wonder-inspect>button:last-child{grid-column:1/-1}
}

@media(orientation:landscape) and (min-width:550px){
 .g-duel.g-7-wonders-duel .duel-body>.duel-track{display:grid!important;padding:2px!important;min-width:0;overflow:visible}
 .g-duel.g-7-wonders-duel .duel-body>.duel-draft{grid-column:2;grid-row:3;min-height:0!important;min-width:0}
 .g-duel.g-7-wonders-duel .duel-body>.duel-seat{min-height:0!important}
 .g-7-wonders-duel .seven-map-tools button{min-height:18px!important;height:18px!important;max-height:18px!important;font-size:9px!important}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-owned-all{grid-column:1/-1;max-width:none!important;width:100%!important}
 .g-7-wonders-duel .duel-seat>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{max-width:none!important}
 .g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]{display:none!important}
 .g-7-wonders-duel .duel-progress-item .duel-token-anchor{min-height:18px!important;height:18px!important}
 .g-7-wonders-duel .duel-actions[data-phase=choice]{grid-row:4;max-height:70px!important;overflow:auto}
 .g-7-wonders-duel .duel-body:has(.duel-draft[data-empty=true]) .duel-actions[data-phase=wonder-draft]{grid-row:3/5;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:20px minmax(0,1fr)!important}
 .g-7-wonders-duel .duel-draft-wonder{min-height:0!important;overflow:hidden}
}

/* Owned buildings use the existing artwork renderer, not a second card design. */
.g-7-wonders-duel .seven-stack-group{display:none}
.g-7-wonders-duel .seven-stack-art .duel-asset-face{width:100%;height:100%}
.g-7-wonders-duel .seven-stack-art .duel-asset-face .duel-asset-name{max-width:none}
.g-7-wonders-duel .seven-stack-art .duel-asset-face[data-frame-layout=v8] .duel-asset-name{font-size:clamp(4px,min(13cqw,calc(74cqw / var(--title-units,4))),14px)}
.g-7-wonders-duel .seven-stack-art .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-num{font-size:clamp(5px,16cqw,15px)!important}
.g-7-wonders-duel .seven-stack-art .duel-asset-face[data-frame-layout=v8] .duel-asset-effects .duel-asset-icon{width:17cqw;height:17cqw}
.g-7-wonders-duel .seven-stack[data-empty=true]{display:none}
@media(max-width:700px) and (orientation:portrait){
 .g-duel.g-7-wonders-duel .duel-body>.duel-draft.seven-map-mounted{flex:0 1 auto!important;height:calc((100vw - 18px) / var(--seven-draft-aspect,1.8))!important;min-height:0!important;width:100%;max-width:100%;align-self:stretch}
 .g-duel.g-7-wonders-duel .duel-body>.duel-seat:not(.duel-opponent){flex:1 1 auto!important;min-height:0!important;grid-template-rows:minmax(34px,1fr) auto auto auto;align-content:stretch;align-items:center;gap:3px}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-avatar,.g-7-wonders-duel .duel-seat:not(.duel-opponent)>strong,.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-count{grid-row:2}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-city{grid-row:3}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row[data-owned="불가사의"]{grid-column:1/-1!important;grid-row:4;display:flex;width:100%!important}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row[data-owned="불가사의"][data-empty=true]{display:none!important}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks{grid-column:1/-1!important;grid-row:1;display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;align-self:stretch;align-items:stretch;gap:2px;width:100%!important;height:100%!important;min-height:34px!important;max-height:none!important;overflow:hidden}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks:has(.seven-stack[data-color=senator]){grid-template-columns:repeat(8,minmax(0,1fr))}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks>.duel-owned-all{display:none!important}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks>.seven-stack{container-type:size;display:block!important;width:100%;height:100%;min-width:0!important;min-height:0!important;max-width:none!important;background:#201b16b8!important;border:1px solid #b29b7155;border-radius:4px}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack[data-empty=true]{background:#251e1877!important}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack-group{display:block;position:absolute;top:2px;left:0;right:0;font:700 9px/1.05 system-ui,sans-serif;color:#f5e3c1;white-space:nowrap;text-align:center;z-index:6}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack-card{--stack-card-w:max(1px,min(calc(100cqw - 4px),calc((100cqh - 14px) / (1.4 + (var(--stack-visible,1) - 1)*.49))));--stack-step:calc(var(--stack-card-w)*.49);top:calc(12px + var(--stack-i)*var(--stack-step));border:0;background:var(--stack-color)}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack-count{font-size:11px;line-height:13px}
 .g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack[data-empty=true] .seven-stack-count{left:0;right:0;bottom:0;margin:auto;width:max-content;background:none;border:0;color:#b7a58b}
}

/* The two normal turn states reserve the same action footprint. Selecting a card
   changes contents, never the height of the pyramid or owned-building storage. */
@media(max-width:700px) and (orientation:portrait){
 .g-7-wonders-duel .duel-body:has(.duel-actions:is([data-phase=idle],[data-phase=selected]))>.duel-dropbar.seven-dock{box-sizing:border-box!important;height:48px!important;min-height:48px!important;max-height:48px!important;flex:0 0 48px!important;justify-content:center;overflow:hidden}
 .g-7-wonders-duel .duel-body:has(.duel-actions:is([data-phase=idle],[data-phase=selected]))>.duel-actions{box-sizing:border-box!important;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-flow:column;grid-auto-rows:minmax(0,1fr);height:36px!important;min-height:36px!important;max-height:36px!important;flex:0 0 36px!important;align-items:stretch;gap:2px!important;overflow:hidden}
 .g-7-wonders-duel .duel-actions[data-phase=idle]>.duel-muted{grid-column:1/-1;align-self:center;text-align:center;font-size:10px!important;line-height:1.2}
 .g-7-wonders-duel .duel-actions[data-phase=selected]>button{height:36px!important;min-height:0!important;max-height:36px!important;min-width:0!important;padding:2px!important;font-size:10px!important;line-height:1.1;overflow-wrap:anywhere}
 .g-7-wonders-duel .duel-actions[data-phase=selected]>.duel-action-unavailable,.g-7-wonders-duel .duel-actions[data-phase=selected]>.duel-muted{min-width:0;align-self:center;font-size:9px!important;line-height:1.1;overflow-wrap:anywhere}
 .g-7-wonders-duel .seven-select-line{height:100%;min-height:0;overflow:hidden}
 .g-7-wonders-duel .seven-select-line .seven-selected{height:100%;min-height:0!important;padding:3px 5px!important;overflow:hidden}
 .g-7-wonders-duel .seven-select-line .seven-selected b,.g-7-wonders-duel .seven-select-line .seven-selected small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px!important;line-height:1.2!important}
 .g-7-wonders-duel .seven-select-line button{height:42px;min-height:0!important}
}
@media(orientation:landscape) and (min-width:550px){
 .g-7-wonders-duel .duel-body:has(.duel-actions:is([data-phase=idle],[data-phase=selected]))>.duel-dropbar.seven-dock{height:66px!important;min-height:66px!important;max-height:66px!important;box-sizing:border-box!important;align-self:stretch;padding:0 0 30px!important;justify-content:center;overflow:hidden}
 .g-7-wonders-duel .duel-body:has(.duel-actions:is([data-phase=idle],[data-phase=selected]))>.duel-actions{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-auto-flow:column;height:28px!important;min-height:28px!important;max-height:28px!important;align-self:end;overflow:hidden}
 .g-7-wonders-duel .duel-actions[data-phase=idle]>.duel-muted{grid-column:1/-1;align-self:center;text-align:center}
 .g-7-wonders-duel .duel-actions[data-phase=selected]>button{min-width:0!important;min-height:0!important;height:28px!important;overflow-wrap:anywhere;line-height:1.05}
 .g-7-wonders-duel .duel-actions[data-phase=selected]>.duel-action-unavailable{font-size:9px!important;line-height:1.1;align-self:center}
 .g-7-wonders-duel .seven-select-line{height:100%;min-height:0;overflow:hidden}
 .g-7-wonders-duel .seven-select-line .seven-selected b,.g-7-wonders-duel .seven-select-line .seven-selected small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
}

/* Fixed game windows: no content-driven resizing during an age or a normal turn. */
@media(max-width:700px) and (orientation:portrait){
 .g-duel.g-7-wonders-duel{--seven-owned-h:clamp(66px,12dvh,92px);--seven-opp-row:48px;--seven-wonder-h:54px}
 .g-duel.g-7-wonders-duel .duel-body>.duel-draft.seven-map-mounted{flex:1 1 0!important;height:auto!important;min-height:0!important;max-height:none!important}
 .g-duel.g-7-wonders-duel .duel-body>.duel-seat:not(.duel-opponent){flex:0 0 auto!important;grid-template-rows:var(--seven-owned-h) 34px 24px var(--seven-wonder-h);align-content:start}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.seven-stacks{height:var(--seven-owned-h)!important;min-height:var(--seven-owned-h)!important;max-height:var(--seven-owned-h)!important}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent) .seven-stack-card{--stack-card-w:max(1px,min(calc(100cqw - 4px),calc((100cqh - 16px)/2.38)));--stack-step:calc(var(--stack-card-w)*.49)}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row[data-owned="불가사의"]{height:var(--seven-wonder-h)!important;min-height:var(--seven-wonder-h)!important;max-height:var(--seven-wonder-h)!important}
 .g-duel.g-7-wonders-duel .duel-seat:not(.duel-opponent)>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{height:calc(var(--seven-wonder-h) - 2px)!important;min-height:0!important;max-height:calc(var(--seven-wonder-h) - 2px)!important}
 .g-duel.g-7-wonders-duel .duel-body>.duel-opponent{flex:0 0 auto!important;grid-template-rows:34px 24px var(--seven-opp-row)}
 .g-duel.g-7-wonders-duel .duel-opponent>.seven-stacks{grid-column:1/4!important;grid-row:3;display:flex!important;width:100%!important;--stack-height:var(--seven-opp-row);--stack-card-w:25px;height:var(--seven-opp-row)!important;min-height:var(--seven-opp-row)!important;max-height:var(--seven-opp-row)!important}
 .g-duel.g-7-wonders-duel .duel-opponent>.duel-owned-row[data-owned="불가사의"]{grid-column:4/7!important;grid-row:3;height:var(--seven-opp-row)!important;min-height:var(--seven-opp-row)!important;max-height:var(--seven-opp-row)!important;width:100%!important}
 .g-duel.g-7-wonders-duel .duel-opponent>.duel-owned-row[data-owned="불가사의"]>.duel-wonder{flex:0 0 48px!important;min-width:48px!important;max-width:48px!important;height:46px!important;min-height:0!important;max-height:46px!important}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-dropbar{display:flex!important;box-sizing:border-box!important;height:48px!important;min-height:48px!important;max-height:48px!important;flex:0 0 48px!important;overflow:hidden}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-actions:not([data-phase=choice]){display:grid!important;box-sizing:border-box!important;height:36px!important;min-height:36px!important;max-height:36px!important;flex:0 0 36px!important;overflow:hidden}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-actions[data-phase=choice]{height:84px!important;min-height:84px!important;max-height:84px!important;flex:0 0 84px!important;overflow:auto}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted):has(.duel-actions[data-phase=choice])>.duel-dropbar{display:none!important}
}
@media(orientation:landscape) and (min-width:550px){
 .g-duel.g-7-wonders-duel .duel-seat>.seven-stacks[data-empty=true]{display:flex!important;visibility:hidden}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-dropbar{display:flex!important;height:66px!important;min-height:66px!important;max-height:66px!important;box-sizing:border-box!important;align-self:stretch;padding:0 0 30px!important}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-actions:not([data-phase=choice]){display:grid!important;height:28px!important;min-height:28px!important;max-height:28px!important;align-self:end;overflow:hidden}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted)>.duel-actions[data-phase=choice]{height:66px!important;min-height:66px!important;max-height:66px!important;overflow:auto}
 .g-duel.g-7-wonders-duel .duel-body:has(.seven-map-mounted):has(.duel-actions[data-phase=choice])>.duel-dropbar{visibility:hidden}
}
/* Fixed-size expansion strips, including the prepared-conspiracy button. */
.g-7-wonders-duel .duel-expansions{min-width:0;gap:2px}
.g-7-wonders-duel .duel-exp-panel{min-width:0;overflow:hidden}
.g-7-wonders-duel .duel-exp-panel .duel-exp-header{height:25px;min-height:25px;overflow:hidden}
.g-7-wonders-duel .duel-exp-panel .duel-exp-header button{height:24px;min-height:24px!important}
.g-7-wonders-duel .duel-exp-panel .duel-exp-cell{height:36px!important;min-height:36px!important;max-height:36px!important;overflow:hidden}
.g-7-wonders-duel .duel-status .duel-solo-strip{flex:1 1 120px;height:28px}
@media(orientation:landscape) and (min-width:550px) and (max-height:650px){
 .g-7-wonders-duel[data-duel-mode=pantheon] .duel-expansions,.g-7-wonders-duel[data-duel-mode=agora] .duel-expansions,.g-7-wonders-duel[data-duel-mode=combined] .duel-expansions{display:flex;flex-direction:row;max-height:65px!important;height:65px;overflow:hidden}
 .g-7-wonders-duel .duel-expansions>.duel-exp-panel{flex:1 1 0;padding:1px!important}
 .g-7-wonders-duel .duel-expansions .duel-exp-art{display:none}
 .g-7-wonders-duel .duel-body:has(.duel-expansions) .duel-draft{margin-top:67px;height:calc(100% - 67px)!important}
}
.g-7-wonders-duel .duel-senator-back{background:linear-gradient(160deg,#69727b,#3c434a);border:1px solid #a9afb4;position:absolute;inset:0;border-radius:4px}
.g-7-wonders-duel .duel-exp-art-badge{width:22px;height:22px;padding:0;background:transparent;border:0;overflow:visible}
.g-7-wonders-duel .duel-exp-draft-token{width:100%;height:100%;object-fit:contain;pointer-events:none}
.g-7-wonders-duel .duel-exp-offering-number{position:absolute;inset:0;display:grid;place-items:center;color:#fff6e1;text-shadow:0 1px 2px #302114}
.g-7-wonders-duel .duel-exp-snake{width:14px;height:14px;object-fit:contain;vertical-align:middle}
`;
const middleRebuildCss=`
.g-duel.g-duel-middle-earth{--middle-accent:#d9c18c;--dw:clamp(38px,min(15vw,8vh),95px);--ds:calc(var(--dh)*.48);height:calc(100dvh - 8px - env(safe-area-inset-bottom));min-height:0!important;max-width:1320px!important;margin:0 auto!important;padding:4px!important;gap:0!important;overflow:hidden;background:radial-gradient(ellipse at 40% 20%,#526347,#17261f 85%)!important}
.g-duel.g-duel-middle-earth .duel-body{display:flex!important;flex:1 1 0;min-height:0;min-width:0;flex-direction:column;gap:4px}
.g-duel-middle-earth .duel-body>*{min-width:0;flex:0 0 auto}
.g-duel-middle-earth .duel-status{padding-right:36px;min-height:32px;gap:3px}
.g-duel-middle-earth .duel-status strong{flex:1;white-space:nowrap}
.g-duel-middle-earth .duel-body>.duel-seat{display:flex!important;flex-wrap:wrap;align-content:center;align-items:center;justify-content:flex-start;gap:2px 5px!important;min-height:0!important;height:auto!important;max-height:none!important;padding:4px 6px!important;background:linear-gradient(110deg,#39291fdd,#171e19e8)!important}
.g-duel-middle-earth .duel-seat>strong{flex:1 1 45px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g-duel-middle-earth .duel-seat>.duel-city{flex:1 1 100%;display:flex;flex-wrap:nowrap;gap:2px;min-height:22px;overflow-x:auto;scrollbar-width:none}
.g-duel-middle-earth .duel-city .middle-hud-skill,.g-duel-middle-earth .duel-city .middle-hud-races{display:inline-flex;gap:2px;align-items:center;padding:1px 3px;background:#0b1610aa;flex:none;min-height:20px}
.g-duel-middle-earth .middle-hud-skill img,.g-duel-middle-earth .middle-hud-races img{width:15px;height:15px;object-fit:contain}
.g-duel-middle-earth .duel-seat>.duel-owned-all{min-height:21px;padding:1px 4px;font-size:9px;display:inline-flex;align-items:center;gap:2px}
.g-duel-middle-earth .duel-seat>.duel-owned-all img{width:16px;height:16px;object-fit:contain}
.g-duel-middle-earth .duel-count .duel-token-anchor{min-width:18px;min-height:20px}
.g-duel-middle-earth .duel-track{padding:3px!important;min-height:0;background:#142019da!important}
.g-duel-middle-earth .duel-ring{height:27px;margin:0 3px 3px;gap:5px;font-size:10px}
.g-duel-middle-earth .duel-ring-track{height:15px;margin:0 10px;border:1px solid #a9915f;background-size:100% 100%;background-position:center}
.g-duel-middle-earth .duel-ring-track i.middle-ring-art{width:25px;height:25px;top:-6px}
.g-duel-middle-earth .middle-map{position:relative;width:100%;height:clamp(128px,23dvh,230px);background:radial-gradient(ellipse at 15% 30%,#64795a,#303f31 80%);background-size:100% 100%;background-position:center;overflow:hidden;border:1px solid #ad9765;border-radius:5px}
.g-duel-middle-earth .middle-map-routes{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.g-duel-middle-earth .middle-map-routes line{stroke:#f5dba1;stroke-width:1.4;stroke-opacity:.78;stroke-linecap:round;filter:drop-shadow(0 1px 1px #111)}
.g-duel-middle-earth .middle-map-routes line.middle-edge-locked{stroke:#e85a4f;stroke-width:3;stroke-dasharray:3 2}
.g-duel-middle-earth .middle-map-regions{display:block;position:absolute;inset:0;margin:0;pointer-events:none}
.g-duel-middle-earth .middle-map-regions .middle-region{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0;min-height:27px;min-width:45px;max-width:29%;padding:1px 3px!important;border:1px solid #d8c694ad;border-radius:5px;background:#14241cdd;color:#fff4da;font-size:10px;line-height:1.15;box-shadow:0 1px 3px #000a;touch-action:manipulation}
.g-duel-middle-earth .middle-map-regions .middle-region[data-duel-army]{touch-action:none}
.g-duel-middle-earth .middle-region[data-owner="0"]{border-color:#abdc92}
.g-duel-middle-earth .middle-region[data-owner="1"]{border-color:#e59079}
.g-duel-middle-earth .middle-region[data-valid="true"]{outline:2px solid #ffe181;box-shadow:0 0 8px #ffe181}
.g-duel-middle-earth .middle-region .middle-region-name{padding:0;background:none;white-space:nowrap;font-weight:700;font-size:clamp(8px,2.5vw,12px)}
.g-duel-middle-earth .middle-region .duel-region-pieces{min-height:13px;gap:2px;padding:0;background:none}
.g-duel-middle-earth .middle-map-piece{display:inline-flex;align-items:center;gap:1px;padding:0!important;background:none!important;color:#cfe8b8}
.g-duel-middle-earth .middle-map-piece[data-side="1"]{color:#ffad9b}
.g-duel-middle-earth .middle-map-piece img{width:17px;height:17px;object-fit:contain}
.g-duel-middle-earth .middle-map-piece b{font-size:10px}
.g-duel-middle-earth .middle-map-empty{padding:0!important;background:none!important;opacity:.45}
.g-duel-middle-earth .duel-draft{flex:1 1 0!important;min-height:100px;height:auto!important;container-type:size;overflow:visible}
.g-duel-middle-earth .duel-draft[data-empty="true"]{display:none}
.g-duel-middle-earth .duel-draft .duel-card{--dw:max(1px,min(calc((100cqw - 12px)/var(--middle-cols)),calc((100cqh - 8px)/var(--middle-height-factor))));--dh:calc(var(--dw)*1.4);--ds:calc(var(--dh)*.48);--duel-pitch:calc(var(--dw) + 1px);--duel-offset:max(2px,calc((100cqh - var(--dh) - var(--rows)*var(--ds))/2));}
.g-duel-middle-earth .duel-card .duel-asset-back{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:fill;pointer-events:none}
.g-duel-middle-earth .middle-face{display:flex;justify-content:space-between;padding:4% 5%;gap:0}
.g-duel-middle-earth .middle-face .middle-art-picture{inset:15% 7% 28%;width:86%;height:57%;object-fit:cover}
.g-duel-middle-earth .middle-card-cost,.g-duel-middle-earth .middle-card-effects{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:1px;width:100%;z-index:1;min-height:15%;padding:1px;background:#101910c9;border-radius:3px;line-height:1}
.g-duel-middle-earth .middle-card-effects{min-height:25%;align-content:center}
.g-duel-middle-earth .middle-card-symbol{display:inline-flex;gap:1px;align-items:center;white-space:nowrap;max-width:100%}
.g-duel-middle-earth .middle-card-symbol img{width:clamp(9px,20cqw,46px);height:clamp(9px,20cqw,46px);object-fit:contain}
.g-duel-middle-earth .middle-card-symbol .middle-symbol-count{font-size:clamp(8px,14cqw,30px);width:auto;background:none;padding:0}
.g-duel-middle-earth .middle-symbol-fallback,.g-duel-middle-earth .middle-effect-regions,.g-duel-middle-earth .middle-card-cost small{font-size:clamp(7px,11cqw,24px);line-height:1.05}
.g-duel-middle-earth .middle-effect-regions{flex-basis:100%;text-align:center}
.g-duel-middle-earth .middle-landmark-market{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.g-duel-middle-earth .middle-landmark-market button{position:relative;height:clamp(42px,8dvh,80px);min-height:0;padding:0!important;display:flex;overflow:hidden;border:1px solid #a58e60;background:#253325;align-items:stretch}
.g-duel-middle-earth .middle-landmark-market .middle-art-visual{position:absolute;inset:0;width:100%;height:100%;aspect-ratio:auto}
.g-duel-middle-earth .middle-landmark-market .middle-art-picture{inset:5% 5% 17%;width:90%;height:78%;object-fit:cover}
.g-duel-middle-earth .middle-landmark-market .middle-art-frame{width:100%;height:100%;object-fit:fill}
.g-duel-middle-earth .middle-landmark-market .middle-landmark-label{position:absolute;bottom:0;left:0;right:0;padding:2px 1px;font-size:10px;background:#171b13d9;text-align:center;color:#fff3d5}
.g-duel-middle-earth .middle-landmark-market button[data-affordable="true"]{border:2px solid #dfc777}
.g-duel-middle-earth .duel-dropbar button,.g-duel-middle-earth .duel-actions button{min-height:32px!important}
.g-duel-middle-earth .duel-dropbar:empty,.g-duel-middle-earth .duel-actions:empty{display:none}
.g-duel-middle-earth .duel-actions{max-height:86px!important;overflow:auto;align-items:center}
.g-duel-middle-earth .duel-actions .duel-detail{line-height:1.1}
@media(orientation:landscape) and (min-width:650px){
.g-duel.g-duel-middle-earth .duel-body{display:grid!important;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto auto;gap:4px;align-items:stretch}
.g-duel-middle-earth .duel-status{grid-area:1/1/2/3}
.g-duel-middle-earth .duel-opponent{grid-area:2/1/3/3}
.g-duel-middle-earth .duel-track{grid-area:3/1/4/2;display:flex!important;flex-direction:column;flex-wrap:nowrap;align-items:stretch}
.g-duel-middle-earth .middle-map{height:auto;flex:1 1 0;min-height:85px}
.g-duel-middle-earth .duel-draft{grid-area:3/2/4/3;min-height:85px}
.g-duel-middle-earth .middle-landmark-market{grid-area:4/1/5/2}
.g-duel-middle-earth .duel-seat:not(.duel-opponent){grid-area:5/1/6/3}
.g-duel-middle-earth .duel-dropbar{grid-area:4/2/5/3}
.g-duel-middle-earth .duel-actions{grid-area:6/1/7/3}
.g-duel-middle-earth[data-duel-mode="allies"] .duel-body{display:flex!important;overflow:auto}
}
@media(max-height:650px) and (orientation:portrait){.g-duel-middle-earth .middle-map{height:120px}.g-duel-middle-earth .duel-seat>.duel-city{min-height:18px}.g-duel-middle-earth .duel-draft{min-height:75px}.g-duel-middle-earth .duel-actions{max-height:65px!important}}
`;
export function createDuelPresentation({root,ctx,isSeven,cards,special,tokens,data,colors,names,showDef,cost,desc,getView,human,quote,sale,openOwned,selectCard,commit,commitDrag=commit,selectSpecial}){
 const doc=root.ownerDocument,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 for(const path of ['sdk/src/card-kit.css','sdk/src/board-interaction.css','sdk/src/token-engine.css']){const l=el('link');l.rel='stylesheet';l.href=path;root.append(l);}
 if(isSeven){const portrait=baseArt(ctx,'scene','background-portrait'),landscape=baseArt(ctx,'scene','background-landscape');if(portrait||landscape){root.dataset.sevenBg='true';root.style.setProperty('--seven-portrait','url("'+(portrait||landscape)+'")');root.style.setProperty('--seven-landscape','url("'+(landscape||portrait)+'")');}} if(!isSeven){const portrait=middleArt(ctx,'scene-portrait')||middleArt(ctx,'cover'),wide=middleArt(ctx,'scene-landscape')||middleArt(ctx,'cover-landscape');if(portrait||wide){root.dataset.middleBg='true';root.style.setProperty('--middle-bg','url("'+(portrait||wide)+'")');root.style.setProperty('--middle-bg-wide','url("'+(wide||portrait)+'")');}} const st=el('style');st.textContent=css+(isSeven?baseArtCss:middleArtCss+middleRebuildCss);root.append(st);
 const definitions=Object.values(cards).map(c=>({id:c.id,aspect:{width:5,height:7},renderer:'custom',label:showDef(c.id),fallback:{label:showDef(c.id),color:colors[c.color]??'#444444'}}));
 const factories=Object.fromEntries(Object.values(cards).map(c=>[c.id,()=>{if(isSeven){const a=renderBaseArtCard({doc,ctx,card:c,label:showDef,describe:desc});if(a)return a;}const n=el('div','duel-face');if(isSeven){n.classList.add('seven-face');const head=c.effects?.map(sevenMini).filter(Boolean).slice(0,2).join(' · ')|| (c.senator?'원로원':glyph[c.color]??'◆');n.append(el('div','seven-card-head',head),el('b','',showDef(c.id)),el('small','seven-card-cost',sevenCardCost(c)+(c.chainFrom?' · 연계':'')),el('small','seven-card-effect',desc(c)));}else {const visual=middleCardArt(doc,ctx,c);if(visual)n.append(visual);n.classList.add('middle-face');n.setAttribute('aria-label',cost(c)+' · '+desc(c));const costs=el('span','middle-card-cost'),effects=el('span','middle-card-effects');const add=(parent,group,id,amount,fallback)=>{const item=el('span','middle-card-symbol');const im=middleImage(doc,ctx,group,id);if(im)item.append(im);else item.append(el('span','middle-symbol-fallback',fallback));if(amount>1||group==='coin')item.append(el('b','middle-symbol-count',String(amount)));parent.append(item);return !!im;};if(c.cost?.coins)add(costs,'coin','common',c.cost.coins,'●');for(const [k,q] of Object.entries(c.cost?.skills??{}))add(costs,'skill',k,q,names[k]??k);if(c.chainRequires)add(costs,'chain',c.chainRequires,1,'↗');if(!costs.childElementCount)costs.append(el('small','','무료'));n.append(costs);if(!visual)n.append(el('span','duel-symbol',glyph[c.color]??'◆'));for(const e of c.effects??[]){if(e.race)add(effects,'race',e.race,1,names[e.race]??e.race);else if(e.op==='produce_skills'){for(const [k,q] of Object.entries(e.skills??{}))add(effects,'skill',k,q,names[k]??k);}else if(e.op==='produce_skill_choice'){const ok=add(effects,'effect',e.op,e.amount??1,'선택');const options=el('small','middle-effect-regions',(e.options??[]).map(k=>names[k]??k).join('/'));if(!ok||e.options?.length)effects.append(options);}else{add(effects,'effect',e.op,e.amount??1,({ring_advance:'반지',coins:'주화',place_units:'배치',move_units:'이동',opponent_loses_coin:'차감',remove_enemy_unit:'제거'})[e.op]??e.op);if(e.region||e.regions?.length)effects.append(el('small','middle-effect-regions',(e.regions??[e.region]).map(k=>names[k]??k).join('/')));}}if(c.chainGrants)add(effects,'chain',c.chainGrants,1,'↗');n.append(effects);}return n;}]));
 const backs=[1,2,3].map(i=>({id:'age-'+i,aspect:{width:5,height:7},label:['I','II','III'][i-1],color:isSeven?'#58462f':'#364838'}));
 if(isSeven)backs.push({id:'agora-senator',aspect:{width:5,height:7},label:'',color:'#58616a'});
 const renderer=createCardRenderer({document:doc,definitions,backs,factories,numbers:ctx.numbers});
 const projection=d=>d?.face==='front'?{id:d.id,face:'front',definitionId:d.definitionId,selectable:!!d.selectable}:d?.face==='back'?{id:d.id,face:'back',backKey:d.backKey,selectable:false}:null;
 const inspector=createCardInspector({root,renderer,getCard:(_,id)=>projection(getView().game.draft.find(d=>d.id===id)),canInspect:(_,v)=>v.face==='front'});
 const handles=[],anchors=new Map();let tokenRevision=0,origin=null,disposed=false,draftMap=null,draftSpec=null,draftCameraState=null;
 const tokenDefs=[{type:'coin',artKey:'middle-coin',kind:'chip',label:'주화',size:21,stack:'compact',material:'metal',fallback:{shape:'circle',color:'#b38c36',glyph:'●'}},{type:'military',artKey:'seven-military',kind:'pawn',label:'군사 말',size:24,material:'wood',fallback:{shape:'pawn',color:'#a2493c',glyph:'⚔'}},...['0','1'].flatMap((x,i)=>[{type:'unit-'+x,artKey:'middle-army-'+x,kind:'miniature',label:i?'사우론 병력':'원정대 병력',size:17,stack:'compact',fallback:{shape:'pawn',color:i?'#983e36':'#648b58',glyph:i?'S':'F'}},{type:'fort-'+x,artKey:'middle-fort-'+x,kind:'marker',label:i?'사우론 요새':'원정대 요새',size:17,material:'wood',fallback:{shape:'square',color:i?'#a3483b':'#688e60',glyph:'▣'}}]),...(data.progressTokens??[]).map(t=>({type:'progress-'+t.id,artKey:'seven-progress-'+t.id,kind:'chip',label:t.name??t.id,size:20,material:'wood',fallback:{shape:'circle',color:'#537c4b',glyph:'✦'}}))];
 const opts={definitions:tokenDefs,resolveArt:id=>isSeven?(id==='seven-military'?baseArt(ctx,'military-pawn','shared'):id?.startsWith('seven-progress-')?baseArt(ctx,'progress',id.slice(15)):null):id==='middle-coin'?middleArt(ctx,'coin'):id?.startsWith('middle-army-')?middleArt(ctx,'army',id.slice(-1)):id?.startsWith('middle-fort-')?middleArt(ctx,'fortress',id.slice(-1)):null,resolveAnchor:l=>anchors.get(l.zoneId),adapters:{numbers:ctx.numberMotion}};
 let token=null;try{token=ctx.tokens?.mount?ctx.tokens.mount(root,opts):mountTokenEngine(root,opts);}catch{}
 const zones=[],pieces=[];
 function anchor(id,parent,type,quantity=1,owner=null,layout='compact'){const n=el('span','duel-token-anchor');n.dataset.duelTokenAnchor=id;parent.append(n);anchors.set(id,n);zones.push({id,layout});if(quantity>0)pieces.push({id,type,quantity,owner,location:{zoneId:id,slot:0},visibility:'public',interactive:false});if(!token)n.textContent=type==='coin'?'●':type.startsWith('unit')?'♟'+quantity:type.startsWith('fort')?'▣':'◆';return n;}
 const legal=()=>getView()?.legalActions??[];
 function chooseRegion(id){const v=getView();if(v.pending?.kind==='move'){if(origin){const a=legal().find(x=>x.kind==='choose'&&x.option===origin+'>'+id);if(a){origin=null;commit(a);return;}}if(legal().some(x=>x.kind==='choose'&&x.option?.startsWith(id+'>'))){origin=id;root.querySelectorAll('[data-duel-region]').forEach(n=>n.dataset.valid=String(legal().some(a=>a.option===id+'>'+n.dataset.duelRegion)));return;}}const a=legal().find(x=>x.kind==='choose'&&x.option===id);if(a&&['deploy','remove_unit','remove_fortress','ally_remove_all'].includes(v.pending?.kind)){origin=null;commit(a);}}
 function resolveDrop(source,target){if(source.army){const a=legal().find(x=>x.kind==='choose'&&x.option===source.army+'>'+target.region);return a?[a]:[];}return legal().filter(a=>a.slot===source.slot&&(target.kind==='special'?a.kind==='wonder':a.kind===target.kind));}
 const drag=BoardDrag.mount(root,{selector:'.duel-card:enabled,[data-duel-army]',enabled:()=>!disposed&&legal().length>0,revision:()=>getView()?.revision??null,...BoardDrag.recoveryOptions(ctx.net),source:n=>n.dataset.duelArmy?{army:n.dataset.duelArmy}:{slot:n.dataset.slot},target:(p,s)=>{const n=BoardDrag.hitDOM(root,p,s.army?'[data-duel-region]':'[data-duel-drop]');return n?s.army?{region:n.dataset.duelRegion}:{kind:n.dataset.duelDrop}:null;},targets:s=>[...root.querySelectorAll(s.army?'[data-duel-region]':'[data-duel-drop]')].map(n=>s.army?{region:n.dataset.duelRegion}:{kind:n.dataset.duelDrop}),validate:(s,t)=>resolveDrop(s,t).length>0,commit:(s,t,{signal})=>{const a=resolveDrop(s,t);if(a.length===1){return commitDrag(a[0],signal);}if(a.length>1){if(t.kind==='special')selectSpecial(s.slot);else selectCard(s.slot);return true;}return false;},highlightTargets:(s,ts)=>{for(const {target,ok} of ts){const n=[...root.querySelectorAll(s.army?'[data-duel-region]':'[data-duel-drop]')].find(x=>s.army?x.dataset.duelRegion===target.region:x.dataset.duelDrop===target.kind);if(n)n.dataset.valid=String(ok);}},end:()=>root.querySelectorAll('[data-valid]').forEach(n=>delete n.dataset.valid)});
 const offRecovery=BoardDrag.watchRecovery(ctx.net,drag);
 function begin(){if(draftMap){draftCameraState=draftMap.snapshot();draftMap.destroy();draftMap=null;}draftSpec=null;inspector.reconcile();for(const h of handles.splice(0))h.dispose();anchors.clear();zones.length=0;pieces.length=0;origin=null;}
 function draft(v,selected){const g=v.game,n=el('div','duel-draft');const rows=Math.max(0,...g.draft.map(d=>d.row));n.style.setProperty('--rows',String(rows));if(!isSeven){const cols=Math.max(1,...g.draft.map(d=>Math.abs(d.x)+1));n.style.setProperty('--middle-cols',String(cols));n.style.setProperty('--middle-height-factor',String(1.4*(1+.48*rows)));n.dataset.empty=String(!g.draft.length);}if(isSeven){const cols=Math.max(1,...g.draft.map(d=>Math.abs(d.x)+1));n.style.setProperty('--duel-cols',String(cols));n.style.setProperty('--duel-gaps',String(cols-1));const v8=hasV8Frames(ctx)&&!g.pantheon&&!g.agora&&Object.values(cards).filter(c=>c.stage===g.stage&&!c.senator).every(c=>baseArt(ctx,'building-illustration',c.id)&&isFrameV8(baseArt(ctx,'building-frame',c.color)));n.dataset.frameLayout=v8?'v8':'legacy';n.style.setProperty('--duel-height-factor',String(1.4*(1+(v8?.35:.46)*rows)));n.dataset.empty=String(!g.draft.length);}if(!g.draft.length){n.style.height='0';return n;}
 for(const d of g.draft){if(d.face==='empty')continue;const b=el('button','duel-card');b.type='button';b.dataset.face=d.face;b.dataset.slot=d.slotId;b.dataset.chosen=String(selected===d.slotId);b.disabled=!d.selectable;b.style.left='calc(50% + '+d.x/2+' * var(--duel-pitch, var(--dw)))';b.style.top='calc(var(--duel-offset, 0px) + '+d.row+' * var(--ds))';b.style.zIndex=String(d.row+1);b.onclick=()=>selectCard(d.slotId);const h=renderer.render(projection(d));handles.push(h);b.append(h.element);if(d.face==='back'){const senatorBack=d.backKey==='agora-senator';const src=isSeven?baseArt(ctx,senatorBack?'agora-senator-back':'age-back',senatorBack?'common':g.stage):middleArt(ctx,'chapter-back',g.stage);if(src){const img=el('img','duel-asset-back');img.src=src;img.alt=senatorBack?'의원 카드 뒷면':'시대 '+g.stage;h.element.querySelector('.ba-card-body').append(img);}else{const fallback=el('div','duel-back-art',senatorBack?'':'I II III'.split(' ')[g.stage-1]);if(senatorBack){fallback.classList.add('duel-senator-back');b.setAttribute('aria-label','의원 카드 뒷면');}h.element.querySelector('.ba-card-body').append(fallback);}h.element.querySelector('.ba-card-fallback').hidden=true;}else{b.title=showDef(d.definitionId)+' · '+desc(cards[d.definitionId]);b.setAttribute('aria-label',showDef(d.definitionId));}const token=g.pantheon?.tokens?.[d.slotId];if(token!==undefined||g.allies?.slots.includes(d.slotId)){const badge=el('span','duel-card-badge',g.allies?.slots.includes(d.slotId)?'✦':typeof token==='number'?String(token):'◇');badge.title=g.allies?.slots.includes(d.slotId)?'힘 토큰':typeof token==='number'?'공물 '+token:showDef(token)+' 신화 토큰';if(!isSeven&&g.allies?.slots.includes(d.slotId)){const im=middleImage(doc,ctx,'power');if(im)badge.replaceChildren(im);}if(isSeven&&token!==undefined){const src=baseArt(ctx,typeof token==='number'?'pantheon-offering':'pantheon-myth',token);if(src){const im=el('img','duel-exp-draft-token');im.src=src;im.alt=badge.title;badge.replaceChildren(im);if(typeof token==='number')badge.append(el('b','duel-exp-offering-number',String(token)));badge.classList.add('duel-exp-art-badge');}}b.append(badge);}if(g.allies?.forced?.some(f=>f?.slot===d.slotId)){const forced=el('span','duel-card-badge','!');forced.style.top='auto';forced.style.bottom='-4px';forced.title='그리마 강제 카드';b.append(forced);}n.append(b);if(isSeven&&d.face==='front'&&!d.selectable){const peek=el('button','duel-peek');peek.type='button';peek.dataset.peekSlot=d.slotId;peek.style.left=b.style.left;peek.style.top=b.style.top;peek.style.zIndex=b.style.zIndex;peek.setAttribute('aria-label',showDef(d.definitionId)+' 확대');peek.onclick=()=>inspector.inspect('draft',d.id);n.append(peek);}}
 if(isSeven)draftSpec={node:n,slots:g.draft.filter(d=>d.face!=='empty'),layout:g.draft,stage:g.stage,pitch:n.dataset.frameLayout==='v8'?.35:.46};return n;}
 // Render DOM cards with the shared BoardSpace camera; native card and BoardDrag inputs remain intact.
 function mountDraftMap(spec){
  const {node,slots,stage,pitch}=spec;if(!slots.length)return null;const layoutKey=JSON.stringify([stage,pitch]);
  // A fixed world for the entire age. Removing a card never moves or scales survivors.
  const W=100,H=140,DX=102,DY=H*pitch;
  const layout=sevenLayouts[stage-1]??spec.layout;
  const x0=Math.min(...layout.map(d=>d.x/2*DX-W/2)),x1=Math.max(...layout.map(d=>d.x/2*DX+W/2)),r0=Math.min(...layout.map(d=>d.row)),r1=Math.max(...layout.map(d=>d.row));
  const width=Math.max(320,x1-x0+4),height=H+(r1-r0)*DY+4,win=doc.defaultView;
  const cx=d=>(width-x1+x0)/2-x0+d.x/2*DX,cy=d=>2+(d.row-r0)*DY;
  // The viewport is sized by the fixed screen layout, not by card count.
  const viewport=el('div','seven-map-viewport'),pan=el('div','seven-map-pan'),world=el('div','seven-map-world'),tools=el('div','seven-map-tools');
  world.style.cssText='width:'+width+'px;height:'+height+'px';
  for(const c of [...node.children]){const d=slots.find(q=>q.slotId===(c.dataset.slot||c.dataset.peekSlot));if(!d)continue;c.style.left=cx(d)+'px';c.style.top=cy(d)+'px';world.append(c);}
  const ns='http://www.w3.org/2000/svg',svg=(tag,attrs,parent)=>{const a=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));parent?.append(a);return a;};
  const mini=svg('svg',{class:'bs-mini seven-map-mini',viewBox:'0 0 '+width+' '+height,tabindex:0,role:'button','aria-label':'피라미드 미니맵'},null);
  for(const d of slots)svg('rect',{x:cx(d)-W/2,y:cy(d),width:W,height:H,rx:4,fill:d.face==='back'?'#28516a':colors[cards[d.definitionId]?.color]||'#bea778',stroke:'#efdfba','stroke-width':2},mini);
  const mv=svg('rect',{fill:'#fff3c3','fill-opacity':.18,stroke:'#fff3c3','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'none'},mini);
  const plus=el('button','','＋'),minus=el('button','','－'),reset=el('button','','전체'),move=el('button','','이동');for(const button of [plus,minus,reset,move])button.type='button';
  plus.setAttribute('aria-label','피라미드 확대');minus.setAttribute('aria-label','피라미드 축소');reset.setAttribute('aria-label','피라미드 전체 보기');move.setAttribute('aria-pressed','false');tools.append(plus,minus,reset,move);
  viewport.append(pan,world);node.append(viewport,mini);const header=root.querySelector('.duel-military-label');if(header){const title=header.children[1];if(title)title.replaceWith(tools);else header.append(tools);}else node.append(tools);node.classList.add('seven-map-mounted');
  const camera=BoardSpace.createCamera({width,height,viewportWidth:Math.max(1,viewport.clientWidth),viewportHeight:Math.max(1,viewport.clientHeight),padding:5,maxZoom:4});
  const ab=new AbortController(),listen=(t,n,f,o={})=>t.addEventListener(n,f,{...o,signal:ab.signal});
  let moving=false,dead=false,explicitZoom=false,lastWidth=0,lastHeight=0;const saved=draftCameraState?.layoutKey===layoutKey?draftCameraState:null;
  function paint(){if(dead)return;const c=camera.snapshot(),p=camera.worldToScreen(0,0);world.style.transform='translate('+p.x+'px,'+p.y+'px) scale('+c.scale+')';const v=camera.visible(),x=Math.max(0,v.x1),y=Math.max(0,v.y1);for(const [k,q] of Object.entries({x,y,width:Math.max(0,Math.min(width,v.x2)-x),height:Math.max(0,Math.min(height,v.y2)-y)}))mv.setAttribute(k,q);mini.style.display=c.zoom>1.05?'':'none';minus.disabled=c.zoom<=1.01;reset.disabled=c.zoom<=1.01;}
  function size(){const w=viewport.clientWidth,h=viewport.clientHeight;if(w&&h&&(w!==lastWidth||h!==lastHeight)){const initial=!lastWidth;lastWidth=w;lastHeight=h;camera.resize(w,h);camera.reset();explicitZoom=false;moving=false;if(initial&&saved?.viewportWidth===w&&saved?.viewportHeight===h){camera.focus(saved.x,saved.y,saved.zoom);explicitZoom=saved.explicitZoom;moving=saved.moving;}node.dataset.mapMoving=String(moving);move.setAttribute('aria-pressed',String(moving));}paint();}
  // The shared camera differentiates taps from pan/pinch. Resolve the topmost
  // underlying card on a stationary tap; never replay drag or pinch as selection.
  const gestures=BoardSpace.bindGestures(pan,camera,{enabled:()=>!dead&&explicitZoom&&moving&&!drag.active&&!root.querySelector('dialog[open]'),onChange:paint,onTap:p=>{const r=pan.getBoundingClientRect();const hit=doc.elementsFromPoint(r.left+p.x,r.top+p.y).map(n=>n.closest?.('.duel-card,.duel-peek')).find(n=>n&&world.contains(n)&&!n.disabled);if(hit)hit.click();}});
  function zoom(f){explicitZoom=true;camera.zoomAt(camera.snapshot().zoom*f);if(camera.snapshot().zoom<=1.01){camera.reset();explicitZoom=false;moving=false;node.dataset.mapMoving='false';move.setAttribute('aria-pressed','false');}paint();}
  listen(plus,'click',()=>zoom(1.4));listen(minus,'click',()=>zoom(1/1.4));listen(reset,'click',()=>{camera.reset();explicitZoom=false;moving=false;node.dataset.mapMoving='false';move.setAttribute('aria-pressed','false');paint();});
  listen(move,'click',()=>{if(!explicitZoom){zoom(1.4);}moving=!moving;node.dataset.mapMoving=String(moving);move.setAttribute('aria-pressed',String(moving));});
  listen(mini,'pointerdown',e=>{if(drag.active)return;const m=mini.getScreenCTM();if(!m)return;const p=new win.DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);paint();e.preventDefault();});
  listen(mini,'keydown',e=>{if(e.key==='Enter'||e.key===' '){camera.reset();explicitZoom=false;moving=false;node.dataset.mapMoving='false';move.setAttribute('aria-pressed','false');paint();e.preventDefault();}});
  listen(node,'wheel',e=>{if(!explicitZoom||!moving||e.target===pan||drag.active||e.target.closest('.seven-map-tools'))return;const r=viewport.getBoundingClientRect();camera.zoomAt(camera.snapshot().zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0015)),e.clientX-r.left,e.clientY-r.top);paint();e.preventDefault();},{passive:false});
  const ro=new win.ResizeObserver(size);ro.observe(viewport);size();
  return {snapshot:()=>({...camera.snapshot(),stage,pitch,layoutKey,explicitZoom,moving}),destroy(){dead=true;ab.abort();gestures.destroy();ro.disconnect();}};
 }
 function wonderFace(id){const d=special[id],a=renderBaseArtCard({doc,ctx,card:d,label:showDef,describe:desc,wonder:true});if(a)return a;const fallback=el('div','seven-wonder-fallback');const src=baseArt(ctx,'wonder-illustration',id);if(src){const im=el('img');im.src=src;im.alt=showDef(id);im.draggable=false;fallback.append(im);}fallback.append(el('strong','',showDef(id)));return fallback;}
 function wonderThumb(id,built){const tile=el('span','seven-wonder-thumb');const src=baseArt(ctx,'wonder-illustration',id);if(src){const img=el('img');img.src=src;img.alt='';img.draggable=false;tile.append(img);}const title=el('span','seven-wonder-title',showDef(id));title.style.setProperty('--wonder-name-units',String(Math.max(4,Array.from(showDef(id)).reduce((n,c)=>n+(/\s/.test(c)?.42:1),0))));tile.append(title);if(built)tile.append(el('span','seven-wonder-built','✓'));return tile;}
 function city(panel,p,seat,g){const n=el('div','duel-city');if(isSeven){
 const first=panel.firstElementChild;if(first&&first.tagName!=='STRONG')first.classList.add('seven-avatar');else{const a=el('span','seven-avatar',seat===human?'나':'AI');a.setAttribute('aria-hidden','true');panel.prepend(a);}
 
 const fixed={},science=new Set(),choices=[];for(const id of [...p.cards,...(p.built??[]).map(w=>w.id),...(p.progress??[])]){for(const e of (cards[id]??special[id]??tokens[id])?.effects??[]){if(e.op==='produce')fixed[e.resource]=(fixed[e.resource]??0)+e.amount;if(e.op==='produce_choice')for(let i=0;i<e.amount;i++)choices.push(e.resources.map(k=>names[k]??k).join('/'));if(e.op==='science')science.add(e.symbol);}}
 if(p.progress?.includes('law')||p.divinities?.includes('ishtar'))science.add('law');if(p.snakeSymbol)science.add(p.snakeSymbol);
 for(const k of ['wood','stone','clay','glass','papyrus']){const label=names[k]??k,value=fixed[k]??0,x=el('span','seven-resource');x.title=label+' '+value+' 생산';x.setAttribute('aria-label',x.title);const src=baseArt(ctx,'resource',k);if(src){const img=el('img');img.src=src;img.alt=label;img.draggable=false;x.append(img);}else x.append(el('span','',label));x.append(el('span','seven-resource-value',String(value)));n.append(x);}
 if(choices.length){const x=el('span','','선택 생산 '+choices.length);x.title=choices.join(' · ');n.append(x);}
 const sci=el('span','','과학 '+science.size+'/6 '+[...science].map(x=>sevenSci[x]??'✦').join(''));sci.dataset.duelScience='1';sci.style.background=colors.green;sci.title=[...science].map(showDef).join(' · ');if(p.snakeSymbol){const src=baseArt(ctx,'pantheon-marker','snake');if(src){const im=el('img','duel-exp-snake');im.src=src;im.alt='니사바 뱀';sci.append(im);}else sci.append(el('span','duel-exp-snake-fallback','◇'));sci.title+=' · 니사바 뱀';}n.append(sci);
 }if(!isSeven){const fixed={},races=new Set();let choices=0;for(const id of p.cards??[]){for(const e of cards[id]?.effects??[]){if(e.op==='produce_skills')for(const [k,q] of Object.entries(e.skills??{}))fixed[k]=(fixed[k]??0)+q;if(e.op==='produce_skill_choice')choices+=e.amount??1;if(e.op==='race_symbol')races.add(e.race);}}for(const k of ['ruse','strength','courage','knowledge','leadership']){const x=el('span','middle-hud-skill');x.title=(names[k]??k)+' '+(fixed[k]??0);const im=middleImage(doc,ctx,'skill',k);x.append(im||el('span','',names[k]??k),el('b','',String(fixed[k]??0)));n.append(x);}for(const id of p.tokens??[]){for(const e of tokens[id]?.effects??[]){if(e.op==='race_symbol')races.add(e.race);if(e.op==='wild_skill')choices++;}}if(choices)n.append(el('span','middle-hud-skill','선택 '+choices));const rr=el('span','middle-hud-races');rr.title='종족 '+races.size+'/6';for(const race of races){const im=middleImage(doc,ctx,'race',race);rr.append(im||el('span','',names[race]??race));}rr.append(el('b','',races.size+'/6'));n.append(rr);}if(isSeven&&p.progress?.length){const b=el('button','duel-progress-owned','진보 '+p.progress.length);b.type='button';b.onclick=()=>openOwned(p.progress,'보유 진보 토큰');n.append(b);}if(p.protectedCoins)n.append(el('span','','보호 '+p.protectedCoins));if(p.divinities?.length)n.append(el('span','','신 '+p.divinities.length));if(g.allies)n.append(el('span','','힘 '+g.allies.power[seat]));panel.append(n);if(isSeven){
 const makeRow=(ids,title,wonder=false)=>{const row=el('div','duel-owned-row');row.dataset.owned=title;row.dataset.empty=String(!ids.length);const all=el('button','duel-owned-all',title+' '+ids.length);all.type='button';all.onclick=()=>openOwned(ids,title);row.append(all);if(!ids.length)row.append(el('span','duel-owned-empty','아직 없음'));for(const id of ids){const b=el('button',wonder?'duel-wonder':'duel-owned-card',showDef(id));b.type='button';b.onclick=()=>openOwned([id],showDef(id));if(wonder){const built=p.built?.some(x=>x.id===id);b.dataset.definition=id;b.dataset.built=String(!!built);b.replaceChildren(wonderThumb(id,!!built));b.setAttribute('aria-label',showDef(id)+(built?' · 건설 완료':''));b.title=showDef(id)+' · '+desc(special[id]);}else b.style.background=colors[cards[id]?.color]??'#4e493b';const short=(cards[id]??special[id]??tokens[id])?.effects?.map(sevenMini).filter(Boolean).slice(0,2).join(' · ');if(short&&!wonder)b.append(el('small','',short));row.append(b);}panel.append(row);};
 const stackRow=el('div','duel-owned-row seven-stacks');stackRow.dataset.owned='건물';stackRow.dataset.empty=String(!p.cards.length);
 const all=el('button','duel-owned-all','건물 '+p.cards.length);all.type='button';all.onclick=()=>openOwned(p.cards,'보유 건물');stackRow.append(all);
 const groupNames={brown:'원자재',grey:'가공품',blue:'문명',red:'군사',green:'과학',yellow:'상업',purple:'길드',senator:'정치'};
 for(const c of Object.keys(groupNames)){const ids=p.cards.filter(id=>(cards[id]?.senator?'senator':cards[id]?.color)===c);if(!ids.length&&(seat!==human||c==='senator'))continue;
  const stack=el('button','seven-stack');stack.type='button';stack.dataset.color=c;stack.dataset.count=String(ids.length);stack.dataset.empty=String(!ids.length);stack.append(el('span','seven-stack-group',groupNames[c]));stack.setAttribute('aria-label',groupNames[c]+' 건물 '+ids.length+'장');stack.title=ids.map(showDef).join(' / ');stack.onclick=()=>openOwned(ids,groupNames[c]+' 건물 '+ids.length+'장');
  const visible=ids.slice(-3);stack.style.setProperty('--stack-visible',String(Math.max(1,visible.length)));for(const [i,id] of visible.entries()){const d=cards[id],card=el('span','seven-stack-card');card.dataset.definition=id;card.style.setProperty('--stack-i',String(i));card.style.setProperty('--stack-color',colors[c]??'#4e493b');
   const e=d.effects?.map(sevenMini).filter(Boolean).slice(0,1).join('')||glyph[c]||'◆';const art=renderBaseArtCard({doc,ctx,card:d,label:showDef,describe:desc});if(art){card.classList.add('seven-stack-art');card.append(art);}else card.append(el('span','seven-stack-effect',e),el('span','seven-stack-title',showDef(id)));stack.append(card);}
  stack.append(el('span','seven-stack-count',String(ids.length)));stackRow.append(stack);
  }panel.append(stackRow);makeRow(p.wonders??[],'불가사의',true);

 }else{for(const [ids,title,group] of [[p.cards??[],'보유 카드','chapter-illustration'],[p.landmarks??[],'장소','landmark-illustration'],[p.tokens??[],'동맹 토큰','alliance-token']]){if(!ids.length)continue;const b=el('button','duel-owned-all',title+' '+ids.length);b.type='button';b.onclick=()=>openOwned(ids,title);for(const id of ids.slice(-3)){const im=middleImage(doc,ctx,group,id);if(im)b.append(im);}panel.append(b);}}const coin=el('span','duel-count');coin.dataset.duelCoin=String(seat);anchor('coin-'+seat,coin,'coin',Number(p.coins>0));coin.append(el('span','',String(p.coins)));return coin;}
 function track(v){const g=v.game,n=el('div','duel-panel duel-track');
 if(isSeven){const lab=el('div','duel-military-label');lab.append(el('span','','상대 우세'),el('span','','군사 전선'),el('span','','내 우세'));n.append(lab);const line=el('div','duel-military');for(let j=-9;j<=9;j++){const i=human===0?j:-j;const x=el('span','duel-military-cell',i===0?'0':Math.abs(i));x.dataset.military=String(i);x.title='군사 '+i;if(i===g.military){x.dataset.current='true';anchor('military',x,'military',1,null,'single');}if(g.agora&&[3,6].includes(Math.abs(i))){const src=baseArt(ctx,'agora-military',Math.abs(i));if(src){const im=el('img','');im.src=src;im.alt='군사 영향력 '+Math.abs(i);im.style.cssText='width:100%;height:100%;object-fit:contain;pointer-events:none';x.append(im);}}if(g.pantheon?.minerva===i){x.style.outline='1px solid #dfcb81';x.title+=' · 미네르바';const src=baseArt(ctx,'pantheon-marker','minerva');if(src){const im=el('img','');im.src=src;im.alt='미네르바';im.style.cssText='width:100%;height:100%;object-fit:contain';x.replaceChildren(im);}}line.append(x);}n.append(line);const progress=el('div','duel-progress');for(const id of g.progressDisplay){const x=el('span','duel-progress-item');x.title=showDef(id);anchor('progress-'+id,x,'progress-'+id,1,null,'single');const b=el('button','',showDef(id));b.type='button';b.onclick=()=>openOwned([id],showDef(id));x.append(b);progress.append(x);}n.append(progress);}
 else{const ring=el('div','duel-ring');ring.append(el('b','','원정대 '+g.ring[0]));const r=el('div','duel-ring-track');const ringArt=middleArt(ctx,'ring-track');if(ringArt)r.style.backgroundImage='url("'+ringArt+'")',r.style.backgroundSize='100% 100%';for(const [i,p] of g.ring.entries()){const x=el('i');x.dataset.ringSeat=String(i);x.style.left=Math.max(0,Math.min(100,(i===0?p:14-p)/14*100))+'%';if(i)x.style.background='#a3483b';const art=middleImage(doc,ctx,'ring-pawn',i);if(art){x.classList.add('middle-ring-art');x.append(art);}r.append(x);}ring.append(r,el('b','','사우론 '+g.ring[1]));n.append(ring);
 const mapNode=el('div','duel-map middle-map');mapNode.setAttribute('role','group');mapNode.setAttribute('aria-label','가운데땅 7개 지역 지도');const mapArt=middleArt(ctx,'map');if(mapArt)mapNode.style.backgroundImage='url("'+mapArt+'")';else mapNode.dataset.fallback='true';
 const ns='http://www.w3.org/2000/svg',routes=doc.createElementNS(ns,'svg');routes.setAttribute('viewBox','0 0 385 245');routes.setAttribute('preserveAspectRatio','none');routes.setAttribute('aria-hidden','true');routes.classList.add('middle-map-routes');
 for(const [a,b] of data.regionEdges){const line=doc.createElementNS(ns,'line');line.setAttribute('x1',pos[a][0]);line.setAttribute('y1',pos[a][1]);line.setAttribute('x2',pos[b][0]);line.setAttribute('y2',pos[b][1]);line.setAttribute('vector-effect','non-scaling-stroke');if(g.allies?.edgeLocks.some(locks=>locks.includes([a,b].sort().join('>'))))line.classList.add('middle-edge-locked');routes.append(line);}mapNode.append(routes);
 const regions=el('div','duel-regions middle-map-regions');for(const [id,b] of Object.entries(g.board)){const x=el('button','middle-region');x.type='button';x.dataset.duelRegion=id;x.style.left=pos[id][0]/385*100+'%';x.style.top=pos[id][1]/245*100+'%';const choices=legal().filter(a=>a.kind==='choose');const canStart=v.pending?.kind==='move'&&choices.some(a=>a.option?.startsWith(id+'>'));if(canStart)x.dataset.duelArmy=id;if(canStart||choices.some(a=>a.option===id))x.dataset.valid='true';x.dataset.owner=b.fortress!==null?String(b.fortress):b.units[0]?'0':b.units[1]?'1':'none';x.onclick=()=>chooseRegion(id);
 const label=el('span','middle-region-name',names[id]);x.append(label);const piecesRow=el('span','duel-region-pieces');for(let i=0;i<2;i++){if(!b.units[i])continue;const piece=el('span','middle-map-piece');piece.dataset.side=String(i);const im=middleImage(doc,ctx,'army',i);if(im)piece.append(im);else piece.append(el('span','','♟'));piece.append(el('b','',String(b.units[i])));piecesRow.append(piece);}if(b.fortress!==null){const piece=el('span','middle-map-piece middle-map-fort');piece.dataset.side=String(b.fortress);const im=middleImage(doc,ctx,'fortress',b.fortress);piece.append(im||el('span','','▣'));piecesRow.append(piece);}if(!piecesRow.childElementCount)piecesRow.append(el('span','middle-map-empty','·'));x.append(piecesRow);x.setAttribute('aria-label',names[id]+' · 원정대 '+b.units[0]+' · 사우론 '+b.units[1]+(b.fortress!==null?' · '+(b.fortress===0?'원정대':'사우론')+' 요새':''));regions.append(x);}mapNode.append(regions);n.append(mapNode);}
 return n;}
 function dropbar(v,selected){const n=el('div','duel-dropbar');if(isSeven){if(!v.game.draft.length||v.pending||v.result||!legal().some(a=>['build','discard','wonder','prepare_conspiracy'].includes(a.kind)))return n;n.classList.add('seven-dock');const d=v.game.draft.find(d=>d.slotId===selected&&d.face==='front');if(d){const line=el('div','seven-select-line'),summary=el('div','seven-selected');const def=cards[d.definitionId],q=quote(v,d.definitionId);summary.append(el('b','',showDef(d.definitionId)),el('small','',desc(def)));if(q){const missing=Object.entries(q.missing??{}).map(([k,n])=>(names[k]??k)+' '+n).join(' · ');summary.append(el('small','',q.free?'연계 무료 건설':(q.coins?'실제 지불 '+q.coins+'주화':'무료 건설')+(missing?' · 구매 '+missing:'')+(def?.chainFrom?' · 연계: '+showDef(def.chainFrom):'')));}const b=el('button','','확대');b.type='button';b.onclick=()=>inspector.inspect('draft',d.id);line.append(summary,b);n.append(line);}else{const zones=el('div','seven-drag-zones');for(const [kind,text] of [['build','건설'],['discard','판매'],['special','불가사의']]){const z=el('span','',text);z.dataset.duelDrop=kind;zones.append(z);}n.append(zones);}return n;}if(!v.game.draft.length||v.pending||v.result||!legal().some(a=>['build','discard','landmark'].includes(a.kind)))return n;for(const [kind,t] of [['build','건설'],['discard','판매'],['special',isSeven?'불가사의':'장소 선택']]){const b=el('button','',t);b.type='button';if(kind!=='special'||isSeven)b.dataset.duelDrop=kind;b.onclick=()=>{if(kind==='special'){(root.querySelector('.middle-landmark-market button[data-affordable="true"]')||root.querySelector('.middle-landmark-market button'))?.click();return;}if(!selected)return;const a=resolveDrop({slot:selected},{kind});if(a.length===1)commit(a[0]);else if(a.length>1){if(kind==='special')selectSpecial(selected);else selectCard(selected);}};n.append(b);}const b=el('button','','확대');b.type='button';b.disabled=!selected;b.onclick=()=>{const d=v.game.draft.find(x=>x.slotId===selected);if(d)inspector.inspect('draft',d.id);};n.append(b);return n;}
 function finish(){if(draftSpec)draftMap=mountDraftMap(draftSpec);else draftCameraState=null;if(token){const x=token.setView({revision:++tokenRevision,zones:[...zones],tokens:[...pieces]},{animate:false});if(!x.applied)throw Error('DUEL_TOKEN_VIEW_'+x.reason);}ctx.numberMotion?.paintSlots?.(root);}
 function capture(move,fx){const n=[...root.querySelectorAll('.duel-card')].find(n=>n.dataset.slot===move.slot);return n?{from:fx?.rect?.(n),node:n.cloneNode(true)}:null;}
 function effect(fx,cap,move,actor,before,after){if(!fx||!before||!after||before.revision===after.revision)return;const a=before.game,b=after.game,seat=i=>root.querySelector('[data-duel-seat="'+i+'"]'),play=(el,kind,opt={})=>{if(el)fx.play?.('cardAction',{el,kind,...opt})};const findDef=(i,id)=>[...(seat(i)?.querySelectorAll('[data-definition]')||[])].find(n=>n.dataset.definition===id);
 const added=b.players.map((p,i)=>p.cards.filter(id=>!a.players[i].cards.includes(id)));const dst=added[actor]?.length?findDef(actor,added[actor][0])||seat(actor)?.querySelector('.duel-city'):seat(actor)?.querySelector('[data-duel-coin]');let moved=false;
 if(cap?.from&&cap.node&&move){cap.node.style.cssText='position:relative;width:100%;height:100%;padding:0;transform:none;background:transparent;border:0;';if(move.kind==='discard'){fx.play?.('discard',{...cap});moved=true;}else if(dst){const rect=fx.rect?.(dst);if(rect){fx.play?.('play',{...cap,to:rect});moved=true;}}}
 for(let i=0;i<2;i++){const p=b.players[i],old=a.players[i];for(const id of added[i]){const d=cards[id],anchor=findDef(i,id)||seat(i)?.querySelector('.duel-city');play(anchor,isSeven&&d?.color==='green'?'scienceOrbit':'buildRise',{sound:!moved,power:.85});}
 const delta=p.coins-old.coins,coin=seat(i)?.querySelector('[data-duel-coin]');if(delta&&coin){ctx.numberMotion?.popup?.(coin,delta,{art:true,kind:'resource'});if(delta>0)play(coin,'incomePulse',{sound:!moved,power:.65});}
 if(isSeven){for(const w of p.built??[]){if(!(old.built??[]).some(x=>x.id===w.id))play(findDef(i,w.id)||seat(i)?.querySelector('[data-owned="불가사의"]'),'wonderRise',{power:1.3});}if((p.progress??[]).some(id=>!(old.progress??[]).includes(id)))play(seat(i)?.querySelector('.duel-progress-owned')||seat(i)?.querySelector('[data-duel-science]'),'scienceOrbit',{power:1.25});}
 else {if(b.ring[i]>a.ring[i])play(root.querySelector('[data-ring-seat="'+i+'"]'),'ringJourney',{power:1.2});if((p.landmarks??[]).some(id=>!(old.landmarks??[]).includes(id)))play(seat(i)?.querySelector('.duel-city'),'fortressClaim',{power:1.15});if((p.tokens??[]).some(id=>!(old.tokens??[]).includes(id)))play(seat(i)?.querySelector('.duel-city'),'ritualJoin');}}
 if(isSeven&&a.military!==b.military)play(root.querySelector('[data-military="'+b.military+'"]'),'militaryAdvance',{direction:(b.military-a.military)*(human===0?1:-1),power:1.2});
 if(!isSeven)for(const [id,v] of Object.entries(b.board)){const old=a.board[id],node=root.querySelector('[data-duel-region="'+id+'"]');if(!old||!node)continue;if(v.fortress!==old.fortress)play(node,v.fortress===null?'wallCollapse':'fortressClaim');else if(v.units.some((n,i)=>n>old.units[i]))play(node,'militaryAdvance',{power:.9});else if(v.units.some((n,i)=>n<old.units[i]))play(node,'battleClash',{power:.8});}
 const revealed=b.stage===a.stage?b.draft.filter(d=>d.face==='front'&&a.draft.some(x=>x.id===d.id&&x.face==='back')).map(d=>[...root.querySelectorAll('.duel-card')].find(n=>n.dataset.slot===d.slotId)).filter(Boolean):[];if(revealed.length)fx.play?.('reveal',{els:revealed,power:1});if(after.result&&!before.result){const winner=after.result.winner;if(winner!==null)fx.play?.(winner===human?'win':'lose',{el:seat(human)});else play(seat(human),'seal');}}

 return {begin,draft,city,track,dropbar,wonderFace,wonderThumb,finish,capture,effect,destroy(){disposed=true;draftMap?.destroy();offRecovery?.();drag.destroy();token?.destroy();inspector.dispose();renderer.dispose();}};
}
