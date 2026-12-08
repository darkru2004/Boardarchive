import * as engine from './machi-koro-2-engine.js';
import {createCardKit} from '../src/card-kit.js';
import {createCardRenderer} from '../src/card-renderer.js';
import {createCardFXAdapter} from '../src/card-adapters.js';
import {mountTokenEngine,safeArt} from '../src/token-engine.js';
import {createTokenEffects} from '../src/token-adapters.js';
import {createDicePresenter} from '../src/dice-presenter.js';
export const meta={id:'machi-koro-2',name:'미니빌 2',version:'0.1.0',compatVersion:1,players:{min:2,max:5},minutes:45,net:{guests:1,multiGuests:3},autosave:{schema:1}};
export const {newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,remoteMoveOK}=engine;
const CSS="\n.g-machi-koro-2{--mk-ink:#f7ecd6;--mk-gold:#efd18a;position:relative;height:var(--mk-h,720px);max-height:100dvh;min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column;gap:4px;padding:5px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 25%,#604733,#2e241d 85%);color:var(--mk-ink);font:13px var(--fk,system-ui);border-radius:10px}\n.g-machi-koro-2 *{box-sizing:border-box}.g-machi-koro-2 button{font:inherit;font-weight:700;border:1px solid #b2a08166;background:#4b382b;color:var(--mk-ink);border-radius:7px;min-height:44px;padding:5px 8px;cursor:pointer;touch-action:manipulation}.g-machi-koro-2 button:disabled{opacity:.46;cursor:default}.g-machi-koro-2 .mk-primary{background:linear-gradient(#efd18a,#c79d56);color:#312219;border:1px solid #ffe0a2}\n.g-machi-koro-2 .mk-head,.g-machi-koro-2 .mk-city-head,.g-machi-koro-2 .mk-status,.g-machi-koro-2 .mk-tray,.g-machi-koro-2 .mk-dock{display:flex;align-items:center;gap:5px;flex:none;min-width:0}.g-machi-koro-2 .mk-head strong,.g-machi-koro-2 .mk-city-head strong,.g-machi-koro-2 .mk-status strong{flex:1;min-width:0}.g-machi-koro-2 .mk-head button,.g-machi-koro-2 .mk-city-head button{min-height:30px;font-size:11px;padding:4px 10px}\n.g-machi-koro-2 .mk-seats{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;flex:none}.g-machi-koro-2 .mk-seat{display:grid;grid-template-columns:1fr 1fr;align-items:center;justify-items:center;gap:1px;padding:3px;min-height:47px;background:#30251c;min-width:0}.g-machi-koro-2 .mk-seat img{max-width:22px;max-height:22px;border-radius:50%}.g-machi-koro-2 .mk-seat-name{max-width:100%;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g-machi-koro-2 .mk-seat b{color:var(--mk-gold);font:700 12px var(--fd,system-ui)}.g-machi-koro-2 .mk-stars{color:var(--mk-gold);white-space:nowrap;letter-spacing:-1px;font-size:12px}.g-machi-koro-2 .mk-current{outline:2px solid #f8dc9d;outline-offset:-1px}\n.g-machi-koro-2 .mk-market{display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:4px;flex:1;min-height:0}.g-machi-koro-2 .mk-market-row{display:flex;flex-direction:column;min-height:0;gap:2px;background:#1e171333;border-radius:6px;padding:2px}.g-machi-koro-2 .mk-row-label{display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#e9d8b7;flex:none;line-height:1.15;padding:0 2px}.g-machi-koro-2 .mk-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;justify-items:center;gap:3px;flex:1;min-height:0;container-type:size}\n.g-machi-koro-2 .mk-card{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:1px;position:relative;min-height:0;width:min(100%,calc(100cqh * 5 / 7));height:auto;aspect-ratio:5/7;max-height:100%;padding:3px;overflow:hidden;color:#22201b;text-align:center;background:linear-gradient(#ecf0e3,#a3c8e4);border:1px solid #fff9;border-radius:5px;box-shadow:0 2px 4px #0006;isolation:isolate}.g-machi-koro-2 .mk-blue{background:linear-gradient(#edf6fd,#a0c6e4)}.g-machi-koro-2 .mk-green{background:linear-gradient(#f1f6df,#9ac281)}.g-machi-koro-2 .mk-red{background:linear-gradient(#ffefde,#dc9b92)}.g-machi-koro-2 .mk-purple{background:linear-gradient(#f6edf8,#bda3d9)}.g-machi-koro-2 .mk-landmark{background:linear-gradient(#fff1bd,#ddb06b)}.g-machi-koro-2 .mk-card-top{font:900 clamp(10px,3vw,15px)/1 var(--fd,system-ui);position:relative;z-index:1}.g-machi-koro-2 .mk-card-pic{display:grid;place-items:center;min-height:0;overflow:hidden;background:#ffffff35;border-radius:4px}.g-machi-koro-2 .mk-card-pic span{font-size:clamp(15px,5.5vw,33px);line-height:1}.g-machi-koro-2 .mk-card-pic img{width:100%;height:100%;object-fit:contain}.g-machi-koro-2 .mk-card-name{font-size:clamp(8px,2.4vw,11px);line-height:1.05;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;z-index:2}.g-machi-koro-2 .mk-card-bottom{display:flex;justify-content:space-between;gap:1px;align-items:center;font:800 clamp(9px,2.5vw,12px)/1 var(--fd,system-ui);z-index:2;white-space:nowrap}.g-machi-koro-2 .mk-qty{background:#30251d;color:#fff5dd;padding:2px;border-radius:4px}.g-machi-koro-2 .mk-frame{position:absolute;width:100%;height:100%;inset:0;object-fit:fill;pointer-events:none;z-index:1}.g-machi-koro-2 .mk-empty{height:90%;width:85%;display:grid;place-items:center;border:1px dashed #d4c6aa44;border-radius:6px;color:#e4d2b46b}.g-machi-koro-2 .mk-hit{outline:2px solid #ffdc63;box-shadow:0 0 10px #ffc939}\n.g-machi-koro-2 .mk-status{font-size:11px;min-height:21px;padding:0 3px;line-height:1.2}.g-machi-koro-2 .mk-income{color:#ffe17b;white-space:nowrap;font-weight:900}.g-machi-koro-2 .mk-tray{justify-content:center;min-height:31px;background:#223c2f;border:1px solid #c4ad7966;border-radius:7px;font-size:11px}.g-machi-koro-2 .mk-dice{font:700 25px/1 var(--fd,system-ui);color:#fff3d9}\n.g-machi-koro-2 .mk-city{flex:none;background:#251d18;border:1px solid #a18a6266;border-radius:7px;padding:3px;min-width:0}.g-machi-koro-2 .mk-city-head{font-size:12px;padding:0 2px 3px}.g-machi-koro-2 .mk-city-head strong{color:var(--mk-gold)}.g-machi-koro-2 .mk-own{display:flex;align-items:center;gap:4px;height:clamp(66px,12dvh,98px);overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;min-width:0;padding:2px 1px}.g-machi-koro-2 .mk-own .mk-card{flex:none;width:auto;height:100%;max-width:85px}.g-machi-koro-2 .mk-dock{justify-content:center;min-height:44px}.g-machi-koro-2 .mk-dock button{flex:1}.g-machi-koro-2 .mk-muted{color:#cfbfa5;text-align:center;font-size:11px;flex:1}\n.g-machi-koro-2 .mk-overlay,.g-machi-koro-2 .mk-roll-overlay{position:absolute;inset:0;z-index:30;background:#120d09b9;display:grid;place-items:center;padding:12px}.g-machi-koro-2 .mk-panel,.g-machi-koro-2 .mk-roll-panel{background:linear-gradient(#544032,#2f241c);border:1px solid #e0bd7d99;border-radius:12px;padding:12px;width:min(100%,580px);max-height:95%;overflow:auto;display:flex;flex-direction:column;gap:8px;box-shadow:0 10px 30px #0008}.g-machi-koro-2 .mk-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.g-machi-koro-2 .mk-panel-head button{min-height:38px}.g-machi-koro-2 .mk-detail{display:flex;align-items:center;gap:14px}.g-machi-koro-2 .mk-detail .mk-card{width:125px;flex:none;height:175px}.g-machi-koro-2 .mk-detail .mk-card-name{font-size:12px}.g-machi-koro-2 .mk-detail .mk-card-pic span{font-size:45px}.g-machi-koro-2 .mk-detail-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.g-machi-koro-2 .mk-detail-grid .mk-card{width:100%;max-height:none}.g-machi-koro-2 .mk-swap{display:flex;flex-direction:column;gap:6px}.g-machi-koro-2 .mk-log{margin:0;padding:5px;border-bottom:1px solid #a18a6244}.g-machi-koro-2 .mk-big-dice{font-size:70px;text-align:center}.g-machi-koro-2 .mk-start{display:grid;gap:10px;align-content:center;max-width:440px;width:100%;height:100%;margin:auto;padding:20px;text-align:center}.g-machi-koro-2 .mk-start-symbol{font-size:60px}.g-machi-koro-2 .mk-start h2,.g-machi-koro-2 .mk-start p{margin:0 0 10px}\n@media(min-width:800px){.g-machi-koro-2{display:grid;grid-template-columns:minmax(0,2.4fr) minmax(230px,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:8px;padding:10px}.g-machi-koro-2 .mk-head{grid-column:1/-1}.g-machi-koro-2 .mk-seats{grid-column:1/-1}.g-machi-koro-2 .mk-market{grid-column:1;grid-row:3/6}.g-machi-koro-2 .mk-status{grid-column:2;grid-row:2;align-self:end;display:none}.g-machi-koro-2 .mk-tray{grid-column:2;grid-row:4}.g-machi-koro-2 .mk-city{grid-column:2;grid-row:3;display:flex;flex-direction:column;min-height:0}.g-machi-koro-2 .mk-own{height:auto;min-height:0;flex:1;align-content:start;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));overflow-y:auto;overflow-x:hidden;align-items:start}.g-machi-koro-2 .mk-own .mk-card{height:auto;width:100%;max-width:none}.g-machi-koro-2 .mk-dock{grid-column:2;grid-row:5}.g-machi-koro-2 .mk-card-name{font-size:12px}.g-machi-koro-2 .mk-card-pic span{font-size:36px}.g-machi-koro-2 .mk-start{grid-column:1/-1;grid-row:1/-1}}\n@media(max-height:650px) and (max-width:799px){.g-machi-koro-2{gap:2px;padding:3px}.g-machi-koro-2 .mk-seat{min-height:40px}.g-machi-koro-2 .mk-own{height:60px}.g-machi-koro-2 .mk-card-name{font-size:8px}.g-machi-koro-2 .mk-card-top,.g-machi-koro-2 .mk-card-bottom{font-size:9px}}\n\n.g-machi-koro-2 .mk-stat-panel{max-width:600px;gap:10px}.g-machi-koro-2 .mk-stat-tabs{display:flex;flex-wrap:wrap;gap:4px}.g-machi-koro-2 .mk-stat-tabs button{flex:1;min-width:64px;min-height:34px;font-size:11px}.g-machi-koro-2 .mk-stat-title{font-size:16px;font-weight:800;color:#f3d58f}.g-machi-koro-2 .mk-stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.g-machi-koro-2 .mk-stat-metric{display:grid;gap:3px;padding:8px;background:#1f17144d;border:1px solid #c9b37a55;border-radius:8px}.g-machi-koro-2 .mk-stat-metric small,.g-machi-koro-2 .mk-stat-note{font-size:11px;color:#dfceb3}.g-machi-koro-2 .mk-stat-metric strong{font-size:19px;color:#f3d58f;font-variant-numeric:tabular-nums}.g-machi-koro-2 .mk-stat-heading{font-size:13px;margin:6px 0 0;padding-top:7px;border-top:1px solid #bca77744}.g-machi-koro-2 .mk-stat-table{width:100%;border-collapse:collapse;font-size:11px;font-variant-numeric:tabular-nums}.g-machi-koro-2 .mk-stat-table th,.g-machi-koro-2 .mk-stat-table td{padding:5px 3px;text-align:right;border-bottom:1px solid #e0bd7d22;overflow-wrap:anywhere}.g-machi-koro-2 .mk-stat-table th:first-child,.g-machi-koro-2 .mk-stat-table td:first-child{text-align:left}.g-machi-koro-2 .mk-stat-bars{display:grid;gap:4px}.g-machi-koro-2 .mk-stat-bar-row{display:grid;grid-template-columns:100px minmax(0,1fr) 35px;gap:6px;align-items:center;font-size:11px}.g-machi-koro-2 .mk-stat-bar-row b{text-align:right;font-variant-numeric:tabular-nums}.g-machi-koro-2 .mk-stat-track{background:#17100d77;border-radius:4px;height:13px;overflow:hidden}.g-machi-koro-2 .mk-stat-bar{height:100%;border-radius:4px}.g-machi-koro-2 .mk-stat-highlight{padding:7px;border:1px solid #e7c77d66;border-radius:6px;font-weight:700;color:#f6d691;margin:0}.g-machi-koro-2 .mk-stat-note{margin:0;line-height:1.45}.g-machi-koro-2 .mk-stat-dist{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px;text-align:center}.g-machi-koro-2 .mk-stat-diecol{display:grid;gap:2px;min-width:0;font-size:10px}.g-machi-koro-2 .mk-stat-diebars{display:flex;align-items:flex-end;justify-content:center;height:55px;gap:1px}.g-machi-koro-2 .mk-stat-diebars>div{width:42%;border-radius:2px 2px 0 0}.g-machi-koro-2 .mk-stat-die-all{background:#a6a49a}.g-machi-koro-2 .mk-stat-die-own{background:#e9c46e}.g-machi-koro-2 .mk-stat-diecol small{font-size:9px;font-variant-numeric:tabular-nums}\n\n.g-machi-koro-2 .mk-market-line{display:flex;gap:3px;flex:1;min-height:0;align-items:stretch}\n.g-machi-koro-2 .mk-grid{display:block;flex:1;min-width:0;min-height:0;container-type:normal}\n.g-machi-koro-2 .mk-grid .ba-card-zone,.g-machi-koro-2 .mk-grid .ba-card-zone-body,.g-machi-koro-2 .mk-grid .ba-card-zone-hand{height:100%;min-height:0}\n.g-machi-koro-2 .mk-grid .ba-card-hand{height:100%;overflow:hidden}\n.g-machi-koro-2 .ba-card-zone-header{display:none}\n.g-machi-koro-2 .mk-deck-slot{width:19px;flex:none;align-self:center}\n.g-machi-koro-2 .mk-deck-slot .ba-card-zone-decor{padding:0 1px 4px}\n.g-machi-koro-2 .mk-deck-slot .ba-card-zone-empty{padding:0;font-size:9px}\n.g-machi-koro-2 .mk-deck-slot .ba-card-fallback{font-size:5px;line-height:1}\n.g-machi-koro-2 .ba-card-hand-item{padding:0!important;border:0!important;min-height:0!important;border-radius:0;background:none!important}\n.g-machi-koro-2 .ba-card-body{box-shadow:inset 0 0 0 1px #fff9,0 2px 4px #0005}\n.g-machi-koro-2 .ba-card-layer-text{font-size:clamp(7px,13cqw,28px)}\n.g-machi-koro-2 .ba-card-layer-icon{font-size:clamp(12px,42cqw,120px)}\n.g-machi-koro-2 .ba-card-layer-text:last-of-type{font-size:clamp(7px,12cqw,24px)}\n.g-machi-koro-2 .mk-sdk-badges{position:absolute;bottom:2%;left:5%;right:5%;height:12%;display:flex;justify-content:space-between;align-items:center;font:800 clamp(7px,13cqw,25px)/1 var(--fd,system-ui);color:#282118;pointer-events:none;z-index:2}\n.g-machi-koro-2 .mk-sdk-badges .mk-qty{padding:1px 2px;margin-left:auto}\n.g-machi-koro-2 .mk-own{display:block;overflow:hidden;padding:0}\n.g-machi-koro-2 .mk-own .ba-card-hand{overflow-x:auto;overflow-y:hidden}\n.g-machi-koro-2 .mk-detail-card{width:min(120px,35vw);min-width:0;flex:none;padding:0;background:none;border:0}\n.g-machi-koro-2 .mk-detail-grid .mk-detail-card{width:100%}\n.g-machi-koro-2 .mk-wallet,.g-machi-koro-2 .mk-bank{min-width:0;pointer-events:none}\n.g-machi-koro-2 .mk-wallet-other{grid-column:1 / -1;width:100%;height:30px}\n.g-machi-koro-2 .mk-wallet-own{flex:none;width:84px;height:32px}\n.g-machi-koro-2 .mk-bank{width:90px;height:29px;margin-left:auto;display:flex;align-items:center;gap:3px}\n.g-machi-koro-2 .mk-bank:before{content:'은행';font-size:9px;white-space:nowrap;color:#f7ecd6}\n.g-machi-koro-2 .mk-wallet .ba-token-tray,.g-machi-koro-2 .mk-bank .ba-token-tray{width:100%;height:30px;min-height:0;min-width:0;aspect-ratio:auto;padding:1px 3px;gap:1px;border:1px solid #9c8258;border-radius:5px;flex-wrap:nowrap;background-color:#31271b;overflow:hidden;justify-content:center}\n.g-machi-koro-2 .mk-wallet .ba-token,.g-machi-koro-2 .mk-bank .ba-token{width:26px;height:30px;transform:scale(.78);transform-origin:50% 50%}\n.g-machi-koro-2 .mk-wallet .ba-token-count{font-size:9px;padding:0 2px;top:0;right:0}\n.g-machi-koro-2 .mk-dice-display{display:flex;align-items:center;gap:5px}\n.g-machi-koro-2 .mk-seat{min-height:66px}\n.g-machi-koro-2 .mk-balance{color:var(--mk-gold);white-space:nowrap;font:700 12px var(--fd,system-ui)}\n.g-machi-koro-2 .mk-city-head strong{flex:1}\n@media(max-width:380px){.g-machi-koro-2 .mk-wallet-own{width:70px}.g-machi-koro-2 .mk-wallet .ba-token,.g-machi-koro-2 .mk-bank .ba-token{width:22px}.g-machi-koro-2 .mk-wallet-other .ba-token{transform:scale(.70)}}\n\n.g-machi-koro-2{isolation:isolate}\n.g-machi-koro-2 .mk-market,.g-machi-koro-2 .mk-city,.g-machi-koro-2 .mk-seats{position:relative;isolation:isolate;z-index:0}\n.g-machi-koro-2 .mk-dock{position:relative;z-index:25;isolation:isolate;flex-shrink:0;pointer-events:auto;min-height:44px}\n.g-machi-koro-2 .mk-dock>button{position:relative;z-index:1;pointer-events:auto;touch-action:manipulation;min-height:44px}\n.g-machi-koro-2 .mk-dock>button::before,.g-machi-koro-2 .mk-dock>button::after{pointer-events:none!important}\n.g-machi-koro-2 .mk-roll-overlay{z-index:35}\n.g-machi-koro-2 .mk-wallet,.g-machi-koro-2 .mk-wallet *,.g-machi-koro-2 .mk-bank,.g-machi-koro-2 .mk-bank *,.g-machi-koro-2 .ba-token-fx-host,.g-machi-koro-2 .ba-card-fx-ghost{pointer-events:none!important}\n\n/* MK V3 card bands: match the replacement 1000×1400 art; no shared renderer changes. */\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-body{background:linear-gradient(var(--ba-card-color,#a0c6e4) 0 20%,#eef0e7 20% 63%,#fff1d5 63% 100%)}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer-text{font-family:var(--fk,system-ui,sans-serif);line-height:1.12;font-size:6.4cqw;text-align:center;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;overflow:hidden}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(4){font-size:10.2cqw;line-height:1}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(5){font-size:8.2cqw;line-height:1.08}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(6){font-size:10cqw}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(7){font-size:4.9cqw}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(8){font-size:6.4cqw}\n.g-machi-koro-2 .ba-card[data-face=\"front\"] .ba-card-layer:nth-child(9){font-size:6.5cqw}\n.g-machi-koro-2 .ba-card-hand-item{position:absolute}.g-machi-koro-2 .mk-detail-card{position:relative}\n.g-machi-koro-2 .mk-sdk-badges{position:absolute;right:0;bottom:0;left:auto;top:auto;height:auto;width:auto;display:block;z-index:3;font:800 clamp(7px,2.4vw,13px)/1 var(--fd,system-ui);color:#fff;pointer-events:none}\n.g-machi-koro-2 .mk-sdk-badges[hidden]{display:none}\n.g-machi-koro-2 .mk-sdk-badges .mk-qty{display:block;background:#30281e;border:1px solid #f4d48c;border-radius:4px;color:#fff;padding:2px 3px}\n";
export function mount(container,ctx){
 const E=engine,doc=container.ownerDocument;
 const el=(tag,cls='',txt)=>{const e=doc.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e;};
 const button=(txt,fn,disabled=false,cls='')=>{const b=el('button',cls,txt);b.type='button';b.disabled=disabled;b.onclick=fn;if(!cls.includes('mk-seat')&&!cls.includes('mk-detail-card'))b.dataset.uiRole=cls.includes('mk-primary')?'button-primary':'button-secondary';return b};
 const root=el('section','g-machi-koro-2'),style=el('style');style.textContent=CSS;
 const sdkStyles=['card-kit.css','card-hand.css','card-zones.css','token-engine.css'].map(file=>{const link=el('link');link.rel='stylesheet';link.href=new URL('../src/'+file,import.meta.url).href;return link});
 container.append(...sdkStyles,style,root);
 const net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',remote=i=>host&&net.isRemote(i),offs=[];
 const me=guest?net.seat:ctx.players.findIndex(p=>p.human),name=i=>i===me?'나':ctx.players[i]?.name||'플레이어 '+(i+1),fast=ctx.fast===true||ctx.delay?.(100)===5,fx=ctx.fx?.scope?.(root);
 let s=guest?(net.view?.players?net.view:null):(!host&&ctx.resumeState?JSON.parse(JSON.stringify(ctx.resumeState)):null),dead=false,busy=false,finished=false,timer=null,rollTimer=null,dice=null,modal=null,logs=[],paused=false,waiting=false,lost=!!net?.lost,rev=net?.rev??-1,endRes=null,rollOverlay=null,rollGeneration=0,speechTimer=null;
 const head=el('div','mk-head'),seats=el('div','mk-seats'),market=el('div','mk-market'),status=el('div','mk-status'),city=el('div','mk-city'),dock=el('div','mk-dock'),tray=el('div','mk-tray');
 const art=(group,slot)=>(ctx.artAt?.(group)??ctx.art?.(group)??[])[slot-1];
 const speech=el('div','mk-speech');city.dataset.uiRole='panel-player';speech.hidden=true;speech.dataset.uiRole='bubble-speech';
 speech.style.cssText='position:absolute;z-index:20;left:8px;right:8px;bottom:145px;max-width:420px;margin:auto;background:#fff4d8;color:#3e2a18;border:1px solid #c6a56a;border-radius:9px;padding:7px 12px;box-shadow:0 3px 12px #0006;pointer-events:none;text-align:center;font-weight:700';
 const showSpeech=(seat,t)=>{if(!t)return;const line=name(seat)+' · '+String(t).slice(0,160);logs.unshift(line);logs=logs.slice(0,100);speech.textContent=line;speech.hidden=false;clearTimeout(speechTimer);speechTimer=setTimeout(()=>{speech.hidden=true},ctx.readMs?.(t)??2300)};
 const say=(seat,key)=>{if(guest||seat===me||ctx.players[seat]?.human||remote(seat))return;const t=ctx.dialogue?ctx.dialogue.say(seat,key,{eventId:'mk:'+s.serial+':'+key,fallback:key==='landmark'?'good':key==='loss'?'bad':'good'}):ctx.say?.(seat,key==='loss'?'bad':'good');if(t){showSpeech(seat,t);if(host)net.note('say',{seat,t})}};
 const icons={sushi:'🍣',wheat:'🌾',vineyard:'🍇',bakery:'🥐',cafe:'☕',flower:'🌷',store:'🏪',forest:'🌲','flower-shop':'💐',business:'🏢',corn:'🌽',stadium:'🏟',hamburger:'🍔',furniture:'🪑',district:'🏬',winery:'🍷',family:'🍽',apple:'🍎',warehouse:'📦',mine:'⛏',airport:'✈',amusement:'🎡',charter:'🏛',exhibit:'🖼',farmers:'🧺',forge:'⚒',french:'🍽',launch:'🚀',loan:'🏦',moving:'🚚',museum:'🏛',observatory:'🔭',park:'⛲',publisher:'📚',radio:'📡',soda:'🥤',mall:'🛍',tech:'💻',temple:'⛩',tv:'📺',cityhall:'🏛',renovation:'🛠',club:'🎩'};
 const rowLabels=['저수치 시설 1–6','고수치 시설 7–12','랜드마크'];
 const diceChars=['','⚀','⚁','⚂','⚃','⚄','⚅'];
 const human=()=>s&&s.seat===me&&!E.isOver(s)&&!busy&&!paused&&!waiting&&!lost;
 const fit=()=>{if(dead)return;const v=globalThis.visualViewport;root.style.setProperty('--mk-h',Math.max(300,Math.floor((v?v.height+v.offsetTop:globalThis.innerHeight)-root.getBoundingClientRect().top))+'px')};
 const play=(id,opts={})=>{try{return Promise.resolve(fx?.play?.(id,opts)).catch(()=>{})}catch{return Promise.resolve()}};
 const record=(events)=>{for(const e of events){let t='';const c=E.C[e.id];if(e.kind==='coins')t=(c?.name||'지원금')+' · '+name(e.to)+' +'+e.amount+(e.from==null?'':' / '+name(e.from)+' −'+e.amount);if(e.kind==='buy')t=name(e.from)+' · '+c.name+' 건설 (−'+e.amount+')';if(e.kind==='transfer')t=name(e.from)+' → '+name(e.to)+' · '+c.name;if(e.kind==='redistribute')t=name(e.to)+' · 공원 '+(e.amount>=0?'+':'')+e.amount;if(e.kind==='roll')t=name(e.from)+' · 주사위 '+s.dice.join(' + ');if(t)logs.unshift(t)}logs=logs.slice(0,100)};
 function close(){kit.closeInspector();for(const handle of modalCards.splice(0))handle.dispose();if(modal){modal.remove();modal=null;}if(!dead)schedule()}
 function popup(title,build){close();const overlay=el('div','mk-overlay'),panel=el('div','mk-panel'),bar=el('div','mk-panel-head');bar.append(el('strong','',title),button('닫기',close));panel.dataset.uiRole='panel-dialog';panel.append(bar);overlay.append(panel);root.append(overlay);modal=overlay;overlay.onclick=e=>{if(e.target===overlay)close()};build(panel);return panel}

 // Game-specific public layer definitions; shared card renderer owns all actual card DOM.
 const colors={red:'#dc9b92',green:'#9ac281',blue:'#a0c6e4',purple:'#bda3d9',landmark:'#ddb06b'};
 const artRef=(group,slot)=>({group,slot});
 const resolveArt=ref=>art(ref.group,ref.slot);
 // V3 art: fixed title/image/description bands. All copy is live text.
 const layer=(id,kind,rect,value,color='#29221b')=>({id,kind,rect,...(kind==='art'?{art:value,fit:'contain'}:{text:String(value),color})});
 const scopes={red:'상대 턴',blue:'모든 플레이어의 턴',green:'내 턴',purple:'내 턴 · 특수 효과',all:'전체 지속 효과',once:'즉시 발동',owner:'소유자 전용'};
 const symbolNames=['grain','fruit','flower','gear','bread','cup','major','combo'],symbolFallback=['🌾','🍎','🌸','⚙','🍞','☕','🏛','✦'];
 const costLabel=d=>'건설 '+(Array.isArray(d.cost)?d.cost.join('/')+' 코인':d.cost+'코인');
 const definitions=E.cards.map(d=>{
   const slot=d.row===2?(d.promo?8:d.scope==='all'?5:d.scope==='owner'?7:6):({blue:1,green:2,red:3,purple:4}[d.color]);
   const sym=symbolNames.indexOf(d.row===2?'major':d.icon)+1,hasFrame=!!art('frame',slot),heading=hasFrame?'#ffffff':'#202b36';
   // Keep the layer order fixed across art and fallback for sizing in game-local CSS.
   const layers=[
     layer('illustration',art('building',d.slot)?'art':'icon',[.046,.2143,.908,.4036],art('building',d.slot)?artRef('building',d.slot):icons[d.id]||'▣'),
     {...layer('frame','art',[0,0,1,1],artRef('frame',slot)),fit:'cover'},
     layer('roll','text',[.065,.0271,.665,.0679],d.row===2?'★':d.rolls.join('·'),heading),
     layer('name','text',[.065,.0979,.665,.0686],d.name,heading),
     layer('symbol',sym&&art('symbol',sym)?'art':'icon',[.789,.0479,.142,.1014],sym&&art('symbol',sym)?artRef('symbol',sym):symbolFallback[sym-1]||'★'),
     layer('scope','text',[.072,.6486,.856,.0486],scopes[d.row===2?d.scope:d.color],'#594831'),
     layer('effect','text',[.072,.7043,.856,.1521],d.description),
     layer('cost','text',[.072,.8643,.856,.075],costLabel(d),'#3d2b1b')
   ];
   return {id:d.id,label:d.name,aspect:{width:5,height:7},renderer:'layers',material:'none',fallback:{label:d.name,color:colors[d.color]},layers};
 });
 const backs=[1,2,3].map((n)=>({id:'back-'+n,label:rowLabels[n-1]+' 덱',aspect:{width:5,height:7},art:artRef('back',n),color:['#556d91','#586b45','#916d39'][n-1]}));
 const detailRenderer=createCardRenderer({document:doc,definitions,backs,resolveArt,numbers:ctx.numbers,onError:e=>console.warn('MK card detail',e)});
 const modalCards=[],marketSlots=[],deckSlots=[],marketZones=[],wallets=new Map(),own=el('div','mk-own'),cityHead=el('div','mk-city-head'),bank=el('div','mk-bank'),diceDisplay=el('div','mk-dice-display');
 const cardId=(zone,id)=>zone+'-'+id;
 const front=(zone,id,qty,cost=null)=>({id:cardId(zone,id),definitionId:id,face:'front',selectable:true,data:{qty,cost:Number.isFinite(cost)?cost:null,locked:cost===Infinity}});
 const kit=createCardKit({root,definitions,backs,resolveArt,numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx:ctx.fx,fxOwner:'game',onError:e=>console.warn('MK card SDK',e),onIntent:intent=>{
   if(intent.type!=='activate'||dead||modal||busy||!s)return;
   const zone=kit.getView()?.zones.find(z=>z.id===intent.zoneId),v=zone?.cards.find(x=>x.id===intent.cardIds[0]);if(!v)return;
   const d=E.C[v.definitionId];if(d)details(d,v.data?.qty??1,intent.zoneId.startsWith('market-'),intent.zoneId,v.id);
 }});
 let kitMounted=false,cardRev=0,tokenRev=0;
 function decorate(node,c,qty,cost,selected=false){
   if(!node)return;
   node.dataset.card=c.id;node.classList.toggle('mk-hit',selected);
   const body=node.querySelector('.ba-card-body');if(!body)return;
   const priceLayer=body.querySelector(':scope > .ba-card-layer:nth-child(9)');
   if(priceLayer)priceLayer.textContent=cost===null?costLabel(c):Number.isFinite(cost)?'건설 '+cost+'코인':'건설 불가';
   // Quantity belongs to the wrapper, not the illustration or rule text.
   let badge=node.querySelector(':scope > .mk-sdk-badges');if(!badge){badge=el('span','mk-sdk-badges');node.append(badge)}
   badge.replaceChildren();if(qty)badge.append(el('span','mk-qty','×'+qty));badge.hidden=!qty;
   if(node.tagName==='BUTTON')node.setAttribute('aria-label',c.name+' '+qty+'장'+(Number.isFinite(cost)?' 비용 '+cost+' 코인':''));
 }
 function card(c,{qty=0,cost=null,selected=false,onClick}={}){
   const handle=detailRenderer.render({id:'detail-'+c.id,face:'front',definitionId:c.id});modalCards.push(handle);
   const wrapper=button('',onClick||(()=>{}),false,'mk-detail-card');wrapper.append(handle.element);decorate(wrapper,c,qty,cost,selected);return wrapper;
 }
 function syncCards(){
   const zones=[],p=s.players[me<0?s.seat:me],decks=s.deckCounts??s.decks.map(d=>d.length);
   for(let r=0;r<3;r++){
     const zone='market-'+r,ids=Object.keys(s.market[r]).sort((a,b)=>E.C[a].slot-E.C[b].slot);
     zones.push({id:zone,role:'market',layout:'grid',columns:5,selection:'single',order:'locked',inspect:'front',cards:ids.map(id=>front(zone,id,s.market[r][id],E.price(s,id,me<0?s.seat:me))),minCardPx:22,preferredCardPx:120,minHitPx:24,padding:1,gap:3});
     zones.push({id:'deck-'+r,role:'deck',layout:'stack',selection:'none',count:decks[r],backKey:'back-'+(r+1),aspect:{width:5,height:7},minCardPx:16,preferredCardPx:24});
     deckSlots[r].setAttribute('aria-label',rowLabels[r]+' 덱 '+decks[r]+'장');
     marketZones[r].textContent=rowLabels[r]+' · 덱 '+decks[r]+'장';
   }
   const cards=E.cards.flatMap(d=>{const n=d.row===2?Number(p.landmarks.includes(d.id)):p.city[d.id]||0;return n?[front('city',d.id,n)]:[]});
   zones.push({id:'city',role:'tableau',layout:'row',selection:'single',inspect:'front',order:'locked',cards,minCardPx:32,preferredCardPx:60,minHitPx:32,padding:2,gap:4});
   if(!kit.setView({revision:++cardRev,zones,fullSync:true}))throw Error('MK card view rejected');
   for(const z of zones)for(const v of z.cards??[]){
     const d=E.C[v.definitionId],cost=z.id==='city'?null:v.data.locked?Infinity:v.data.cost;
     decorate(kit.getAnchor(z.id,v.id),d,v.data.qty,cost,z.id==='city'&&s.last.some(e=>e.kind==='coins'&&e.to===p.seat&&e.id===d.id));
   }
   kit.refreshLayout();
 }
 const coinDefs=[1,5,10].map((n,i)=>({type:'coin'+n,kind:'chip',label:n+'코인',artKey:'coin'+n,material:'metal',stack:'vertical',size:18,fallback:{shape:'circle',color:['#b88441','#c7a456','#e7c56b'][i],glyph:String(n)}}));
 const denom=n=>[Math.floor(n/10),Math.floor(n%10/5),n%5].map((qty,i)=>({type:['coin10','coin5','coin1'][i],qty}));
 const coinArt=id=>{const slot={coin1:1,coin5:2,coin10:3}[id];return slot?safeArt(art('coin',slot),doc):null};
 const mountCoins=()=>ctx.tokens?.mount(root,{definitions:coinDefs,resolveArt:coinArt,resolveAnchor:loc=>loc.zoneId==='bank'?bank:wallets.get(Number(loc.zoneId.slice(7)))??root,onDiagnostic:e=>console.warn('MK token SDK',e)})??mountTokenEngine(root,{definitions:coinDefs,resolveArt:coinArt,resolveAnchor:loc=>loc.zoneId==='bank'?bank:wallets.get(Number(loc.zoneId.slice(7)))??root,adapters:{fx:ctx.fx,numbers:ctx.numberMotion}});
 let tokens=null;
 function syncCoins(){
   if(!tokens)tokens=mountCoins();
   const zones=[{id:'bank',layout:'compact',tray:'rect'},...s.players.map(p=>({id:'wallet-'+p.seat,layout:'vertical',tray:'rect',showEmpty:false}))];
   const list=coinDefs.map(d=>({id:'bank-'+d.type,type:d.type,quantity:1,location:{zoneId:'bank'},visibility:'public'}));
   for(const p of s.players)for(const {type,qty} of denom(p.coins))list.push({id:'wallet-'+p.seat+'-'+type,type,quantity:qty,location:{zoneId:'wallet-'+p.seat},visibility:'public'});
   const result=tokens.setView({revision:++tokenRev,zones,tokens:list},{animate:false});if(!result.applied)throw Error('MK token view rejected: '+result.reason);
 }
 function balance(parent,seat,coins){
   const n=ctx.numberMotion?.bind?.(parent,'mk-balance-'+seat,coins,{prefix:'● ',tier:'text',image:false,semanticRole:'resource',animate:!busy&&!fast,popup:false,duration:240});
   if(!n)parent.textContent='● '+coins;
 }
 function details(c,qty,marketCard=false,zone=null,id=null){
   popup(c.name,panel=>{
     const row=el('div','mk-detail');row.append(card(c,{qty,cost:marketCard?E.price(s,c.id,me<0?s.seat:me):null}),el('p','',c.description));panel.append(row);
     if(c.row===2)panel.append(el('p','','건설 비용: '+c.cost.join(' / ')+' 코인 · '+(c.scope==='all'?'모든 도시 적용':c.scope==='once'?'건설 시 1회':'건설자 전용')));
     else panel.append(el('p','','발동: '+c.rolls.join(', ')+' · '+({red:'상대 턴에 징수',blue:'모든 턴',green:'내 턴',purple:'내 턴 특수 효과'}[c.color])));
     if(zone&&id)panel.append(button('카드 확대',()=>kit.inspect(zone,id)));
     if(marketCard){const m={type:'buy',id:c.id},ok=human()&&E.legalMoves(s).some(a=>a.type==='buy'&&a.id===c.id);panel.append(button('건설 '+(Number.isFinite(E.price(s,c.id,me<0?s.seat:me))?'· '+E.price(s,c.id,me<0?s.seat:me)+' 코인':''),()=>{close();act(m)},!ok,'mk-primary'))}
   });
 }
 function cityPanel(i){const p=s.players[i];popup(name(i)+'의 도시 · ● '+p.coins,panel=>{const list=el('div','mk-detail-grid');for(const c of E.cards){let qty=c.row===2?(p.landmarks.includes(c.id)?1:0):p.city[c.id]||0;if(qty)list.append(card(c,{qty,onClick:()=>details(c,qty)}))}if(!list.childNodes.length)list.append(el('p','','아직 건설한 시설이 없음'));panel.append(list)})}
 function history(){popup('게임 기록',p=>{for(const l of logs)p.append(el('p','mk-log',l));if(!logs.length)p.append(el('p','','아직 기록이 없음'))})}
 function setup(){root.replaceChildren();if(guest){root.append(el('p','','방장 시작 대기 중'));return}const panel=el('div','mk-start');panel.append(el('div','mk-start-symbol','🏙'),el('h2','','게임 구성'),el('p','','랜드마크 세 곳을 먼저 완성하거나 발사대를 건설하면 승리.'));for(const promo of [false,true])panel.append(button(promo?'본판 + 랜드마크 프로모':'기본판',()=>{s=E.newGame({players:ctx.players,options:{promo},rng:ctx.rng});logs=[];build();save();draw();schedule()},false,'mk-primary'));root.append(panel);fit()}
 function build(){
   root.replaceChildren(head,seats,market,status,tray,city,dock,speech);city.replaceChildren(cityHead,own);tray.replaceChildren(diceDisplay,bank);
   if(!kitMounted){
     for(let r=0;r<3;r++){const wrap=el('div','mk-market-row'),label=el('div','mk-row-label'),grid=el('div','mk-grid'),deck=el('div','mk-deck-slot');marketZones.push(label);marketSlots.push(grid);deckSlots.push(deck);const line=el('div','mk-market-line');line.append(deck,grid);wrap.append(label,line);market.append(wrap);kit.mountZone(grid,{id:'market-'+r,heightLimit:()=>Math.max(32,grid.clientHeight||90)});kit.mountZone(deck,{id:'deck-'+r});}
     kit.mountZone(own,{id:'city',heightLimit:()=>Math.max(36,own.clientHeight||72)});kitMounted=true;
   }
   fit()
 }
 let dockKey='';
 function drawDock(){
   const actor=s.seat,key=[s.serial,s.phase,actor,busy,paused,waiting,lost,!!endRes].join(':');
   if(key===dockKey&&dock.childNodes.length)return;dockKey=key;
   dock.replaceChildren();if(E.isOver(s)){dock.append(button('도시 결산 · 결과 보기',()=>settlementPanel(me),false,'mk-primary'));return}
   if(!human()){dock.append(el('span','mk-muted',lost?'연결이 끊겼어':waiting?'방장 확인 중…':paused?'일시정지':busy?'정산 중…':name(actor)+' 진행 중…'));return}
   if(s.phase==='roll'){dock.append(button('⚄ 1개 굴림',()=>requestRoll(1),false,'mk-primary'),button('⚄ ⚄ 2개 굴림',()=>requestRoll(2),false,'mk-primary'))}
   if(s.phase==='setup'||s.phase==='build'){dock.append(el('span','mk-muted','시장 카드 터치 → 건설'),button('건설 패스',()=>act({type:'pass'})))}
   if(s.phase==='swap')dock.append(button('시설 교환',swapPanel,false,'mk-primary'),button('교환 안 함',()=>act({type:'skip-swap'})));
   if(s.phase==='move-company')dock.append(button('양도할 시설 선택',givePanel,false,'mk-primary'));
 }
 function requestRoll(n){
   if(!human()||s.phase!=='roll')return;
   // Native click/keyboard activation is the sole submission path; never let
   // a stale inspector or decorative layer keep a legal action inaccessible.
   kit.closeInspector();
   if(modal)close();
   act({type:'roll',dice:n});
 }
 function draw(){
   if(dead||!s)return;fit();const actor=s.seat,p=s.players[me<0?actor:me];drawDock();
   head.replaceChildren(el('strong','',s.phase==='setup'?'초기 건설 '+(Math.floor(s.setupTurns/s.players.length)+1)+'/3':'턴 '+s.turn+' · '+(s.promo?'프로모':'기본')),...(host||guest?[]:[button(paused?'재개':'Ⅱ',()=>{paused=!paused;clearTimeout(timer);timer=null;draw();schedule()})]),button('기록',history));
   seats.replaceChildren();wallets.clear();for(const q of s.players.filter(q=>q.seat!==me)){const b=button('',()=>cityPanel(q.seat),false,'mk-seat'+(actor===q.seat?' mk-current':''));b.dataset.seat=q.seat;b.dataset.uiRole='panel-player';const a=ctx.avatar?.(q.seat,25);if(a?.nodeType===1)b.append(a);const money=el('b','mk-balance'),wallet=el('div','mk-wallet mk-wallet-other');wallets.set(q.seat,wallet);balance(money,q.seat,q.coins);b.append(el('span','mk-seat-name',name(q.seat)),money,el('span','mk-stars','★'.repeat(q.landmarks.length)+'☆'.repeat(Math.max(0,3-q.landmarks.length))),wallet);seats.append(b)}
   try{syncCards()}catch(error){console.error('MK card presentation',error)}
   const phase={setup:'시설 하나 건설 또는 패스',roll:'주사위 개수 선택',build:'시설 또는 랜드마크 하나 건설',swap:'비즈니스 센터 교환 선택', 'move-company':'오른쪽 상대에게 시설 양도',over:'게임 종료'}[s.phase];
   status.replaceChildren(el('strong','',E.isOver(s)?name(s.winner)+' 승리':name(actor)+' 차례 · '+phase));
   if(s.last.length){const incomes=s.last.filter(e=>e.kind==='coins'&&e.to===p.seat).reduce((a,e)=>a+e.amount,0);if(incomes)status.append(el('span','mk-income','+ '+incomes+' 코인'))}
   diceDisplay.replaceChildren(el('span','mk-dice',s.dice.map(d=>diceChars[d]).join(' ')||'주사위 대기'),el('span','',s.dice.length?'합계 '+s.dice.reduce((a,b)=>a+b,0):''));
   cityHead.dataset.seat=p.seat;const title=el('strong','','내 도시'),money=el('b','mk-balance'),wallet=el('div','mk-wallet mk-wallet-own');wallets.set(p.seat,wallet);balance(money,p.seat,p.coins);cityHead.replaceChildren(title,money,wallet,el('span','mk-stars','★'.repeat(p.landmarks.length)+'☆'.repeat(Math.max(0,3-p.landmarks.length))),button('전체',()=>cityPanel(p.seat)));try{syncCoins()}catch(error){console.error('MK token presentation',error)}

 }
 function swapPanel(){
   let give=null,target=null;const moves=E.legalMoves(s).filter(m=>m.type==='swap');
   popup('교환할 시설 선택',panel=>{const body=el('div','mk-swap');panel.append(body);
     const render=()=>{body.replaceChildren();const heading=el('b','',give?'2. 상대 도시와 시설 선택':'1. 내 시설 선택');body.append(heading);if(!give){for(const id of [...new Set(moves.map(m=>m.give))])body.append(button(E.C[id].name,()=>{give=id;render()}));}else{body.append(button('← 내 시설 다시 선택',()=>{give=null;target=null;render()}));if(target===null){for(const i of [...new Set(moves.filter(m=>m.give===give).map(m=>m.target))])body.append(button(name(i),()=>{target=i;render()}));}else{body.append(button('← 다른 상대',()=>{target=null;render()}));for(const m of moves.filter(m=>m.give===give&&m.target===target))body.append(button(E.C[m.take].name,()=>{close();act(m)},false,'mk-primary'));}}if(!moves.length)body.append(el('p','','가능한 교환 없음'));};render();panel.append(button('교환 안 함',()=>{close();act({type:'skip-swap'})}))})
 }
 function givePanel(){popup('양도할 시설 선택',p=>{p.append(el('p','','오른쪽 플레이어: '+name((s.seat+s.players.length-1)%s.players.length)));for(const m of E.legalMoves(s))p.append(button(E.C[m.id].name,()=>{close();act(m)},false,'mk-primary'))})}
 function save(){if(guest)return;if(host)net.publish(s);else if(!E.isOver(s))ctx.autosave?.(JSON.parse(JSON.stringify(s)))}
 function settlementPanel(seat){
   const data=(endRes??E.result(s)).detail?.settlement;
   if(!data){popup('게임 결과',panel=>{panel.append(el('p','','이전 버전에서 종료된 게임이라 누적 통계가 없습니다.'),button('순위 · 기록 보기',()=>{close();finish()},false,'mk-primary'))});return}
   const p=data.players.find(q=>q.seat===seat)??data.players[0],rolls=p.rolls;
   const cashText=n=>(n>0?'+':'')+n+' 코인';
   const label=id=>E.C[id]?.name??(id==='relief'?'지원금':id);
   const heading=(panel,t)=>panel.append(el('h3','mk-stat-heading',t));
   function metric(k,v){const x=el('div','mk-stat-metric');x.append(el('small','',k),el('strong','',v));return x}
   function table(headers,rows){const t=el('table','mk-stat-table'),thead=el('thead'),tr=el('tr');for(const h of headers)tr.append(el('th','',h));thead.append(tr);t.append(thead);const body=el('tbody');for(const row of rows){const r=el('tr');for(const cell of row)r.append(el('td','',cell));body.append(r)}t.append(body);return t}
   popup('도시 결산',panel=>{
     panel.classList.add('mk-stat-panel');
     const tabs=el('div','mk-stat-tabs');for(const q of data.players){const b=button(name(q.seat),()=>settlementPanel(q.seat),false,q.seat===p.seat?'mk-primary':'');b.setAttribute('aria-pressed',String(q.seat===p.seat));tabs.append(b)}panel.append(tabs);
     if(data.partial)panel.append(el('p','mk-stat-note','이전 버전에서 이어한 게임: 업데이트 후 기록된 구간만 집계합니다.'));
     const resultRow=(endRes??E.result(s)).ranking.find(r=>r.seat===p.seat);
     const title=el('div','mk-stat-title',name(p.seat)+'의 도시 · '+(resultRow?.rank??'-')+'위');panel.append(title);
     const grid=el('div','mk-stat-grid');grid.append(metric('총수입',p.total+' 코인'),metric('최종 잔액',p.final+' 코인'),metric('건설 투자',p.facilityCost+p.landmarkCost+' 코인'),metric('랜드마크',p.landmarks+'개'));panel.append(grid);
     heading(panel,'수입 · 지출 명세');
     panel.append(table(['항목','코인'],[['시작 잔액',p.opening],['은행 수입',cashText(p.bank)],['상대에게 징수',cashText(p.charged)],['상대에게 지불',cashText(-p.paid)],['시설 건설',cashText(-p.facilityCost)],['랜드마크 건설',cashText(-p.landmarkCost)],['공원 재분배',cashText(p.park)],['최종 잔액',p.final]]));
     heading(panel,'시설·효과별 누적 수익');
     const max=Math.max(1,...p.cards.map(r=>r.income)),bars=el('div','mk-stat-bars');
     for(const r of p.cards.filter(r=>r.income>0)){const line=el('div','mk-stat-bar-row'),nameEl=el('span','',label(r.id)),track=el('div','mk-stat-track'),bar=el('div','mk-stat-bar');bar.style.width=(100*r.income/max)+'%';bar.style.background=({red:'#d88a7e',blue:'#82b4db',green:'#8dbb79',purple:'#b499db',landmark:'#ddb06b'}[E.C[r.id]?.color]??'#bdb8a9');track.append(bar);line.append(nameEl,track,el('b','',r.income));bars.append(line)}
     if(!bars.childNodes.length)bars.append(el('p','mk-stat-note','기록된 수익 없음'));panel.append(bars);
     const best=p.cards.find(r=>r.income>0);if(best)panel.append(el('p','mk-stat-highlight','최고 수익: '+label(best.id)+' · '+best.income+' 코인 ('+(p.total?100*best.income/p.total:0).toFixed(1)+'%)'));
     heading(panel,'발동 및 투자 내역');
     panel.append(table(['시설·효과','발동','건설비','수입','수입/비용'],p.cards.map(r=>[label(r.id),r.activations,r.spent,r.income,r.spent?(r.income/r.spent*100).toFixed(0)+'%':'—'])));
     panel.append(el('p','mk-stat-note','발동은 시설 장수 기준이며 수입 0인 발동도 포함합니다. 공용 보너스는 수혜 시설의 수입에 합산합니다. 교환·양도 시설의 수익과 실제 건설비는 각자의 발생 시점에 기록하므로 수입/비용은 개별 카드의 순수익률이 아닙니다.'));
     heading(panel,'주사위 합계 분포');
     panel.append(el('p','mk-stat-note','내 굴림 '+(p.one+p.two)+'회 · 1개 '+p.one+'회 · 2개 '+p.two+'회 · 더블 '+p.doubles+'회'));
     const dist=el('div','mk-stat-dist'),maxRoll=Math.max(1,...data.rolls,...rolls);
     for(let i=1;i<=12;i++){const cell=el('div','mk-stat-diecol'),values=el('div','mk-stat-diebars'),a=el('div','mk-stat-die-all'),b=el('div','mk-stat-die-own');a.style.height=100*data.rolls[i]/maxRoll+'%';b.style.height=100*rolls[i]/maxRoll+'%';values.append(a,b);cell.append(el('small','',data.rolls[i]),values,el('b','',i),el('small','',rolls[i]));dist.append(cell)}panel.append(dist,el('p','mk-stat-note','전체 횟수(위, 회색 막대) · 내 횟수(아래, 황금 막대)'));
     heading(panel,'상대별 코인 거래');
     panel.append(table(['상대','받은 코인','지불 코인'],data.players.filter(q=>q.seat!==p.seat).map(q=>[name(q.seat),p.receivedFrom[q.seat],p.paidTo[q.seat]])));
     heading(panel,'도시별 수익 비교');
     panel.append(table(['플레이어','총수입','최종 잔액','랜드마크'],data.players.slice().sort((a,b)=>b.total-a.total).map(q=>[name(q.seat),q.total,q.final,q.landmarks])));
     panel.append(button('순위 · 기록 보기',()=>{close();finish()},guest&&!endRes,'mk-primary'));
   })
 }
 function finish(){if(finished||!s||!E.isOver(s)||guest&&!endRes)return;finished=true;ctx.finish?.(endRes??E.result(s))}
 function schedule(){if(dead||guest||!s||busy||paused||(!host&&modal)||timer||E.isOver(s)||s.seat===me||remote(s.seat))return;timer=setTimeout(()=>{timer=null;if(dead||busy||paused||(!host&&modal)||E.isOver(s)||s.seat===me||remote(s.seat))return;act(E.botChoose(s,ctx.players[s.seat]?.traits||{},ctx.rng).move,true)},ctx.delay?.(520)??520)}
 function cancelRoll(){rollGeneration++;clearTimeout(rollTimer);rollTimer=null;try{dice?.destroy()}catch(error){console.warn('MK dice cleanup',error)}finally{dice=null;rollOverlay?.remove();rollOverlay=null;busy=false}}
 function settle(plans=[]){if(dead)return;cancelRoll();try{draw();animateEvents(plans)}catch(error){console.error('MK settlement presentation',error)}finally{drawDock();schedule()}}
 function animateRoll(plans=[]){
  if(fast||fx?.on===false){settle(plans);return}
  cancelRoll();const gen=rollGeneration;busy=true;
  const complete=()=>{if(dead||gen!==rollGeneration)return;settle(plans)};
  // Establish recovery before any renderer/DOM call. The authoritative roll is
  // already committed; rendering failure cannot lock the next game action.
  rollTimer=setTimeout(complete,3500);
  try{
    draw();
    const o=el('div','mk-roll-overlay'),panel=el('div','mk-roll-panel'),fallback=el('div','mk-big-dice',s.dice.map(d=>diceChars[d]).join(' '));
    panel.append(el('strong','',name(s.seat)+' · 주사위'),fallback,button('결과 바로 보기',complete,false,'mk-primary'));o.append(panel);root.append(o);rollOverlay=o;
    dice=createDicePresenter({ctx,fx,engine:'v4',height:'190px'});
    const specs=s.dice.map((result,id)=>({id,type:'d6',result,color:'#f4eee0',ink:'#302921',style:'pips',material:'resin'}));
    const ok=dice.attach(fallback,specs,{key:'mk:'+s.serial,animate:true,label:'합계 '+s.dice.reduce((a,b)=>a+b,0),onSettled:complete});
    if(!ok){clearTimeout(rollTimer);rollTimer=setTimeout(complete,250)}
  }catch(error){console.warn('MK dice presenter fallback',error);complete()}

 }
 const rect=node=>{const r=node?.getBoundingClientRect?.();return r&&r.width>0&&r.height>0?{x:r.left,y:r.top,w:r.width,h:r.height}:null};
 const coinAnchor=i=>i===null?bank:wallets.get(i)||root.querySelector('[data-seat="'+i+'"]');
 const cardAnchor=(i,id)=>i===me?(kit.getAnchor('city',cardId('city',id))||city):coinAnchor(i);
 const marketAnchor=id=>kit.getAnchor('market-'+E.C[id]?.row,cardId('market-'+E.C[id]?.row,id))||market;
 const cardFX=createCardFXAdapter({root,fx:ctx.fx,getAnchor:(zone,id)=>zone==='market'?marketAnchor(id):cardAnchor(Number(zone),id),renderVisual:v=>E.C[v?.id]?detailRenderer.renderMotion({id:'flight-'+v.id,face:'front',definitionId:v.id}):null});
 const coinFX=createTokenEffects(root,{fx:ctx.fx,resolveDefinition:type=>coinDefs.find(d=>d.type===type),resolveArt:coinArt,flightProfile:()=>({duration:400,arc:.20,spin:12})});
 function measureEvents(events){
   return events.map((e,k)=>({e,k,from:rect(e.kind==='buy'?marketAnchor(e.id):e.kind==='transfer'?cardAnchor(e.from,e.id):coinAnchor(e.from)),coinFrom:rect(coinAnchor(e.from))}))
 }
 let shownSerial=-1;
 function animateEvents(plans){
   if(fast||fx?.on===false||!plans.length||shownSerial===s.serial)return;shownSerial=s.serial;
   const moves=[],coins=[],before=new Map(),after=new Map(),flows=new Map(),hits=new Map();
   const money=(seat,amount)=>{if(seat===null||!amount)return;const old=flows.get(seat)||{gain:0,loss:0};if(amount>0)old.gain+=amount;else old.loss-=amount;flows.set(seat,old)};
   let landmark=null,serial=s.serial;
   for(const {e,k,from,coinFrom} of plans){
     if(e.kind==='buy'||e.kind==='transfer')moves.push({id:e.id,type:e.kind==='buy'?'play':'transfer',fromZone:e.kind==='buy'?'market':String(e.from),toZone:String(e.to),from,visual:{id:e.id},eventId:'mk:'+serial+':'+k});
     if(e.kind==='buy'&&E.C[e.id].row===2)landmark=e;
     if(e.kind==='coins'){money(e.to,e.amount);money(e.from,-e.amount);if(E.C[e.id])hits.set(e.to+':'+e.id,{seat:e.to,id:e.id});}
     if(e.kind==='buy')money(e.from,-e.amount);
     if(e.kind==='redistribute')money(e.to,e.amount);
     if(!['coins','buy','redistribute'].includes(e.kind))continue;
     const fromSeat=e.kind==='redistribute'&&e.amount<0?e.to:e.from,toSeat=e.kind==='buy'||e.kind==='redistribute'&&e.amount<0?null:e.to,n=Math.abs(e.amount||0);
     const rr=e.kind==='redistribute'&&e.amount<0?rect(coinAnchor(fromSeat)):coinFrom,tt=rect(coinAnchor(toSeat));if(!n||!rr||!tt)continue;
     for(const {type,qty} of denom(n)){if(!qty)continue;const fromId='f'+k+type,toId='t'+k+type;before.set(fromId,rr);after.set(toId,tt);coins.push({kind:'move',type,fromId,toId,quantity:qty,samples:Math.min(3,qty)})}
   }
   cardFX.play(moves);coinFX.play(coins,before,after,{quality:fx?.level===1?'low':'normal'});for(const {e,k} of plans)if(e.kind==='buy'&&E.C[e.id]?.row!==2){const el=cardAnchor(e.to,e.id);if(el)void play('cardAction',{el,kind:'buildRise',sound:false,power:1,eventId:'mk:'+serial+':build:'+k});}
   // One effect per activated public facility group, one signed popup per seat and direction.
   for(const h of [...hits.values()].slice(0,8)){const target=cardAnchor(h.seat,h.id);if(!target)continue;const face=target.querySelector?.('.ba-card-body')||target;void play('cardAction',{el:face,kind:'incomePulse',sound:false,power:1,eventId:'mk:'+serial+':facility:'+h.seat+':'+h.id});}
   for(const [seat,{gain,loss}] of flows){const target=coinAnchor(seat);if(!target)continue;if(gain){ctx.numberMotion?.popup?.(target,gain,{kind:'resource',size:gain>=10?33:24,offsetY:-14,largeThreshold:10,art:true});void play('cardAction',{el:target,kind:'cashAward',sound:false,power:gain>=10?1.5:1,eventId:'mk:'+serial+':gain:'+seat});}if(loss){ctx.numberMotion?.popup?.(target,-loss,{kind:'resource',size:22,offsetY:gain?14:-8,art:false});void play('cardAction',{el:target,kind:'consume',sound:false,power:1,eventId:'mk:'+serial+':loss:'+seat});}}
   const mine=flows.get(me),largest=Math.max(0,...[...flows.values()].map(f=>f.gain));
   // Card movement owns card audio; this branch owns settlement audio, never duplicate adapter sound.
   if(largest>0)fx?.sfx?.(largest>=10?'chip.many':'res.gain');else if(mine?.loss||flows.size)fx?.sfx?.('res.loss');
   if(hits.size>=3&&largest>=8){for(const [seat,flow] of flows)if(flow.gain>=8)void play('cardAction',{el:coinAnchor(seat),kind:'scoreChain',sound:false,power:1.5,eventId:'mk:'+serial+':chain:'+seat});}
   if(landmark&&!E.isOver(s)){const anchor=cardAnchor(landmark.from,landmark.id);play('cardAction',{el:anchor,kind:'buildRise',text:E.C[landmark.id].name+' 완성',power:landmark.from===me?2:1,eventId:'mk-landmark-'+serial});}
   if(E.isOver(s)){
     const win=()=>{if(!dead&&s.serial===serial)play(s.winner===me?'win':'lose',{el:coinAnchor(s.winner)||root,board:root,text:name(s.winner)+' 승리',eventId:'mk-win-'+serial})};
     if(landmark?.id==='launch'&&s.winner===me)void play('cutscene',{card:cardAnchor(landmark.from,landmark.id),title:'발사대 완성',sub:'즉시 승리',style:'light',power:3,key:'mk-launch',eventId:'mk-launch-'+serial}).then(win);else win();
   }
 }
 function act(m,bot=false,fromRemote=false){
  if(dead||!s||E.isOver(s)||(!fromRemote&&(busy||paused||(!bot&&!human()))))return false;
  if(guest){if(!human())return false;waiting=true;if(!net.move({...m,seq:s.serial}))waiting=false;draw();return true}
  const actor=s.seat,oldMarket=new Map(Object.keys(E.C).map(id=>[id,rect(marketAnchor(id))])),oldSeats=new Map([null,...s.players.map(p=>p.seat)].map(i=>[i,rect(coinAnchor(i))]));
  const oldCards=new Map(Object.keys(E.C).map(id=>[id,rect(cardAnchor(me,id))]));
  if(fromRemote&&!E.remoteMoveOK(s,actor,m))return false;if(fromRemote&&busy)cancelRoll();
  try{E.applyMove(s,m,ctx.rng)}catch(e){console.error('machi-koro-2',e);return false}
  const plans=s.last.map((e,k)=>({e,k,from:e.kind==='buy'?oldMarket.get(e.id):e.kind==='transfer'&&e.from===me?oldCards.get(e.id):oldSeats.get(e.from),coinFrom:oldSeats.get(e.from)}));
  record(s.last);save();if(host&&E.isOver(s))net.end(E.result(s));
  const income=s.last.filter(e=>e.kind==='coins'&&e.to===actor).reduce((a,e)=>a+e.amount,0);
  if(m.type==='buy'&&E.C[m.id].row===2)say(actor,'landmark');else if(m.type==='roll'&&income>=3)say(actor,'income');else if(m.type==='roll'&&s.last.some(e=>e.kind==='coins'&&e.from===actor))say(actor,'loss');
  if(m.type==='roll'&&!host){animateRoll(plans);return true}
  if(m.type==='roll'&&host){animateRoll(plans);return true}
  try{draw();animateEvents(plans)}catch(error){console.error('MK action presentation',error)}finally{drawDock();schedule()}
  return true;
 }
 if(host){offs.push(net.onMove((seat,m)=>remote(seat)&&E.remoteMoveOK(s,seat,m)?act(m,false,true):false),net.on('lost',seat=>{logs.unshift(name(seat)+' · AI 대타');if(s)draw();schedule()}),net.on('restored',()=>{clearTimeout(timer);timer=null;if(s)draw();schedule()}));}
 if(guest){offs.push(net.on('view',(v,r)=>{if(dead||r<rev||!v?.players)return;const changed=!s||s.serial!==v.serial,old=s;rev=r;waiting=false;lost=false;if(changed&&modal)close();if(changed)cancelRoll();s=v;if(!old)build();const plans=changed&&old?measureEvents(s.last):[];if(changed&&old)record(s.last);draw();if(changed&&old&&v.serial===old.serial+1&&s.last.some(e=>e.kind==='roll'))animateRoll(plans);else if(changed&&old&&v.serial===old.serial+1)animateEvents(plans)}),net.on('reject',()=>{waiting=false;if(s)draw()}),net.on('lost',()=>{lost=true;waiting=false;cancelRoll();if(s)draw()}),net.on('note',(key,d)=>{if(key==='say'&&Number.isInteger(d?.seat)&&typeof d?.t==='string')showSpeech(d.seat,d.t)}),net.on('end',r=>{endRes=r;if(s)draw()}),net.on('takeover',()=>{if(s)draw()}),net.on('restored',()=>{if(s)draw()}));}
 const resize=()=>{fit();if(kitMounted)kit.refreshLayout()};globalThis.addEventListener?.('resize',resize);globalThis.visualViewport?.addEventListener('resize',resize);
 if(s){build();draw();if(host)save();schedule()}else setup();
 return {destroy(){dead=true;clearTimeout(timer);clearTimeout(speechTimer);cancelRoll();cardFX.dispose();coinFX.dispose();for(const h of modalCards.splice(0))h.dispose();kit.dispose();detailRenderer.dispose();tokens?.destroy();sdkStyles.forEach(n=>n.remove());offs.forEach(f=>f?.());globalThis.removeEventListener?.('resize',resize);globalThis.visualViewport?.removeEventListener('resize',resize);root.remove();style.remove()}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,viewFor,remoteMoveOK,mount};
