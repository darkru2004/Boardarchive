// Internal development preview. Not a production game module or registry entry.
import { CARDS } from "./tiny-towns-data.mjs";
import { CARD_LABELS, CARD_DETAILS } from "./tiny-towns-labels.mjs";
import { CARD_ART_SLOTS,TYPE_ART_SLOTS } from "./tiny-towns-art.mjs";
import { newDraftGame,draftLegalMoves,draftApply,autoDraftResults } from "./tiny-towns-turns.mjs";
import { draftBotChoose } from "./tiny-towns-ai.mjs";
import { viewFor,remoteMoveOK } from "./tiny-towns-network.mjs";
import { BoardDrag } from "../../sdk/src/board-drag.js";
import { BoardSpace } from "../../sdk/core/board-space.js";
import { createCardKit } from "../../sdk/src/card-kit.js";
import { createCardRenderer } from "../../sdk/src/card-renderer.js";
import { createCardInspector } from "../../sdk/src/card-inspector.js";
import { mountGrid } from "../../sdk/src/board-space-grid.js";
import { optimizeFeeding } from "./tiny-towns-scoring.mjs";
const cards=new Map(CARDS.map(c=>[c.id,c]));
const names={cottage:"오두막",farm:"농장",well:"우물",chapel:"예배당",tavern:"선술집",bakery:"빵집","trading-post":"교역소",granary:"곡물창고",greenhouse:"온실",orchard:"과수원",shed:"헛간",fountain:"분수",millstone:"맷돌",abbey:"수도원",cloister:"회랑",temple:"사원",almshouse:"구빈원",inn:"여관",market:"시장",tailor:"재단소",theater:"극장",cabin:"통나무집",grove:"작은 숲","rice-paddy":"논",windmill:"풍차",atrium:"중정",crypt:"지하묘소",wall:"성벽",church:"교회","meeting-house":"회관",oratory:"기도소",priory:"수도원","malt-house":"맥아 양조장","wash-house":"세탁소",barbershop:"이발소",bookstore:"서점","general-store":"잡화점",glaziery:"유리 공방",depot:"보급소",hospital:"병원"};
const hints={cottage:"식량 공급 시 3점",farm:"주택 4개에 식량",well:"인접 주택당 1점",chapel:"공급 주택당 1점",tavern:"2·5·9·14·20점",bakery:"빨강·검정 인접 3점","trading-post":"건설 자원 대체",cabin:"식량 2점 · 자원 추가","rice-paddy":"주택 추가 · 식량 2개",wall:"가장자리 2점",hospital:"자원 추가 · 1점",depot:"저장 자원 교환 · 2점"};
const res={W:["목재","#92623c"],Y:["밀","#e6bd3a"],R:["벽돌","#ba453e"],G:["유리","#65b7c8"],S:["돌","#a9a8a0"],"*":["자유","#b284be"],X:["목재/돌","#8c8983"]};
const typeColor={housing:"#4e7fa6",food:"#a64e47",gray:"#727879",orange:"#bb7436",green:"#507f54",yellow:"#a88835",black:"#373e40",monument:"#795589"};
const buildingGlyph={housing:"⌂",food:"♜",gray:"◉",orange:"♟",green:"♜",yellow:"⌂",black:"▣",monument:"♛"};
const name=id=>CARD_LABELS[id]?.[0]??names[id]??id.split("-").map(s=>s[0]?.toUpperCase()+s.slice(1)).join(" ");
export const DRAFT_UI_CSS=`
.tt-draft{box-sizing:border-box;width:100%;height:100%;min-height:0;position:relative;overflow:hidden;isolation:isolate;background:radial-gradient(ellipse at 50% 40%,#435541,#202d26);color:#f8edda;font:14px/1.15 var(--fk,system-ui),sans-serif;padding:5px;display:grid;grid-template-rows:32px minmax(0,54px) minmax(0,1fr) 48px 46px;gap:4px}
.tt-draft *{box-sizing:border-box;min-width:0}.tt-draft button{font:inherit;cursor:pointer;touch-action:manipulation;color:inherit;border:1px solid #8e9478;border-radius:7px;background:#45543e;padding:3px;min-height:0}.tt-draft button:disabled{opacity:.45;cursor:default}.tt-draft button:focus-visible{outline:2px solid #ffe180}.tt-top{padding-right:42px;display:flex;gap:5px;align-items:center;justify-content:space-between;font-size:12px}.tt-opponents{display:flex;gap:4px;min-height:0;justify-content:center}.tt-opp{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;overflow:hidden}.tt-mini{height:100%;max-height:42px;aspect-ratio:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:1px}.tt-mini i{border-radius:1px;background:#82956d}.tt-main{min-height:0;display:grid;grid-template-rows:minmax(0,45fr) minmax(0,55fr);gap:5px;justify-items:center}.tt-cards{min-height:0;display:grid;width:100%;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:4px}.tt-draft .tt-card{position:relative;display:grid;grid-template-rows:minmax(12px,22%) minmax(0,1fr) minmax(12px,20%);border:1px solid #b69b6c;border-radius:5px;background:linear-gradient(135deg,#fff2d6,#d9c7a2);color:#3e3324;overflow:hidden;padding:0;align-items:stretch;justify-items:stretch;text-align:center}.tt-card[data-selected=true]{outline:2px solid #ffe17a;outline-offset:-2px}.tt-card[data-build=true]{box-shadow:inset 0 0 0 2px #e2a539}.tt-card-title{background:var(--type);color:#fff;font-size:clamp(9px,2.7vw,13px);font-weight:700;display:grid;place-items:center;padding:1px;overflow:hidden}.tt-card-middle{position:relative;display:grid;place-items:center;min-height:0;overflow:hidden}.tt-card-art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.34;pointer-events:none}.tt-recipe{position:relative;display:grid;gap:1px;width:min(75%,70px);max-height:100%;aspect-ratio:var(--ratio);align-items:stretch;justify-items:stretch}.tt-recipe i{display:block;min-height:0;border-radius:2px;aspect-ratio:1;border:1px solid #6c5d4777;box-shadow:inset 1px 1px 0 #fff6}.tt-recipe i[data-empty=true]{visibility:hidden}.tt-card-hint{display:grid;place-items:center;font-size:clamp(8px,2.2vw,11px);line-height:1.05;padding:1px;overflow:hidden}.tt-board-slot{position:relative;display:grid;place-items:center;width:100%;height:100%;min-height:0;container-type:size}.tt-token-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}.tt-board{width:min(100cqw,100cqh);height:min(100cqw,100cqh);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:3px;padding:5px;border:2px solid #af8c5d;background:#725538;border-radius:9px;box-shadow:0 4px 8px #1116}.tt-draft .tt-cell{position:relative;background:#a4b481;border:1px solid #7a895e;border-radius:3px;display:grid;place-items:center;padding:2px;overflow:hidden}.tt-cell[data-zone="1"]{background:#b9c994}.tt-cell[data-legal=true]{outline:2px solid #fbe07c;outline-offset:-3px}.tt-cell[data-match=true]{box-shadow:inset 0 0 0 3px #fff3a0}.tt-cell[data-target=true]{background:#d2c47b}.tt-cube{width:58%;aspect-ratio:1;border-radius:4px;background:var(--res);box-shadow:inset 3px 3px 0 #fff5,inset -3px -3px 0 #0002,2px 4px 2px #26352055;border:1px solid #564d3f88;display:grid;place-items:center;font-size:11px;color:#2c291f;font-weight:bold}.tt-building{width:78%;height:78%;background:var(--type);color:#fff9e9;clip-path:polygon(50% 0,100% 33%,92% 33%,92% 100%,8% 100%,8% 33%,0 33%);display:grid;place-items:center;font-size:clamp(18px,6vw,35px);box-shadow:inset 3px 3px #ffffff33}.tt-resources,.tt-actions{display:flex;gap:4px;align-items:stretch;justify-content:center}.tt-resources button,.tt-actions button{flex:1}.tt-resource{display:grid;justify-items:center;align-content:center;gap:2px;font-size:10px!important}.tt-resource i{height:23px;width:23px;aspect-ratio:1}.tt-resource[data-selected=true]{outline:2px solid #f9dd70}.tt-actions .tt-primary{background:#a58b4e;color:#211e17;font-weight:700}.tt-overlay{position:absolute;inset:0;z-index:5;background:#151e19c9;display:grid;place-items:center;padding:12px}.tt-overlay[hidden]{display:none}.tt-panel{background:#344339;border:1px solid #c7ae80;border-radius:12px;padding:12px;width:min(100%,460px);max-height:95%;overflow:auto;display:grid;gap:8px}.tt-panel button{min-height:42px}.tt-panel .tt-card{width:150px;aspect-ratio:5/7;justify-self:center}.tt-panel .tt-card-middle{min-height:60px}.tt-panel .tt-card-hint{font-size:12px}.tt-panel .tt-card-title{font-size:14px}.tt-note{font-size:11px;color:#f5dc91}.tt-opp span{font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(min-width:760px){.tt-draft{padding:10px;grid-template-rows:38px 70px minmax(0,1fr) 62px 48px}.tt-main{grid-template-columns:minmax(260px,36%) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.tt-cards{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));max-width:410px}.tt-resources,.tt-actions{width:min(100%,620px);margin:auto}.tt-card-title{font-size:15px}.tt-card-hint{font-size:12px}.tt-opp{max-width:140px}}

/* Native mobile layout, scoped exclusively to this game. */
body.playing:has(.g-tiny-towns) #app{height:100dvh;min-height:0;max-width:none;padding:max(4px,env(safe-area-inset-top)) max(4px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(4px,env(safe-area-inset-left));overflow:hidden}
.tt-draft.g-tiny-towns{height:calc(100dvh - max(4px,env(safe-area-inset-top)) - max(6px,env(safe-area-inset-bottom)));width:100%;min-height:0;padding:2px;gap:4px;container-type:size;grid-template-areas:"turn" "opponents" "main" "resources" "actions";grid-template-rows:auto minmax(0,clamp(48px,7dvh,70px)) minmax(0,1fr) auto auto;font-family:var(--fk,sans-serif)}
.g-tiny-towns[data-solo=true]{grid-template-areas:"turn" "main" "resources" "actions";grid-template-rows:auto minmax(0,1fr) auto auto}
.g-tiny-towns .tt-top{grid-area:turn;min-height:36px;padding:0 40px 0 3px;gap:4px;font-size:12px;justify-content:flex-start;flex-wrap:nowrap}
.g-tiny-towns .tt-top strong{font-family:var(--fd,sans-serif);flex:1;line-height:1.2;font-size:clamp(12px,3.5cqw,16px)}
.g-tiny-towns .tt-top button{min-height:36px;flex:none;font-size:11px;padding:4px 6px}
.g-tiny-towns .tt-opponents{grid-area:opponents;min-height:0;gap:3px;padding:0;align-items:stretch}
.g-tiny-towns .tt-opponents[hidden]{display:none}
.g-tiny-towns .tt-opp{display:flex;flex-direction:column;gap:2px;justify-content:center;align-items:center;padding:2px;min-height:44px}
.g-tiny-towns .tt-opp[data-active=true]{border-color:#fbe07c;box-shadow:inset 0 0 0 1px #fbe07c;background:#625d39}
.g-tiny-towns .tt-mini{min-height:0;max-height:min(42px,6cqh);width:auto;height:auto;flex:1;aspect-ratio:1}
.g-tiny-towns .tt-opp span{font-size:10px;max-width:100%;flex:none}
.g-tiny-towns .tt-main{grid-area:main;min-height:0;width:100%;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,min(45%,calc(70cqw + 4px))) minmax(0,1fr);gap:4px;align-items:stretch;justify-items:stretch}
.g-tiny-towns .tt-cards{container-type:size;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:4px;width:100%;height:100%;max-width:none;align-items:center;justify-items:center}
.g-tiny-towns .tt-cards>button{width:min(calc((100cqw - 12px)/4),calc((100cqh - 4px)*5/14));height:auto;aspect-ratio:5/7;min-height:0;max-width:100%;max-height:100%;align-self:center;justify-self:center}
.g-tiny-towns .tt-card-title{font-size:clamp(10px,3cqw,14px);line-height:1.15;overflow-wrap:anywhere}
.g-tiny-towns .tt-card-hint{font-size:clamp(9px,2.4cqw,12px);line-height:1.15;overflow-wrap:anywhere}
.g-tiny-towns .tt-card-middle{min-height:0}
.g-tiny-towns .tt-recipe{max-width:86%;width:70px;max-height:100%}
.g-tiny-towns .tt-board-slot{min-height:0;min-width:0;align-items:center;justify-items:center}
.g-tiny-towns .tt-board{width:min(100cqw,100cqh);height:min(100cqw,100cqh);max-width:100%;max-height:100%;padding:3px;gap:3px;border-width:1px;box-shadow:none}
.g-tiny-towns .tt-cell{min-width:0;min-height:0}
.g-tiny-towns .tt-resources{grid-area:resources;min-height:46px;gap:3px;width:100%;margin:0}
.g-tiny-towns .tt-resource{min-height:46px;font-size:12px!important;gap:1px}
.g-tiny-towns .tt-resource i{height:24px;width:24px}
.g-tiny-towns .tt-actions{grid-area:actions;min-height:46px;gap:3px;width:100%;margin:0}
.g-tiny-towns .tt-actions button{min-height:44px;font-size:clamp(12px,3.6cqw,16px);font-weight:600}
.g-tiny-towns .tt-panel{max-height:94%;overflow:auto;overscroll-behavior:contain}
.g-tiny-towns .tt-panel button{min-height:44px}
.g-tiny-towns .tt-guide{display:grid;gap:10px;text-align:left;color:#fff4dc;line-height:1.6;font-size:15px;overflow-wrap:anywhere}
.g-tiny-towns .tt-guide h3,.g-tiny-towns .tt-guide p{margin:0}
.g-tiny-towns .tt-guide h3{font-size:19px;color:#ffe7a0}
.g-tiny-towns .tt-guide-section{display:grid;gap:5px;padding:10px;border:1px solid #9d957855;border-radius:8px;background:#18261d44}
.g-tiny-towns .tt-guide-section strong{font-size:13px;color:#ffdf90}
.g-tiny-towns .tt-guide-row{display:grid;gap:5px;text-align:left;padding:10px!important;font-size:15px!important;line-height:1.35}
.g-tiny-towns .tt-guide-row small{font-size:12px;color:#f7e4b6}
.g-tiny-towns .tt-guide .tt-recipe{width:min(100%,110px);justify-self:center}
.g-tiny-towns .tt-guide .tt-card{width:min(126px,45%);height:auto}
.g-tiny-towns .tt-guide .tt-note{line-height:1.5;font-size:12px}
.g-tiny-towns .tt-guide-select{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
@media(min-width:760px) and (min-aspect-ratio:5/4){
 .g-tiny-towns .tt-main{grid-template-columns:minmax(0,36%) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:10px}
 .g-tiny-towns .tt-cards{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:5px}
 .g-tiny-towns .tt-cards>button{width:min(calc((100cqw - 5px)/2),calc((100cqh - 15px)*5/28))}
 .g-tiny-towns .tt-card-title{font-size:14px}
 .g-tiny-towns .tt-card-hint{font-size:12px}
 .g-tiny-towns .tt-opponents{justify-content:center}
 .g-tiny-towns .tt-resources,.g-tiny-towns .tt-actions{width:min(100%,780px);justify-self:center}
}

.g-tiny-towns .tt-cards.tt-kit{display:block;position:relative;overflow:hidden}
.g-tiny-towns .tt-kit .ba-card-zone,.g-tiny-towns .tt-kit .ba-card-zone-body,.g-tiny-towns .tt-kit .ba-card-zone-hand{height:100%;width:100%;min-height:0;min-width:0}
.g-tiny-towns .tt-kit .ba-card-zone-header,.g-tiny-towns .tt-kit .ba-card-zone-decor,.g-tiny-towns .tt-kit .ba-card-zone-empty{display:none}
.g-tiny-towns .tt-kit .ba-card-hand{position:relative;width:100%;height:100%;min-width:0;overflow:hidden;touch-action:pan-y;box-sizing:border-box}
.g-tiny-towns .tt-kit .ba-card-hand-content{position:relative;min-width:100%;isolation:isolate}
.g-tiny-towns .tt-kit .ba-card-hand-item{position:absolute;display:block;box-sizing:border-box;margin:0;overflow:visible;appearance:none}
.g-tiny-towns .tt-kit .ba-card-hand-item>.ba-card{position:absolute;left:50%;top:50%;pointer-events:none}
.g-tiny-towns .ba-card{isolation:isolate;display:block;box-sizing:border-box;aspect-ratio:var(--ba-card-ratio,0.7142857);container-type:inline-size}
.g-tiny-towns .ba-card-body{position:absolute;left:50%;top:50%;width:var(--ba-card-inner-w,100%);height:var(--ba-card-inner-h,100%);transform:translate(-50%,-50%) rotate(var(--ba-card-rotation,0deg));overflow:hidden;border-radius:5px;box-sizing:border-box}
.g-tiny-towns .ba-card-fallback[hidden],.g-tiny-towns .ba-card-zone [hidden]{display:none!important}
.g-tiny-towns .ba-card-inspector{position:fixed;inset:0;margin:auto;width:min(94vw,520px);max-height:90dvh;overflow:auto;background:#243128;color:#fff5df;border:1px solid #b29b70;border-radius:12px;padding:12px}
.g-tiny-towns .ba-card-inspector-panel{display:flex;flex-direction:column;align-items:center;gap:10px}
.g-tiny-towns .ba-card-inspector-card{position:relative;width:min(100%,320px,calc(68dvh * 5 / 7))}
.g-tiny-towns .ba-card-inspector-close{align-self:flex-end;min-height:44px;padding:6px 14px}
.g-tiny-towns .ba-card-inspector::backdrop{background:#000a}
.g-tiny-towns .tt-kit .tt-card-title{font-size:clamp(9px,12cqw,14px)}
.g-tiny-towns .tt-kit .tt-card-hint{font-size:clamp(8px,10cqw,12px)}
.g-tiny-towns .tt-kit .tt-card-middle{min-height:0}
.g-tiny-towns .tt-kit .tt-recipe{width:min(74%,70px);max-height:100%}
.g-tiny-towns .tt-kit .ba-card-hand-item{border:0;padding:0;background:none;border-radius:5px}
.g-tiny-towns .tt-kit .ba-card-hand-item[data-tt-build=true]{touch-action:none;box-shadow:0 0 0 2px #e2a539}
.g-tiny-towns .tt-kit .ba-card-hand-item[aria-pressed=true]{outline:2px solid #fbe07c;outline-offset:-2px}
.g-tiny-towns .ba-card-body>.tt-card{width:100%;height:100%;border-radius:5px;display:grid}
.g-tiny-towns .ba-card-inspector .tt-card-title{font-size:18px}
.g-tiny-towns .ba-card-inspector .tt-card-hint{font-size:14px}
.g-tiny-towns .tt-resource[data-resource]{touch-action:none;user-select:none;-webkit-user-select:none}
.g-tiny-towns .tt-cell[data-drag-legal=true]{outline:2px solid #c6ed9b;outline-offset:-3px}
.g-tiny-towns .tt-cell[data-drag-target=true]{box-shadow:inset 0 0 0 4px #ffe17a;background:#d2c47b}
.g-tiny-towns .tt-token-layer,.g-tiny-towns .tt-token-layer *{pointer-events:none!important}
.g-tiny-towns .tt-opp .tt-player-avatar{width:24px;height:24px;flex:none;display:grid;place-items:center}
.g-tiny-towns .tt-player-avatar>*{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:cover;border-radius:50%}
.g-tiny-towns .tt-opp{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;align-items:center;justify-items:center;gap:2px}
.g-tiny-towns .tt-opp .tt-mini{width:100%;height:100%;max-width:40px;max-height:40px}
.g-tiny-towns .tt-opp>span:not(.tt-mini):not(.tt-player-avatar):not(.tt-speech){grid-column:1/-1}
.g-tiny-towns .tt-card[data-tt-build=true]{touch-action:none}
.g-tiny-towns .tt-result-detail{padding:6px;border:1px solid #998b6a;border-radius:6px}
.g-tiny-towns .tt-result-detail>summary{cursor:pointer;font-weight:700;padding:4px}
.g-tiny-towns .tt-choice-label{display:grid;place-items:center;text-align:center;font-weight:700;background:#6c527d;color:#fff}
.g-tiny-towns .tt-speech{position:absolute;bottom:0;left:0;right:0;background:#252d25e8;color:#fff5d9;font-size:10px;padding:3px;pointer-events:none;z-index:3}
.g-tiny-towns .tt-phase-number{font-family:var(--fd,sans-serif);font-variant-numeric:tabular-nums}
.g-tiny-towns .tt-result-line{display:flex;justify-content:space-between;gap:8px;align-items:center}

.g-tiny-towns .tt-grid-surface{position:absolute;inset:0;width:100%;height:100%;min-height:0}
.g-tiny-towns.tt-shared-grid .tt-board{position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;display:block;padding:0;border:0;background:transparent;overflow:hidden;pointer-events:none}
.g-tiny-towns.tt-shared-grid .tt-cell{position:absolute;border:0;background:transparent;box-shadow:none;pointer-events:none;overflow:hidden}
.g-tiny-towns.tt-shared-grid .tt-cell[data-match=true]{box-shadow:inset 0 0 0 3px #fff3a0}
.g-tiny-towns.tt-shared-grid .tt-cell[data-target=true],.g-tiny-towns.tt-shared-grid .tt-cell[data-drag-target=true]{background:#ffd86744;box-shadow:inset 0 0 0 3px #ffe17a}
.g-tiny-towns .tt-cell[data-post=true]{outline:3px dashed #7de9ff;outline-offset:-4px}
.g-tiny-towns .tt-grid-surface .bs-mini{z-index:3;width:70px;height:70px}
.g-tiny-towns .tt-cell>.ba-token{transform:scale(var(--tt-piece-scale,1));pointer-events:none;grid-area:1/1}
.g-tiny-towns .tt-stock{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:center;pointer-events:none;z-index:2}
.g-tiny-towns .tt-stock .ba-token-tray{width:auto;min-width:0;min-height:0;max-width:100%;aspect-ratio:auto;gap:0;padding:1px;border:1px solid #d6bd83;border-radius:4px;background:#24352cbb;flex-wrap:nowrap}
.g-tiny-towns .tt-stock .ba-token{width:16px;height:16px;overflow:visible}
.g-tiny-towns .tt-stock .ba-token-piece{left:1px;top:1px}
.g-tiny-towns .tt-stock .ba-token-count{font-size:9px;min-width:0;min-height:0;padding:0 2px}
.g-tiny-towns .tt-stock-fallback{font-size:9px;background:#28352c;color:white}
.g-tiny-towns .tt-resource .ba-token{width:24px;height:24px;grid-row:1;pointer-events:none}
.g-tiny-towns .tt-resource .ba-token-piece{left:5px;top:5px}
.g-tiny-towns .tt-resource>span{grid-row:2}
.g-tiny-towns .ba-card-layer-text{font-size:clamp(8px,10cqw,13px);line-height:1.12;font-weight:600}
.g-tiny-towns .ba-card-layer-text:nth-last-child(2){background:#344b3ecf;border-radius:4px;color:white;font-size:clamp(9px,11cqw,15px);font-weight:700}
.g-tiny-towns .ba-card-layer-text:last-child{background:#fff5ded9;border-radius:3px}
.g-tiny-towns .ba-card-layer-text:only-of-type{background:transparent}
.g-tiny-towns .ba-card-inspector .ba-card-layer-text{font-size:clamp(12px,8cqw,22px)}
.g-tiny-towns .ba-card-inspector-card{width:min(100%,180px,calc(36dvh * 5 / 7))}
.g-tiny-towns .ba-card-inspector-panel>.tt-guide{width:100%}
.g-tiny-towns .tt-fallback-card{width:100%;max-width:100%;aspect-ratio:5/7;min-height:0;padding:0}
.g-tiny-towns .tt-fallback-card>.ba-card{width:100%;height:100%}
.g-tiny-towns .tt-opp .tt-speech{white-space:normal;overflow:visible;max-width:none;bottom:auto;top:100%;width:max-content;max-width:min(220px,85vw);border-radius:5px;z-index:7}

.g-tiny-towns .tt-top .tt-live-score{display:grid;grid-template-columns:auto;gap:0;align-content:center;justify-items:center;flex:none;min-width:58px;min-height:36px;padding:2px 6px;line-height:1.05}
.g-tiny-towns .tt-live-score-label{font-size:10px;white-space:nowrap;color:#f3e4c0}
.g-tiny-towns .tt-live-score-value{font-family:var(--fd,sans-serif);font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;color:#ffe0a0;white-space:nowrap}
.g-tiny-towns .tt-live-score-value .ba-number{font:inherit;color:inherit}
`;
export function mountDraft(container,options={}){
 const el=(tag,cls="",txt)=>{const e=document.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
 const btn=(txt,fn,cls="")=>{const e=el("button",cls,txt);e.type="button";e.onclick=fn;return e;};
 const root=el("section","tt-draft g-tiny-towns"),style=el("style");style.textContent=DRAFT_UI_CSS;const cardStyles=["card-kit.css","card-hand.css","card-zones.css","card-adapters.css","board-interaction.css","token-engine.css"].map(file=>{const link=el("link");link.rel="stylesheet";link.href=new URL("../../sdk/src/"+file,import.meta.url).href;return link;});root.append(...cardStyles,style);container.append(root);
 const top=el("div","tt-top"),opps=el("div","tt-opponents"),main=el("div","tt-main"),market=el("div","tt-cards"),slot=el("div","tt-board-slot"),board=el("div","tt-board"),resources=el("div","tt-resources"),actions=el("div","tt-actions"),overlay=el("div","tt-overlay"),panel=el("div","tt-panel");overlay.hidden=true;overlay.append(panel);const gridSurface=el("div","tt-grid-surface");slot.append(gridSurface,board);main.append(market,slot);root.append(top,opps,main,resources,actions,overlay);
 const rng=options.rng??Math.random,players=options.players??Array.from({length:options.playerCount??1},(_,i)=>({seat:i,human:i===0,name:i===0?"나":"AI "+i})),me=Math.max(0,players.findIndex(p=>p.human&&!p.remote)),net=options.net??null,host=net?.role==="host",guest=net?.role==="guest",offs=[],fx=options.fx?.scope?.(root)??options.fx;const create=()=>newDraftGame({playerCount:players.length,mode:options.mode??(players.length===1?"solo":"standard"),edition:options.edition??null,monumentEdition:options.monumentEdition??null,rng});let tokenHandle=null,tokenRevision=0,cardKit=null,cardRevision=0,grid=null,drag=null,guideRenderer=null,guideInspector=null,dialogueDisplay=null;const anchors=new Map(),speech=new Map();let s=guest?null:options.initialState??create(),tinyView=false,selected=null,resource=null,watch=me,timer=null,dead=false,matchIndex=0,feeding=null,waiting=false,lost=false,lastRev=-1,revision=0,finalResult=null,finished=false;
 const remote=i=>!!(host&&net.isRemote(players[i]?.seat??i));
 const own=()=>!!s&&!waiting&&!lost&&s.seat===me&&s.phase!=="over"&&!remote(me);
 const legal=()=>own()?draftLegalMoves(s):[];
 const uiRole=(n,id)=>{try{options.ui?.role?.(n,id);}catch{}return n;};
 uiRole(panel,"panel-modal");uiRole(top,"panel-hud");
 const refreshSpeech=(seat,line)=>{if(dead)return;if(line)speech.set(seat,line);else speech.delete(seat);const p=opps.querySelector('[data-tt-seat="'+seat+'"]');if(!p)return;p.querySelector(".tt-speech")?.remove();if(line){const bubble=el("span","tt-speech",line);uiRole(bubble,"dialogue");p.append(bubble);}};
 dialogueDisplay=options.dialogue?.createDisplay?.({onChange:refreshSpeech,readMs:options.readMs});
 const boardSize=()=>board.children.length===4?2:4;
 function layoutAnchors(){if(!grid)return;const n=boardSize(),c=grid.camera.snapshot(),r=grid.main.getBoundingClientRect(),base=slot.getBoundingClientRect();const cell=48*c.scale;for(const [i,node] of anchors){if(!/^\d+$/.test(i))continue;const j=Number(i),p=grid.camera.worldToScreen(j%n*48,Math.floor(j/n)*48);Object.assign(node.style,{left:(r.left-base.left+p.x+1.5*c.scale)+"px",top:(r.top-base.top+p.y+1.5*c.scale)+"px",width:Math.max(0,cell-3*c.scale)+"px",height:Math.max(0,cell-3*c.scale)+"px"});node.style.setProperty("--tt-piece-scale",String(Math.max(.45,Math.min(2,cell/61))));}}
 try{grid=mountGrid(gridSurface,{bounds:{x:0,y:0,width:4,height:4},cellSize:48,autoFocus:false,gestureEnabled:()=>!drag?.active,adapter:{validate:()=>false,commit:()=>false,inspect:q=>{const n=boardSize();if(q.x>=0&&q.y>=0&&q.x<n&&q.y<n)chooseBoard(q.y*n+q.x);}},onCamera:layoutAnchors});root.classList.add("tt-shared-grid");grid.main.setAttribute("aria-label","마을 게임판. 터치하여 선택, 핀치 확대, 방향키 이동.");}catch{grid?.destroy();grid=null;gridSurface.remove();}

 const gridColumns=()=>root.ownerDocument.defaultView?.matchMedia?.("(min-width:760px) and (min-aspect-ratio:5/4)")?.matches?2:4;
 const apply=m=>{if(!own()||!legal().some(x=>JSON.stringify(x)===JSON.stringify(m)))return false;if(guest){waiting=true;const ok=net.move(m);if(!ok)waiting=false;render();return !!ok;}advance(m);return true;};
 const projectionCache=new WeakMap();
 function projectedDetail(st,seat,tiny=false){
  const t=st.towns[seat],b=tiny?t.tiny:t.board;if(!b)return null;
  let cache=projectionCache.get(st);if(!cache){cache=new Map();projectionCache.set(st,cache);}
  const key=seat+":"+Number(tiny);if(cache.has(key))return cache.get(key);
  const right=st.towns[(seat+st.towns.length-1)%st.towns.length],rb=tiny?right.tiny??[]:right.board;
  const finishRank=1+st.towns.filter(o=>o.finishedRound!==null&&(t.finishedRound===null||o.finishedRound<t.finishedRound)).length;
  const result=optimizeFeeding(b,{rightFeastHalls:rb.filter(c=>c?.buildingId==="feast-hall").length,finishRank}).result;
  cache.set(key,result);return result;
 }
 function projected(st,seat,tiny){return projectedDetail(st,seat,tiny)?.total??null;}
 function myProjection(){
  const main=projectedDetail(s,me),tiny=projectedDetail(s,me,true),entries=[...(main?.entries??[]),...(tiny?.entries??[])];
  const unresolved=main?.total==null||tiny?.total===null,penalty=entries.filter(e=>e.key==="empty").reduce((a,e)=>a+e.points,0),buildings=entries.filter(e=>e.key!=="empty").reduce((a,e)=>a+e.points,0);
  return {main,tiny,total:unresolved?null:buildings+penalty,buildings,penalty};
 }
 const signed=n=>n>0?"+"+n:String(n);
 function scoreLine(label,value){const row=el("div","tt-result-line");row.append(el("span","",label),el("span","tt-phase-number",value));return row;}
 function showMyScore(){
  if(!s)return;let p;try{p=myProjection();}catch{show([el("strong","","내 예상 점수"),el("p","tt-note","현재 점수를 계산할 수 없어.")]);return;}
  const nodes=[el("strong","","내 예상 점수 · "+(p.total===null?"미확정":p.total+"점")),scoreLine("건물 점수",signed(p.buildings)+"점"),scoreLine("미건설 칸 감점",signed(p.penalty)+"점"),el("p","tt-note","지금 게임이 끝난다고 가정한 점수야. 최적 식량 공급 기준이며 자원이 놓인 칸도 건물이 없으면 감점돼. 종료 순서와 오른쪽 이웃의 건설에 따라 점수가 달라질 수 있어.")];
  for(const [detail,title] of [[p.main,"내 마을"],[p.tiny,"작은 마을"]]){
   if(!detail)continue;const group=new Map();for(const e of detail.entries){const id=e.key.includes(":")?e.key.split(":")[1]:e.key;group.set(id,(group.get(id)??0)+e.points);}
   const box=el("section","tt-guide-section");box.append(el("strong","",title+" · "+(detail.total===null?"미확정":detail.total+"점")));
   for(const [id,pts] of group)box.append(scoreLine(id==="empty"?"미건설 칸 감점":name(id),signed(pts)+"점"));
   box.append(el("p","tt-note","식량 공급 "+detail.fed.length+"칸"));if(detail.unresolved.length)box.append(el("p","tt-note","일부 점수 조건 미확정"));nodes.push(box);
  }
  show(nodes);
 }

 function presentTownChanges(old,seat,tiny,rev,skipPlacement=false){
  if(dead||!old?.towns?.[seat]||watch!==seat||tinyView!==tiny)return;
  const a=tiny?old.towns[seat].tiny:old.towns[seat].board,b=tiny?s.towns[seat].tiny:s.towns[seat].board;if(!a||!b)return;
  const event='town:'+rev+':'+seat+':'+Number(tiny),target=i=>{const cell=anchors.get(String(i));return cell?.querySelector('.ba-token')??cell?.querySelector('.tt-cube,.tt-building')??cell;};
  let builds=0;
  b.forEach((v,i)=>{const p=a[i],el=target(i);if(!el)return;
   if(v?.buildingId&&p?.buildingId!==v.buildingId){void fx?.play?.("cardAction",{el,kind:"buildRise",power:2,eventId:event+":build:"+i});builds++;}
   else if(typeof p==="string"&&typeof v!=="string"){void fx?.play?.("cardAction",{el,kind:"consume",sound:false,power:1,eventId:event+":consume:"+i});}
   else if(!skipPlacement&&typeof v==="string"&&v!==p){void fx?.play?.("cardAction",{el,kind:"tileJoin",power:1,eventId:event+":cube:"+i});}
  });
  if(builds){try{const before=projected(old,seat,tiny),after=projected(s,seat,tiny);if(!skipPlacement&&Number.isFinite(before)&&Number.isFinite(after)&&before!==after)options.numberMotion?.popup?.(scoreValue,after-before,{art:true,size:26,prefix:"예상 ",suffix:"점"});}catch{}}
 }
 function advance(m){if(dead||guest||!s)return;const seat=s.seat,shownBefore=watch===seat&&!!m.tiny===tinyView,idx=m.index??m.target,oldState=s;
 const isPlace=["place","event-place","warehouse-swap","depot-use"].includes(m.kind),isBuild=["build","event-build","event-replace","watch-build"].includes(m.kind);
 const source=isPlace?resources.querySelector('[data-resource="'+(m.resource??s.named)+'"]'):isBuild?anchors.get(String(m.consumed?.[0]??idx)):null;
 const from=shownBefore&&source?.isConnected?source.getBoundingClientRect():null;
 let oldScore=null;if(shownBefore&&isBuild)try{oldScore=projected(s,seat,!!m.tiny);}catch{}
 s=draftApply(s,m,rng);revision++;selected=null;resource=null;matchIndex=0;if(seat===me||s.seat===me){watch=me;tinyView=false;}overlay.hidden=true;cardKit?.closeInspector();guideInspector?.close();render();options.onState?.(s);if(host)net.publish(s);
 if(watch===seat&&!!m.tiny===tinyView&&(isPlace||isBuild)&&Number.isInteger(idx)){const dest=anchors.get(String(idx)),target=dest?.querySelector(".ba-token")??dest?.querySelector(".tt-cube,.tt-building")??dest;try{if(target){const visual=BoardDrag.visualClone(target);const travel=from&&from.width&&from.height?from:null;void fx?.play?.("place",{from:travel,to:target,node:visual,spin:0});if(isBuild){const nextScore=projected(s,seat,!!m.tiny);if(oldScore!==null&&nextScore!==null&&nextScore!==oldScore)options.numberMotion?.popup?.(dest,nextScore-oldScore,{art:true,size:26,prefix:"예상 ",suffix:"점"});}}}catch{}}
 presentTownChanges(oldState,seat,!!m.tiny,revision,true);
 if(seat!==me&&!players[seat]?.human&&!remote(seat)&&(isBuild||m.kind==="name"||m.kind==="cavern"||m.kind==="event-remove")){try{const key=isBuild?"good":m.kind==="name"?"turn":"bad",line=options.dialogue?.say?.(players[seat]?.seat??seat,key,{eventId:"tiny-towns-"+revision,fallback:isBuild?"good":"think"});if(typeof line==="string"){if(dialogueDisplay)dialogueDisplay.show(seat,line);else refreshSpeech(seat,line);if(host)net.note('say',{seat:players[seat]?.seat??seat,t:line});}}catch{}}
 if(s.phase==="over"){finalResult=options.result?.(s)??null;if(host&&finalResult?.ranking)net.end(finalResult);}schedule();}
 function schedule(){clearTimeout(timer);if(guest||dead||!s||s.phase==="over"||own()||remote(s.seat)||players[s.seat]?.human)return;timer=setTimeout(()=>{if(dead||!s||s.phase==="over"||remote(s.seat)||players[s.seat]?.human)return;const p=players[s.seat],traits=p?.traits??{};const c=options.choose?.(s,traits,rng,p)??draftBotChoose(s,{skill:(traits.skill??6.5)/10,planning:(traits.patience??6)/10,risk:(traits.risk??5)/10},rng);advance(c.move??c);},options.delay?.(500)??500);}
 const art=(group,index)=>{const u=options.art?.(group,index);return typeof u==="string"&&/^data:image\/(png|jpeg|webp);base64,/.test(u)?u:null;};
 const bg=art("bg",1);if(bg){root.style.backgroundImage="url("+JSON.stringify(bg)+")";root.style.backgroundSize="cover";}
 function cube(r){const e=el("i","tt-cube");const u=art("resource",Object.keys(res).indexOf(r)+1);if(u){e.style.backgroundImage="url("+JSON.stringify(u)+")";e.style.backgroundSize="contain";e.style.backgroundRepeat="no-repeat";e.style.backgroundPosition="center";}e.style.setProperty("--res",res[r]?.[1]??"#777");e.setAttribute("aria-label",res[r]?.[0]??r);return e;}
 function syncTokens(shown,offered){
  if(!options.tokens?.mount)return;
  try{
   if(!tokenHandle)tokenHandle=options.tokens.mount(root,{definitions:[...Object.entries(res).slice(0,5).flatMap(([type,[label,color]])=>[{type,kind:"resource",label,material:"wood",size:29,artKey:"tt-cube-"+type,fallback:{shape:"square",color,glyph:"·"}},{type:"stock-"+type,kind:"resource",label,material:"wood",size:14,stack:"compact",artKey:"tt-cube-"+type,fallback:{shape:"square",color,glyph:"·"}}]),...Object.entries(typeColor).map(([type,color])=>({type:"b-"+type,kind:"miniature",label:type,material:"wood",size:34,artKey:"tt-building-"+type,fallback:{shape:"square",color,glyph:buildingGlyph[type]??"⌂"}}))],resolveAnchor:(l,z)=>anchors.get(l.anchorId??z?.anchor??l.zoneId),resolveArt:key=>key.startsWith("tt-cube-")?art("resource",Object.keys(res).indexOf(key.slice(8))+1):art("building-token",Object.keys(typeColor).indexOf(key.slice(12))+1),artFlight:true});
   const zones=[],tokens=[],push=(id,type,anchorId,quantity=1,zoneId=null)=>tokens.push({id,type,quantity,owner:null,location:zoneId?{zoneId}:{boardId:"tiny-towns",anchorId},visibility:"public",interactive:false});
   shown.forEach((v,i)=>{const type=typeof v==="string"?v:v?.buildingId?"b-"+cards.get(v.buildingId)?.type:null;if(type)push("cell-"+watch+"-"+Number(tinyView)+"-"+i+"-"+type,type,String(i));
    if(v?.buildingId){const stored=[...(v.stored??[]),...(v.storedResource?[v.storedResource]:[]),...(v.resource?[v.resource]:[])],counts={};for(const r of stored)if(res[r])counts[r]=(counts[r]??0)+1;if(stored.length){const z="stock-"+i;zones.push({id:z,anchor:z,layout:"compact",tray:"rect"});for(const [r,q] of Object.entries(counts))push(z+"-"+r,"stock-"+r,z,q,z);}}});
   offered.forEach(([r,i],j)=>push("supply-"+j+"-"+r,"stock-"+r,"supply-"+j));
   const ok=tokenHandle.setView({revision:++tokenRevision,zones,tokens},{animate:false})?.applied===true;
   if(ok)for(const node of anchors.values()){for(const v of node.querySelectorAll(":scope > .tt-cube,:scope > .tt-building,:scope > .tt-stock-fallback"))v.style.display="none";}
  }catch{tokenHandle?.destroy();tokenHandle=null;}
 }
 const recipeCache=new Map();
 function recipeArt(c){if(recipeCache.has(c.id))return recipeCache.get(c.id);const cv=document.createElement("canvas");cv.width=240;cv.height=180;const g=cv.getContext("2d");if(!g)return null;const rows=c.pattern.split("/"),w=Math.max(...rows.map(r=>r.length)),size=Math.min(64,Math.floor(150/rows.length),Math.floor(210/w)),ox=(240-size*w)/2,oy=(180-size*rows.length)/2;for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const r=rows[y][x];if(r===".")continue;const px=ox+x*size,py=oy+y*size;g.fillStyle=res[r]?.[1]??"#888";g.fillRect(px+2,py+2,size-4,size-4);g.strokeStyle="#544431";g.lineWidth=2;g.strokeRect(px+2,py+2,size-4,size-4);g.fillStyle="#fff4";g.fillRect(px+4,py+4,size-8,4);}const url=cv.toDataURL("image/png");recipeCache.set(c.id,url);return url;}
 const cardDefs=[...CARDS.map((c,i)=>({id:c.id,label:name(c.id),renderer:"layers",aspect:{width:5,height:7},fallback:{label:name(c.id),color:"#eee1c3"},layers:[
 {id:"frame",kind:"art",rect:[0,0,1,1],art:{group:"frame",slot:TYPE_ART_SLOTS[c.type]}},
 {id:"illustration",kind:"art",rect:[.08,.19,.84,.42],art:{group:"building-art",slot:CARD_ART_SLOTS[c.id]}},
 {id:"recipe",kind:"art",rect:[.12,.36,.76,.37],art:{group:"tt-recipe-code",slot:i+1}},
 {id:"title",kind:"text",rect:[.02,.02,.96,.17],color:"#ffffff",text:name(c.id)},
 {id:"hint",kind:"text",rect:[.06,.76,.88,.21],color:"#392f24",text:CARD_LABELS[c.id]?.[1]??hints[c.id]??"상세 규칙"}
 ]})),{id:"tt-monument-choice",label:"기념물",renderer:"layers",aspect:{width:5,height:7},fallback:{label:"기념물",color:"#795589"},layers:[{id:"choice",kind:"text",rect:[.05,.1,.9,.8],text:"기념물 선택",color:"#ffffff"}]}];
 const resolveCardArt=ref=>ref.group==="tt-recipe-code"?recipeArt(CARDS[ref.slot-1]):art(ref.group,ref.slot);
 const cardView=id=>({id,definitionId:id,face:"front",selectable:true});
 const publicGuide=id=>!!s&&[...s.cardIds,...(s.towns[me].monument?[s.towns[me].monument]:s.towns[me].monumentOptions??[])].includes(id);
 const fallbackCards=[];
 guideRenderer=createCardRenderer({document:root.ownerDocument,definitions:cardDefs,resolveArt:resolveCardArt,numbers:options.numbers});
 guideInspector=createCardInspector({root,renderer:guideRenderer,getCard:(_,id)=>publicGuide(id)?cardView(id):null,canInspect:(_,v)=>publicGuide(v.id)});
 function face(c,click){const wrap=click?btn("",click,"tt-fallback-card"):el("div","tt-fallback-card"),h=guideRenderer.render(cardView(c.id));wrap.append(h.element);fallbackCards.push(h);return wrap;}
 function show(content){cardKit?.closeInspector();guideInspector?.close();panel.replaceChildren(btn("닫기",()=>{overlay.hidden=true;}),...content);overlay.hidden=false;}
 function guideList(){const mine=s.towns[me],ids=[...s.cardIds,...(mine.monument?[mine.monument]:mine.monumentOptions??[])];show([el("strong","","이번 게임의 건물 설명"),el("p","tt-note","건물을 선택하면 상세 효과와 건설 방법을 볼 수 있어."),...ids.map(id=>{const c=cards.get(id),b=btn("",()=>detail(c,{back:guideList}),"tt-guide-row");b.append(el("strong","",name(id)),el("small","",CARD_LABELS[id]?.[1]??""));return b;})]);}
 function detail(c,{back=guideList,choose=null}={}){if(!c||!publicGuide(c.id))return;cardKit?.closeInspector();guideInspector?.close();const g=el("article","tt-guide"),typeNames={housing:"파랑 · 주택",food:"빨강 · 식량",gray:"회색 · 보조 건물",orange:"주황 · 점수 건물",green:"초록 · 점수 건물",yellow:"노랑 · 점수 건물",black:"검정 · 자원 효과",monument:"보라 · 기념물"};g.append(el("h3","",name(c.id)),el("p","tt-note",typeNames[c.type]??""));
 const section=(title,body)=>{const n=el("section","tt-guide-section");n.append(el("strong","",title),el("p","",body));return n;};
 const counts={};for(const r of c.pattern.replaceAll("/",""))if(r!==".")counts[r]=(counts[r]??0)+1;
 g.append(section("필요 자원",Object.entries(counts).map(([r,n])=>(res[r]?.[0]??r)+" "+n+"개").join(" · ")),section("효과와 점수",CARD_DETAILS[c.id]??"상세 설명 미확인"),section("건설 방법","위 도안처럼 자원을 배열해. 회전하거나 좌우 반전해도 돼. 도안에 해당하는 자원을 제거하고 사용한 자원 칸 하나에 건물을 놓아. 건물 효과가 허용하는 경우 다른 빈칸에도 놓을 수 있어."),el("p","tt-note","인접 = 상하좌우 4칸. 주변 8칸 = 대각선 포함. 식량 공급과 점수는 현재 게임 엔진의 구현 기준이며, 원작 대조 검증은 별도야."));
 if(choose)g.append(btn("이 기념물 선택",()=>{guideInspector.close();overlay.hidden=true;choose();},"tt-primary"));if(back)g.append(btn("설명 목록으로",()=>{guideInspector.close();back();}));overlay.hidden=true;if(guideInspector.inspect("guide",c.id)){root.querySelector(".ba-card-inspector[open] .ba-card-inspector-panel")?.append(g);}else{g.prepend(face(c,null));show([g]);}}
 function monumentChoices(){const ms=legal().filter(m=>m.kind==="choose-monument");show([el("strong","","기념물을 선택해"),...ms.map(m=>{const c=cards.get(m.cardId),n=el("div","tt-guide-section"),controls=el("div","tt-guide-select");n.append(el("strong","",name(c.id)),el("p","",CARD_LABELS[c.id]?.[1]??""));controls.append(btn("상세 설명",()=>detail(c,{back:monumentChoices,choose:()=>apply(m)})),btn("선택",()=>{overlay.hidden=true;apply(m);},"tt-primary"));n.append(controls);return n;})]);}
 function activateCard(id){if(id==="tt-monument-choice"){if(s.phase==="choose-monument"&&own())monumentChoices();return;}const c=cards.get(id);if(!c)return;const ms=legal();if(selected===id||!ms.some(m=>m.kind==="build"&&m.cardId===id&&!!m.tiny===tinyView))detail(c);else{selected=id;matchIndex=0;render();}}
 function renderMarket(mine,ms){const ids=[...s.cardIds,mine.monument??"tt-monument-choice"];if(cardKit){const ok=cardKit.setView({revision:++cardRevision,zones:[{id:"buildings",role:"market",layout:"grid",columns:gridColumns(),minCardPx:24,preferredCardPx:300,padding:0,gap:4,lift:0,inspect:"front",order:"locked",selection:"single",cards:ids.map(id=>({id,definitionId:id,face:"front",selectable:true}))}]});if(ok){cardKit.setSelection("buildings",selected?[selected]:[]);for(const id of ids){const a=cardKit.getAnchor("buildings",id);if(a){a.dataset.card=id;a.dataset.ttBuild=String(ms.some(m=>m.kind==="build"&&m.cardId===id&&!!m.tiny===tinyView));if(id==="tt-monument-choice"){const label=a.querySelector(".ba-card-layer-text");if(label)label.textContent=s.phase==="choose-monument"?"기념물 선택":"기념물 없음";}}}return;}cardKit.dispose();cardKit=null;market.classList.remove("tt-kit");}market.replaceChildren();for(const id of ids){const c=cards.get(id),n=c?face(c,()=>activateCard(id)):btn(s.phase==="choose-monument"?"기념물 선택":"기념물 없음",()=>activateCard(id));n.dataset.card=id;n.dataset.selected=String(id===selected);n.dataset.build=String(ms.some(m=>m.kind==="build"&&m.cardId===id&&!!m.tiny===tinyView));n.dataset.ttBuild=n.dataset.build;market.append(n);}}
 try{cardKit=createCardKit({root,definitions:cardDefs,resolveArt:resolveCardArt,fx,numbers:options.numbers,numberMotion:options.numberMotion,onIntent:i=>{if(i.type==="activate")activateCard(i.cardIds[0]);}});market.classList.add("tt-kit");cardKit.mountZone(market,{id:"buildings",heightLimit:()=>Math.max(0,market.clientHeight)});}catch{cardKit?.dispose();cardKit=null;market.classList.remove("tt-kit");}
 function showMoves(ms){show(ms.map(m=>btn(moveLabel(m),()=>apply(m))));}
 function moveLabel(m){if(m.kind==="choose-monument")return name(m.cardId);return [m.tiny?"작은 마을":"",({"event-done":"마침","event-build":"건물 배치","event-place":"자원 추가","event-remove":"자원 제거","event-mark":"자원 지정","event-stock":"자원 보관","event-count":"건설 기록","event-replace":"건물 교체","warehouse-store":"창고 보관","warehouse-swap":"창고 교환","depot-use":"보급소 사용","skip-resource":"배치 생략",cavern:"동굴에 보관","event-reserve":"건물 예약","event-bazaar":"시장 이동","event-bazaar-init":"시장 준비","watch-build":"감시탑 무료 건설","watch-decline":"감시탑 건설 포기","watch-end":"감시탑 종료","bank-skip":"자원 지정 생략","fort-skip":"요새 차례 생략","bond-store":"주택 위 보관","build":"건설","place":"자원 배치"})[m.kind]??m.kind,m.cardId?name(m.cardId):"",Number.isInteger(m.target)?(m.target+1)+"번 건설":"",m.resource?res[m.resource]?.[0]:"",Number.isInteger(m.index)?(m.index+1)+"번 칸":"",Number.isInteger(m.at)?(m.at+1)+"번 건물":""].filter(Boolean).join(" · ");}
 function chooseBoard(i){if(!own()||watch!==me)return;const ms=legal();if(s.phase==="place"){const opts=ms.filter(m=>m.kind==="place"&&!!m.tiny===tinyView&&m.index===i&&(!resource||m.resource===resource));if(opts.length===1)apply(opts[0]);else if(opts.length)showMoves(opts);return;}if(["build","watch"].includes(s.phase)&&!selected){const opts=ms.filter(m=>m.kind.startsWith("event-")&&!!m.tiny===tinyView&&(m.index===i||m.target===i)||m.kind==="watch-build"&&!tinyView&&m.index===i);if(opts.length===1)apply(opts[0]);else if(opts.length)showMoves(opts);return;}if(["build","watch"].includes(s.phase)&&selected){const choices=ms.filter(m=>m.kind==="build"&&!!m.tiny===tinyView&&m.cardId===selected&&m.target===i);if(choices.length===1)apply(choices[0]);else if(choices.length){const grouped=choices[matchIndex%choices.length];show([el("p","","사용 자원: "+grouped.consumed.map(j=>j+1).join(", ")),btn("건설 확정",()=>apply(grouped)),btn("다른 도안",()=>{matchIndex++;chooseBoard(i);})]);}}}
 let standingTurn=null;function render(){if(dead)return;for(const h of fallbackCards.splice(0))h.dispose();if(!s){top.replaceChildren(el("span","tt-note","방장 설정 대기"));return;}const activeSeat=s.phase==='over'?null:(players[s.seat]?.seat??s.seat);if(activeSeat!==standingTurn){if(standingTurn!==null)options.standingAvatars?.set(standingTurn,0);standingTurn=activeSeat;if(activeSeat!==null)options.standingAvatars?.set(activeSeat,2);}const ms=legal(),t=s.towns[watch]??s.towns[me],mine=s.towns[me],builds=ms.filter(m=>m.kind==="build"&&!!m.tiny===tinyView&&m.cardId===selected);
 root.dataset.solo=String(s.towns.length===1);opps.hidden=s.towns.length===1;
 const phase=({name:"자원 선택",place:"자원 배치",build:s.events.length?"효과 처리":"건설",watch:"감시탑 효과","choose-monument":"기념물 선택"})[s.phase]??"";
 const turn=s.phase==="over"?"정산":(s.round+1)+"턴 · "+(own()?"":(players[s.seat]?.name??"상대")+" · ")+phase+(s.named&&s.phase==="place"?" · "+(res[s.named]?.[0]??""):"");
 const scoreButton=btn("",()=>s.phase==="over"?result():showMyScore(),"tt-live-score"),scoreLabel=el("span","tt-live-score-label",s.phase==="over"?"내 점수":"내 예상"),scoreValue=el("span","tt-live-score-value","—");scoreButton.append(scoreLabel,scoreValue);uiRole(scoreButton,"button-normal");
 try{const p=myProjection();scoreValue.textContent=p.total===null?"미확정":p.total+"점";if(Number.isFinite(p.total)){options.numberMotion?.bind?.(scoreValue,"tt-live-own",p.total,{tier:"standard",suffix:"점",animate:false});scoreButton.setAttribute("aria-label","내 "+(s.phase==="over"?"최종":"예상")+" 점수 "+p.total+"점. 상세 보기");}}catch{}
 const ownAvatar=el("span","tt-player-avatar tt-own-avatar");try{const a=options.avatar?.(players[me]?.seat??me,24);if(a?.matches?.(".ba-profile-standing,[data-ba-standing]"))ownAvatar.append(a);}catch{}
 top.replaceChildren(...(ownAvatar.hasChildNodes()?[ownAvatar]:[]),el("strong","tt-phase-number",turn),scoreButton,...(watch!==me?[btn("내 마을",()=>{watch=me;tinyView=false;render();})]:[]),...(t.tiny?[btn(tinyView?"큰 마을":"작은 마을",()=>{tinyView=!tinyView;render();})]:[]));
 opps.replaceChildren();s.towns.forEach((v,i)=>{if(i===me)return;const p=btn("",()=>{watch=i;tinyView=false;render();},"tt-opp"),mini=el("span","tt-mini");v.board.forEach(c=>{const n=el("i");if(typeof c==="string")n.style.background=res[c]?.[1];else if(c?.buildingId)n.style.background=typeColor[cards.get(c.buildingId)?.type];mini.append(n);});p.dataset.ttSeat=String(i);p.dataset.active=String(s.seat===i);p.dataset.watching=String(watch===i);const av=el("span","tt-player-avatar");try{const a=options.avatar?.(players[i]?.seat??i,"css");if(a?.nodeType===1)av.append(a);}catch{}p.append(av,mini,el("span","",(players[i]?.name??(i+1)+"번")+(v.finishedRound!==null?" · 완료":"")));if(speech.has(i))p.append(el("span","tt-speech",speech.get(i)));opps.append(p);});
 renderMarket(mine,ms);
 board.replaceChildren();anchors.clear();const shown=tinyView&&t.tiny?t.tiny:t.board;board.style.gridTemplateColumns="repeat("+(shown.length===4?2:4)+",minmax(0,1fr))";board.style.gridTemplateRows=board.style.gridTemplateColumns;shown.forEach((v,i)=>{const n=btn("",()=>chooseBoard(i),"tt-cell"),size=Math.sqrt(shown.length);n.dataset.zone=String((Math.floor(i%size/2)+Math.floor(i/(size*2)))%2);n.dataset.index=String(i);anchors.set(String(i),n);n.dataset.legal=String(watch===me&&ms.some(m=>!!m.tiny===tinyView&&(m.kind==="place"&&m.index===i&&(!resource||m.resource===resource)||m.kind.startsWith("event-")&&(m.index===i||m.target===i)||m.kind==="watch-build"&&m.index===i)));n.dataset.match=String(watch===me&&builds.some(m=>m.consumed.includes(i)));n.dataset.post=String(watch===me&&builds.some(m=>m.posts?.includes(i)));n.dataset.target=String(watch===me&&builds.some(m=>m.target===i));n.setAttribute("aria-label",(i+1)+"번 칸 "+(typeof v==="string"?res[v]?.[0]:v?.buildingId?name(v.buildingId):"빈칸"));if(typeof v==="string")n.append(cube(v));else if(v?.buildingId){const c=cards.get(v.buildingId),p=el("span","tt-building",buildingGlyph[c?.type]??"⌂");p.style.setProperty("--type",typeColor[c?.type]??"#666");const token=art("building-token",TYPE_ART_SLOTS[c?.type]);if(token){p.textContent="";p.style.background="center / contain no-repeat url("+JSON.stringify(token)+")";p.style.clipPath="none";p.style.boxShadow="none";}n.append(p);const held=[...(v.stored??[]),...(v.storedResource?[v.storedResource]:[]),...(v.resource?[v.resource]:[])];if(held.length){const stock=el("span","tt-stock"),fallback=el("span","tt-stock-fallback",held.map(r=>res[r]?.[0]??r).join("·"));stock.append(fallback);n.append(stock);anchors.set("stock-"+i,stock);}}board.append(n);});
 if(grid){const size=Math.sqrt(shown.length);grid.setBoard(shown.map((v,i)=>({x:i%size,y:Math.floor(i/size),color:typeof v==="string"?res[v][1]:v?.buildingId?typeColor[cards.get(v.buildingId)?.type]:((Math.floor(i%size/2)+Math.floor(i/(size*2)))%2?"#b9c994":"#a4b481")})),{x:0,y:0,width:size,height:size},{preserveScale:true});layoutAnchors();}
 resources.replaceChildren();const offered=s.phase==="name"&&s.mode==="solo"?s.deck.face.map((r,i)=>[r,i]):Object.keys(res).slice(0,5).map(r=>[r,null]);for(const [r,i] of offered){const n=btn("",()=>{if(s.phase==="name"){const choices=ms.filter(m=>m.kind==="name"&&(i===null?m.resource===r:m.slot===i));if(choices.length===1)apply(choices[0]);else if(choices.length)showMoves(choices);}else{resource=r;render();}},"tt-resource");n.append(cube(r),el("span","",res[r][0]));n.dataset.resource=r;if(i!==null)n.dataset.slot=String(i);n.dataset.drag="resource";n.dataset.selected=String(resource===r||s.named===r);n.disabled=!own()||!["name","place"].includes(s.phase)||!ms.some(m=>s.phase==="name"?m.kind==="name"&&(i===null?m.resource===r:m.slot===i):m.kind==="place"&&m.resource===r);resources.append(n);anchors.set("supply-"+(resources.children.length-1),n);uiRole(n,"button-normal");}
 syncTokens(shown,offered);
 actions.replaceChildren(btn("카드 설명",()=>{if(selected)detail(cards.get(selected));else guideList();}));
 const special=ms.filter(m=>m.tiny||!["name","place","build","end","watch-end"].includes(m.kind));const x=btn(s.events.length?"효과 처리":special.length?"특수 행동":"건설 "+new Set(ms.filter(m=>m.kind==="build").map(m=>m.cardId)).size+"종",()=>{if(special.length)showMoves(special);else show(ms.filter(m=>m.kind==="build").map(m=>btn(name(m.cardId)+" · "+(m.target+1)+"번",()=>apply(m))));});x.disabled=!own()||(!special.length&&!ms.some(m=>m.kind==="build"));actions.append(x);
 const end=btn(s.phase==="over"?"결과 보기":"턴 종료",()=>{if(s.phase==="over")result();else{const m=ms.find(m=>["end","watch-end"].includes(m.kind));if(m)apply(m);}},"tt-primary");end.disabled=s.phase!=="over"&&!ms.some(m=>["end","watch-end"].includes(m.kind));actions.append(end);for(const b of actions.children)uiRole(b,b===end?"button-primary":"button-normal");
 }
 function result(){if(guest&&!finalResult)return;const r=guest?finalResult:(options.result?.(s)??autoDraftResults(s));if(s.phase==='over'&&r.ranking)options.standingAvatars?.finish(r);const rows=r.scores??r.ranking??[];const summaryRows=rows.map(t=>{const d=el("details","tt-result-detail"),head=el("summary","tt-result-line"),label=el("span","",players.find(p=>p.seat===t.seat)?.name??players[t.seat]?.name??(t.seat+1)+"번"),score=el("span","tt-phase-number",t.score===null?"미확정":t.score+"점");head.append(label,score);d.append(head);if(Number.isFinite(t.score))try{options.numberMotion?.bind?.(score,"tt-final-"+t.seat,t.score,{tier:"standard",suffix:"점",animate:false});}catch{}const add=(detail,title)=>{if(!detail)return;d.append(el("strong","",title));const groups=new Map();for(const e of detail.entries??[]){const id=e.key.includes(":")?e.key.split(":")[1]:e.key;groups.set(id,(groups.get(id)??0)+e.points);}for(const [id,pts] of groups){const row=el("div","tt-result-line");row.append(el("span","",id==="empty"?"빈칸 감점":name(id)),el("span","tt-phase-number",(pts>0?"+":"")+pts+"점"));d.append(row);}d.append(el("p","tt-note","식량 공급 "+(detail.fed?.length??0)+"칸"));};add(t.detail,"내 마을");add(t.tiny,"작은 마을");return d;});show([el("strong","","최종 정산 · 최적 식량 배분"),...summaryRows,...(options.finish&&r.ranking?[btn("결과 기록",()=>{if(!finished){finished=true;options.finish(r);}})]:!net?[btn("다시 시작",()=>{s=create();feeding=null;selected=null;watch=me;overlay.hidden=true;render();schedule();})]:[])]);}
 function receive(v,rev){if(dead||!v||rev<lastRev)return;const old=s,consecutive=lastRev>=0&&rev===lastRev+1;waiting=false;lost=false;lastRev=rev;if(v.setup){s=null;render();return;}s=v;selected=null;resource=null;watch=me;tinyView=false;render();if(consecutive&&old&&!old.setup)presentTownChanges(old,me,false,'net:'+rev);}
 if(host){offs.push(net.onMove((seat,m)=>{const i=players.findIndex(p=>p.seat===seat);if(dead||!remote(i)||!remoteMoveOK(s,i,m))return false;advance(m);return true;}),net.on("lost",()=>{render();schedule();}),net.on("restored",()=>{render();schedule();}));}
 if(guest){offs.push(net.on("note",(type,d)=>{if(type!=="say"||typeof d?.t!=="string")return;const i=players.findIndex(p=>p.seat===d.seat);if(i<0||i===me||players[i]?.human||players[i]?.remote)return;const line=d.t.slice(0,80);if(dialogueDisplay)dialogueDisplay.show(i,line);else refreshSpeech(i,line);}),net.on("view",receive),net.on("reject",()=>{waiting=false;render();}),net.on("lost",()=>{lost=true;waiting=false;render();}),net.on("restored",()=>{lost=false;render();}),net.on("end",r=>{finalResult=r;if(s?.phase==="over")render();}));finalResult=net.result??null;receive(net.view,net.rev??0);}
 const dragMoves=(d,i)=>{
 if(!own()||watch!==me||i==null)return [];
 if(d.cardId)return legal().filter(m=>m.kind==="build"&&!!m.tiny===tinyView&&m.cardId===d.cardId&&m.target===i);
 if(s.phase==="name"&&s.mode==="solo"&&!guest&&!tinyView){const m=legal().find(m=>m.kind==="name"&&m.slot===d.slot);if(!m)return [];const next=draftApply(s,m,()=>0);return draftLegalMoves(next).filter(m=>m.kind==="place"&&!m.tiny&&m.resource===d.resource&&m.index===i);}
 return legal().filter(m=>m.kind==="place"&&!!m.tiny===tinyView&&m.index===i&&m.resource===d.resource);
 };
 const targetAt=p=>{if(grid){const r=grid.main.getBoundingClientRect(),size=boardSize();if(!BoardDrag.inside(p,r))return null;const w=grid.camera.screenToWorld(p.x-r.left,p.y-r.top),c=BoardSpace.cellAt(w,{size:48});return c.x>=0&&c.y>=0&&c.x<size&&c.y<size?c.y*size+c.x:null;}const hit=BoardDrag.hitDOM(board,p,"[data-index]");if(hit)return Number(hit.dataset.index);const r=board.getBoundingClientRect(),size=board.children.length===4?2:4;if(!r.width||!r.height||!BoardDrag.inside(p,r))return null;const c=BoardSpace.cellAt({x:(p.x-r.left)*size/r.width,y:(p.y-r.top)*size/r.height});return c.x>=0&&c.y>=0&&c.x<size&&c.y<size?c.y*size+c.x:null;};
 drag=BoardDrag.mount(root,{enabled:()=>!guest&&own()&&watch===me&&["name","place","build","watch"].includes(s.phase),revision:()=>revision,anchor:"center",touchLift:0,threshold:5,
 selector:"[data-resource],[data-tt-build=true]",source:n=>n.dataset.resource?((s.phase==="place"||s.phase==="name"&&s.mode==="solo")?{resource:n.dataset.resource,slot:n.dataset.slot===undefined?null:Number(n.dataset.slot),label:res[n.dataset.resource]?.[0]}:null):n.dataset.card?{cardId:n.dataset.card,label:name(n.dataset.card)}:null,
 target:targetAt,targets:()=>Array.from(board.children,(_,i)=>i),validate:(d,i)=>dragMoves(d,i).length>0,
 highlightTargets:(d,ts)=>{for(const n of board.children)n.dataset.dragLegal=String(ts.some(t=>t.target===Number(n.dataset.index)&&t.ok));},
 preview:(d,i,v)=>{for(const n of board.children)n.dataset.dragTarget=String(v.ok&&Number(n.dataset.index)===i);},
 commit:(d,i)=>{let moves=dragMoves(d,i);if(!moves.length)return false;if(s.phase==="name"){const pick=legal().find(m=>m.kind==="name"&&m.slot===d.slot);if(!pick||!apply(pick))return false;moves=dragMoves(d,i);}
 if(moves.length===1)return apply(moves[0]);if(moves.length>1){showMoves(moves);return false;}return false;},
 ghost:(d,n)=>{const v=BoardDrag.visualClone(d.resource?n.querySelector(".ba-token")??n.querySelector(".tt-cube")??n:n);if(v&&d.resource&&!v.classList?.contains("ba-token")){v.style.backgroundColor=res[d.resource][1];v.style.borderRadius="5px";}return v;},
 ghostSize:d=>{const r=board.firstElementChild?.getBoundingClientRect();return d.resource&&r?{width:Math.min(40,r.width*.65),height:Math.min(40,r.height*.65)}:null;},
 feedback:(kind)=>{if(kind==="pickup")fx?.sfx?.("pick");}
 });
 if(host&&s)net.publish(s);
 const resize=()=>{if(!dead&&s)render();};const refreshCards=()=>{if(!dead)cardKit?.refreshLayout();};for(const link of cardStyles)link.addEventListener("load",refreshCards,{once:true});root.ownerDocument.defaultView?.addEventListener?.("resize",resize);render();refreshCards();schedule();return {destroy(){dead=true;root.ownerDocument.defaultView?.removeEventListener?.("resize",resize);cardKit?.dispose();guideInspector?.dispose();guideRenderer?.dispose();dialogueDisplay?.dispose();grid?.destroy();clearTimeout(timer);for(const off of offs)try{off?.();}catch{}drag?.destroy();tokenHandle?.destroy();fx?.cancel?.();root.remove();},getState:()=>JSON.parse(JSON.stringify(s))};
}
