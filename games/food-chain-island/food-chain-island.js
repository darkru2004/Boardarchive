import rules,{animals,abilities,bounds,layouts} from './food-chain-island-rules.js';
import {BoardSpace} from '../../sdk/core/board-space.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import {indexedArt} from '../../sdk/core/art-slot.js';
import {createCardKit} from '../../sdk/src/card-kit.js';
import {createCardRenderer} from '../../sdk/src/card-renderer.js';
import {createCardFXAdapter} from '../../sdk/src/card-adapters.js';
import {normalizeSnapshot} from '../../sdk/core/card-zones.js';
const icons=['🌿','🐜','🕷️','🐁','🦎','🐀','🦇','🐍','🦝','🦊','🐈','🐺','🐅','🐊','🦁','🐻‍❄️'];
const short=['능력 없음','한 마리 이동 1~3칸','두 마리 각각 1칸 이동','한 마리 이동 1~2칸','단독 카드 제거','한 마리 이동 2칸','자신 이동 자유','두 더미 교환','다음: 차이 1이면 제거','다음: 대각선 포식','다음: 한 마리 건너 포식','자신 이동 1칸','다음: 2칸 포식','다음: 먹잇감 이동','다음: 차이 1만 포식','다음: 북극곰 포식 금지'];
const top=a=>a.at(-1),key=(x,y)=>x+','+y,xy=k=>k.split(',').map(Number);
export const meta=rules.meta;
const css=`
.g-food-chain-island{--ink:#f4f1db;--paper:#e7dfbd;box-sizing:border-box;position:relative;width:100%;height:calc(100vh - 10px - env(safe-area-inset-bottom,0px));height:calc(100dvh - 10px - env(safe-area-inset-bottom,0px));min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:4px;padding:4px;color:var(--ink);background-color:#183e37;background-image:radial-gradient(ellipse at 50% 42%,#527764,#183e37 72%);background-size:cover;font-family:var(--fk,sans-serif);container-type:inline-size}
.g-food-chain-island *{box-sizing:border-box}
.g-food-chain-island button{font:inherit;color:inherit;cursor:pointer}
.g-food-chain-island button:disabled{cursor:default;opacity:.4}
.g-food-chain-island .fci-hud{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:44px;padding:2px 45px 2px 5px;font-size:12px}
.g-food-chain-island .fci-hud strong{font:800 24px var(--fd,sans-serif);color:#ffe5a4}
.g-food-chain-island .fci-hud small{font-size:11px;color:#cce1c8}
.g-food-chain-island .fci-board{grid-row:2;min-width:0;min-height:0;overflow:hidden;overscroll-behavior:contain;position:relative;border-radius:8px;background:#142e262d;touch-action:none}
.g-food-chain-island .fci-grid{display:grid;grid-template-columns:repeat(var(--cols),var(--cw));gap:var(--gap);width:max-content;position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
.g-food-chain-island .fci-cell{position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;width:var(--cw);height:calc(var(--cw)*1.4);min-width:0;min-height:0;padding:0;isolation:isolate;border:1px dashed #b2d0b14a;border-radius:6px;background:#12392c30;touch-action:pan-x pan-y;text-align:left}
.g-food-chain-island .fci-cell.occupied{pointer-events:auto;background:linear-gradient(145deg,#e9e2bf,#c9d3ab);border:1px solid #9a9e78;color:#20372d;box-shadow:0 2px 3px #0005;touch-action:none}

.g-food-chain-island .fci-cell.source{border-color:#d3e9a7}
.g-food-chain-island .fci-cell.selected{outline:3px solid #ffd271;outline-offset:-3px;z-index:2}
.g-food-chain-island .fci-cell.legal{outline:3px solid #7dffa8;outline-offset:-3px;z-index:2}
.g-food-chain-island .fci-cell.legal:not(.occupied){pointer-events:auto;background:#83dca455;display:grid;place-items:center}
.g-food-chain-island .fci-cell.legal:not(.occupied)::after{content:'＋';font-size:23px;color:#e8ffdc}
.g-food-chain-island .fci-cell.hover{outline:3px solid #fff7b9;outline-offset:-3px;z-index:3}
.g-food-chain-island .fci-pan{position:absolute;inset:0;touch-action:none}
.g-food-chain-island .fci-mini{position:absolute;right:5px;top:5px;width:92px;height:76px;background:#16372aeb;border:1px solid #a9c6a0;border-radius:5px;z-index:5;touch-action:none;cursor:pointer}
.g-food-chain-island .fci-camera-tools{position:absolute;right:5px;bottom:5px;z-index:5;display:flex;gap:3px}
.g-food-chain-island .fci-camera-tools button{min-height:44px;min-width:44px;background:#16372aeb;border:1px solid #a9c6a0;border-radius:6px;font-weight:700}
.g-food-chain-island .fci-board [hidden]{display:none}

.g-food-chain-island .fci-cell.occupied{background:none;border-color:transparent;box-shadow:none;overflow:visible}
.g-food-chain-island .fci-cell.occupied.source{border-color:#d3e9a7}
.g-food-chain-island .fci-card-host,.g-food-chain-island .fci-sea-art{width:100%;min-width:0;pointer-events:none}
.g-food-chain-island .fci-card-host{height:100%;position:absolute;inset:0}
.g-food-chain-island .fci-card-host .ba-card-zone-header{position:absolute;right:4%;top:3%;min-height:0;z-index:3;background:#284b39;color:#fff;border-radius:4px;font:800 12px var(--fd,sans-serif);padding:1px 3px}
.g-food-chain-island .fci-cell[data-stack="false"] .ba-card-zone-header,.g-food-chain-island .fci-card-host .ba-card-zone-label,.g-food-chain-island .fci-card-host .ba-card-zone-browse,.g-food-chain-island .fci-sea-art .ba-card-zone-header{display:none!important}
.g-food-chain-island .fci-card-host .ba-card-hand,.g-food-chain-island .fci-sea-art .ba-card-hand{overflow:visible;touch-action:none}
.g-food-chain-island .fci-card-host .ba-card-zone-body{height:100%}
.g-food-chain-island .ba-card-body{color:#20372d}

.g-food-chain-island .ba-card-layer:nth-child(3){font-size:41cqw}
.g-food-chain-island .ba-card-layer:nth-child(3):has(+.ba-card-layer img){visibility:hidden}
.g-food-chain-island .ba-card-layer:nth-child(6){font:900 clamp(12px,23cqw,80px)/1 var(--fd,sans-serif)}
.g-food-chain-island .ba-card-layer:nth-child(6):has(+.ba-card-layer img){visibility:hidden}
.g-food-chain-island .ba-card-layer:nth-child(8){font-size:clamp(9px,13cqw,44px)}
.g-food-chain-island .ba-card-layer:nth-child(9){font-size:clamp(9px,13cqw,32px);padding:1px}
.g-food-chain-island .ba-card-layer:nth-child(10){display:none}
.g-food-chain-island .ba-card-inspector-card .ba-card-layer:nth-child(9){display:none}
.g-food-chain-island .ba-card-inspector-card .ba-card-layer:nth-child(10){display:grid;font-size:clamp(12px,8cqw,26px)}
.g-food-chain-island .fci-cell.selected,.g-food-chain-island .fci-cell.legal,.g-food-chain-island .fci-cell.hover{outline-offset:1px}
.g-food-chain-island .fci-actions [hidden],.g-food-chain-island .fci-camera-tools [hidden]{display:none!important}
.g-food-chain-island .ba-card-fx-host{position:absolute;inset:0;pointer-events:none;z-index:100}
.g-food-chain-island .fci-status{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px;min-height:61px;padding:5px 7px;background:#102c24c9;border:1px solid #648b70;border-radius:8px}
.g-food-chain-island .fci-status b{font-size:14px;display:block;color:#ffdf9c}
.g-food-chain-island .fci-status p{font-size:12px;margin:2px 0;line-height:1.3}
.g-food-chain-island .fci-action,.g-food-chain-island .fci-menu,.g-food-chain-island .fci-sheet button{min-height:44px;min-width:44px;padding:6px;border:1px solid #b9c9a5;border-radius:7px;background:#355545;font-size:12px;font-weight:700;color:#fff}
.g-food-chain-island .fci-actions{display:flex;gap:3px;align-items:center}
.g-food-chain-island .fci-actions [hidden]{display:none}
.g-food-chain-island .fci-sea{display:grid;width:min(100%,640px);justify-self:center;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 44px;align-items:stretch;gap:4px;min-height:64px}
.g-food-chain-island .fci-seacard{min-height:64px;min-width:0;padding:3px 5px;display:grid;grid-template-columns:32px minmax(0,1fr);align-items:center;gap:4px;border:1px solid #92b8bc;border-radius:7px;background:linear-gradient(145deg,#b4dde0,#5c9ea8);color:#123238;text-align:left}
.g-food-chain-island .fci-seacard i{font-size:23px;font-style:normal;text-align:center}
.g-food-chain-island .fci-seacard img{width:32px;height:42px;object-fit:contain}
.g-food-chain-island .fci-seacard b{display:block;font-size:13px}
.g-food-chain-island .fci-seacard small{display:block;font-size:10px;line-height:1.15}
.g-food-chain-island .fci-seacard[aria-pressed="true"]{outline:3px solid #ffe096;outline-offset:-3px}
.g-food-chain-island .fci-dialog{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:10px;background:#061b15bc}
.g-food-chain-island .fci-dialog[hidden]{display:none}
.g-food-chain-island .fci-sheet{color:#263c31;background:#eae1c0;padding:12px;border-radius:12px;width:min(100%,430px);max-height:92%;overflow:auto;box-shadow:0 6px 28px #0007}
.g-food-chain-island .fci-sheet h2{margin:0 0 8px;font-size:20px}
.g-food-chain-island .fci-sheet p{margin:6px 0;line-height:1.4;font-size:14px}
.g-food-chain-island .fci-sheet button{width:100%;margin:3px 0}
.g-food-chain-island .fci-sheet select{width:100%;margin:4px 0;padding:10px;font:inherit}
.g-food-chain-island .fci-big{font-size:66px;text-align:center}
.g-food-chain-island .fci-sheet img{display:block;max-height:180px;max-width:100%;margin:auto}
@container(min-width:780px){.g-food-chain-island .fci-hud{font-size:16px}.g-food-chain-island .fci-status p{font-size:16px}.g-food-chain-island .fci-status b{font-size:18px}.g-food-chain-island .fci-seacard{grid-template-columns:46px minmax(0,1fr);min-height:75px}.g-food-chain-island .fci-seacard small{font-size:13px}.g-food-chain-island .fci-seacard b{font-size:16px}}
/* Illustrated island: only presentation geometry, shared card and camera owners unchanged. */
.g-food-chain-island{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:4px;padding:5px 6px;background-position:center}
.g-food-chain-island .fci-hud{grid-row:1;display:grid;gap:4px;padding:5px 36px 5px 8px;border-radius:10px;border:1px solid #b59d67;background:#174d55ed;color:#fff0c7;min-height:0}
.g-food-chain-island .fci-title{font:900 clamp(13px,4.1cqw,24px)/1.15 var(--fd,sans-serif);text-align:center;letter-spacing:.035em}
.g-food-chain-island .fci-title small{display:block;font-size:.65em;color:#d5e7d9}
.g-food-chain-island .fci-metrics{display:grid;grid-template-columns:1.25fr 1fr .65fr;align-items:center;text-align:center;gap:3px;font-size:clamp(10px,2.8cqw,15px)}
.g-food-chain-island .fci-metrics>span{display:block;min-width:0;padding:1px 3px;border-right:1px solid #e3d6a13b}
.g-food-chain-island .fci-metrics>span:last-child{border:none}
.g-food-chain-island .fci-metrics b{display:block;font-size:clamp(11px,3cqw,18px);color:#ffe5a4}
.g-food-chain-island .fci-metrics strong{font-size:clamp(16px,5cqw,25px)}
.g-food-chain-island .fci-progress{display:block;height:3px;border-radius:8px;background:#0c3438;margin:2px auto 0;max-width:115px;overflow:hidden}
.g-food-chain-island .fci-progress i{display:block;height:100%;background:#e2c17c;transition:width .22s}
.g-food-chain-island .fci-sea{grid-row:2;width:min(100%,560px);grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:5px;align-items:center;min-height:0}
.g-food-chain-island .fci-sea-label{text-align:center;font-weight:800;font-size:11px;line-height:1.25;background:#154650d9;border:1px solid #ead4a4;color:#fff1cd;border-radius:6px;padding:5px}
.g-food-chain-island .fci-sea-label small{display:block;font-size:9px;font-weight:400}
.g-food-chain-island .fci-seacard{display:grid;grid-template-columns:clamp(42px,13cqw,66px) minmax(0,1fr);gap:4px;min-height:0;background:#154650d9;color:#f8eccb;border:1px solid #d0bc86;border-radius:8px;padding:3px;text-align:left}
.g-food-chain-island .fci-seacard b{font-size:12px}
.g-food-chain-island .fci-seacard small{font-size:10px;color:#e4f3eb}
.g-food-chain-island .fci-sea-art .ba-card-image{width:100%;height:100%;object-fit:contain}
.g-food-chain-island .fci-sea-art .ba-card-layer:nth-child(2) .ba-card-image{object-fit:cover}
.g-food-chain-island .fci-sea-art .ba-card-layer:nth-child(9){display:none}
.g-food-chain-island .fci-seacard:disabled{opacity:.52;filter:saturate(.55)}
.g-food-chain-island .fci-board{grid-row:3;background:transparent;border:0;min-height:0}
.g-food-chain-island .fci-cell:not(.occupied):not(.legal){border:1px dashed #8d744733;background:#fff4cc0c}
.g-food-chain-island .fci-cell.occupied .ba-card-body{box-shadow:var(--ba-pile-shadow,0 2px 4px #48331188)}
.g-food-chain-island .fci-cell.selected{outline:3px solid #ffdd70;filter:drop-shadow(0 0 4px #ffdb52)}
.g-food-chain-island .fci-cell.legal{outline:2px solid #fff0a5;filter:drop-shadow(0 0 3px #d7a02d)}
.g-food-chain-island .fci-cell.legal:not(.occupied){background:#ffe59b55}
.g-food-chain-island .fci-arrows{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;overflow:hidden;filter:drop-shadow(0 1px 1px #71461d)}
.g-food-chain-island .fci-status{grid-row:4;min-height:48px;background:#174d55ed;color:#fff1d3;border-color:#c5aa75;padding:4px 7px}
.g-food-chain-island .fci-status p{font-size:clamp(11px,3cqw,15px)}
.g-food-chain-island .fci-footer{grid-row:5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 44px;gap:4px;width:min(100%,680px);justify-self:center}
.g-food-chain-island .fci-footer button,.g-food-chain-island .fci-actions button,.g-food-chain-island .fci-camera-tools button{border:1px solid #c9a16c!important;border-radius:7px!important;background:linear-gradient(#b68652,#87572f)!important;color:#fff3d9!important;font-weight:800;box-shadow:inset 0 1px #ffe6b460,0 2px 3px #462c1c66!important;min-height:36px;min-width:36px;padding:4px 5px;font-size:clamp(10px,3cqw,14px)}
.g-food-chain-island .fci-camera-tools{bottom:2px;right:2px}
.g-food-chain-island .fci-camera-tools button{min-width:34px;min-height:34px}
.g-food-chain-island .fci-footer button:disabled{opacity:.4}
.g-food-chain-island .fci-status [data-phase]{color:#ffe3a4}
@media(orientation:landscape) and (min-width:700px){
 .g-food-chain-island{grid-template-columns:minmax(0,1fr) minmax(140px,18%);grid-template-rows:auto minmax(0,1fr) auto auto;gap:5px}
 .g-food-chain-island .fci-hud{grid-row:1;grid-column:1/-1;grid-template-columns:1fr 1fr;align-items:center}
 .g-food-chain-island .fci-title small{display:inline;margin-left:6px}
 .g-food-chain-island .fci-board{grid-column:1;grid-row:2}
 .g-food-chain-island .fci-sea{grid-row:2;grid-column:2;display:flex;flex-direction:column;justify-content:center;align-items:stretch;gap:8px;width:100%}
 .g-food-chain-island .fci-sea-label{order:-1}
 .g-food-chain-island .fci-seacard{grid-template-columns:clamp(48px,7vw,78px) minmax(0,1fr)}
 .g-food-chain-island .fci-status{grid-row:3;grid-column:1/-1}
 .g-food-chain-island .fci-footer{grid-row:4;grid-column:1/-1}
}


/* Island-local finish: existing repository art, not a second theme engine.
   Explicit installed role images retain ownership. No global theme edits. */
.g-food-chain-island[data-island-art="true"] .fci-hud:not([data-te-paint="image"]),
.g-food-chain-island[data-island-art="true"] .fci-status:not([data-te-paint="image"]){
 background-color:#174f55!important;
 background-image:linear-gradient(150deg,#2b7883df,#12494de6 68%,#103d43ef),var(--fci-felt)!important;
 background-size:auto,240px auto!important;
 color:#fff1d2!important;border-color:#d1ba83!important;
 box-shadow:inset 0 1px #e0f1db38,0 2px 4px #15353855!important;
}
.g-food-chain-island[data-island-art="true"] .fci-hud{position:relative;isolation:isolate}
.g-food-chain-island[data-island-art="true"] .fci-hud::before{content:"";position:absolute;inset:2px auto auto 2px;width:clamp(23px,7cqw,42px);aspect-ratio:1;background:var(--fci-corner) left top/contain no-repeat;opacity:.88;pointer-events:none;z-index:-1}
.g-food-chain-island[data-island-art="true"] :is(.fci-footer,.fci-actions,.fci-camera-tools) button:not([data-te-paint="image"]){
 background-color:#99653a!important;
 background-image:linear-gradient(180deg,#6b360b20,#6b360b9e),var(--fci-wood)!important;
 background-size:auto,220px auto!important;background-position:center!important;
 border:1px solid #d4ab76!important;color:#fff5dc!important;
 text-shadow:0 1px 2px #4e2d15;
 box-shadow:inset 0 2px #fff2cd42,inset 0 -3px #47250f60,0 2px 3px #34200f55!important;
}
.g-food-chain-island[data-island-art="true"] :is(.fci-footer,.fci-actions,.fci-camera-tools) button:not([data-te-paint="image"]):active:not(:disabled){background-image:linear-gradient(#54270d80,#54270db0),var(--fci-wood)!important;box-shadow:inset 0 2px 5px #46230e88!important;transform:translateY(1px)}
.g-food-chain-island[data-island-art="true"] :is(.fci-footer,.fci-actions,.fci-camera-tools) button:disabled{filter:saturate(.5);opacity:.48}
.g-food-chain-island .fci-icon{display:inline-grid;place-items:center;flex:none;width:1.35em;height:1.35em;vertical-align:middle;background-size:contain;background-position:center;background-repeat:no-repeat}
.g-food-chain-island[data-island-art="true"] .fci-icon[data-ui-icon]:not([data-te-paint="image"]){background-image:var(--fci-icon-image)!important;color:transparent!important;background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important}
.g-food-chain-island .fci-footer button,.g-food-chain-island .fci-camera-tools button,.g-food-chain-island .fci-actions button{display:inline-flex;align-items:center;justify-content:center;gap:3px}

`;
export function mount(container,ctx){
 const doc=container.ownerDocument,root=doc.createElement('section');root.className='g-food-chain-island';const sheets=['card-kit.css','card-hand.css','card-zones.css','card-adapters.css'].map(name=>{const l=doc.createElement('link');l.rel='stylesheet';l.href=new URL('../../sdk/src/'+name,import.meta.url).href;return l});container.append(root);
 if(ctx.themePilot||container.getAttribute('data-skins')?.split(' ').includes('screen'))root.style.background='transparent';else root.style.backgroundImage='linear-gradient(#183e3760,#183e3760),url("'+new URL('../../sdk/assets/common/backgrounds/felt_green.webp',import.meta.url).href+'"),radial-gradient(ellipse at 50% 42%,#527764,#183e37 72%)';
 root.innerHTML='<style>'+css+'</style><header class="fci-hud"><div class="fci-title">FOOD CHAIN ISLAND <small>푸드체인 아일랜드</small></div><div class="fci-metrics"><span>남은 더미 <strong data-left></strong><small> / 16</small><i class="fci-progress"><i data-progress></i></i></span><span>승리 조건 <b data-rank></b></span><span>진행 <b data-turn></b></span></div></header><div class="fci-sea"><button class="fci-seacard" data-action="whale"><i>🐋</i><span><b>고래</b><small>한 마리 자유 이동</small></span></button><div class="fci-sea-label">바다 동물<small>각 1회 사용</small></div><button class="fci-seacard" data-action="shark"><i>🦈</i><span><b>상어</b><small>인접한 하위 숫자 포식</small></span></button></div><div class="fci-board"><div class="fci-pan"></div><div class="fci-grid"></div><svg class="fci-arrows" aria-hidden="true"></svg><svg class="fci-mini bs-mini" role="button" tabindex="0" aria-label="미니맵" hidden></svg><div class="fci-camera-tools"><button data-action="mapzoom" aria-label="게임판 확대">＋</button><button data-action="mapfit" aria-label="전체 게임판 보기">▣</button><button data-action="mapexpand" aria-label="이동 공간 확장" hidden>↗</button></div></div><div class="fci-status" role="status"><div><b data-phase></b><p data-note></p></div><div class="fci-actions"><button class="fci-action" data-action="inspect">능력</button><button class="fci-action" data-action="skip" hidden>넘기기</button><button class="fci-action" data-action="end" hidden>정산</button></div></div><footer class="fci-footer"><button data-action="undo">↶ 되돌리기</button><button data-action="help">▤ 규칙 보기</button><button data-action="setup">↻ 다시 하기</button><button class="fci-menu" data-action="menu" aria-label="게임 메뉴">⋯</button></footer><div class="fci-dialog" hidden><div class="fci-sheet" role="dialog" aria-modal="true"></div></div>';

 root.prepend(...sheets);
 const q=x=>root.querySelector(x),grid=q('.fci-grid'),board=q('.fci-board'),modal=q('.fci-dialog'),sheet=q('.fci-sheet');
 const fx=ctx.fx?.scope?.(root),art=indexedArt(ctx,'animal',18),frames=indexedArt(ctx,'frame',1),habitats=indexedArt(ctx,'habitat',4),badges=indexedArt(ctx,'number-badge',16),island=indexedArt(ctx,'bg',1);
 if(island[0]){root.dataset.islandArt='true';root.style.background='url("'+island[0]+'") center / cover no-repeat #166e7d';}
 const commonArt=path=>'url("'+new URL('../../sdk/assets/'+path,import.meta.url).href+'")';
 root.style.setProperty('--fci-wood',commonArt('common/backgrounds/wood_oak.webp'));
 root.style.setProperty('--fci-felt',commonArt('common/backgrounds/felt_navy.webp'));
 root.style.setProperty('--fci-corner',commonArt('ui/v4-p2/corner-nature.webp'));
 if(island[0]){
  const specs=[['undo','undo','되돌리기'],['help','help','규칙 보기'],['setup','restart','다시 하기'],['menu','menu',''],['inspect','eye','능력'],['mapzoom','expand',''],['mapfit','collapse',''],['mapexpand','next','']];
  for(const [action,id,label] of specs){
   const button=q('[data-action="'+action+'"]');if(!button)continue;
   const glyph=ctx.ui?.icon?.('icon-'+id);
   if(!glyph)continue;
   glyph.classList.add('fci-icon');glyph.style.setProperty('--fci-icon-image',commonArt('ui/rc1/common/icon-'+id+'.webp'));
   button.replaceChildren(glyph);if(label)button.append(doc.createTextNode(label));
  }
 }

 const habitatFor=[1,1,1,2,2,1,1,2,1,1,1,1,1,4,2,3,4,4];
 const artLayer=(id,group,slot,rect,fit='contain')=>({id,kind:'art',art:{group,slot},rect,fit});
 const names=[...animals,'고래','상어'],details=[...abilities,'동물 더미 하나를 원하는 빈칸으로 이동','인접한 낮은 숫자의 먹잇감 포식 · 기존 포식 제약 무시'];
 const artRef=(group,slot)=>({group,slot}),textLayer=(id,text,rect,color='#20372d')=>({id,kind:'text',text,rect,color});
 const definitions=names.map((name,n)=>({id:'animal-'+n,label:(n<16?n+' · ':'')+name+' · '+details[n],aspect:{width:5,height:7},renderer:'layers',fallback:{label:name,color:n<16?'#e5dfbd':'#a8d4da'},layers:[
  artLayer('habitat','habitat',habitatFor[n],[.045,.175,.91,.50],'cover'),
  textLayer('emoji',n<16?icons[n]:n===16?'🐋':'🦈',[.08,.205,.84,.45]),
  artLayer('animal','animal',n+1,[.07,.205,.86,.45]),
  artLayer('frame','frame',1,[0,0,1,1]),
  ...(n<16?[{id:'number',kind:'number',value:n,rect:[.045,.025,.28,.20],color:'#20372d'},artLayer('badge','number-badge',n+1,[.035,.025,.31,.22])]:[textLayer('number','',[.045,.025,.28,.20]),textLayer('badge','',[.035,.025,.31,.22])]),
  textLayer('name',name,n<16?[.36,.025,.59,.15]:[.07,.025,.86,.15]),textLayer('short',n<16?short[n]:details[n],[.07,.68,.86,.27]),textLayer('detail',details[n],[.07,.68,.86,.27])
 ]}));
 const resolveArt=ref=>({animal:art,frame:frames,habitat:habitats,'number-badge':badges,bg:island}[ref.group]?.[ref.slot-1]??null);
 const onError=e=>console.warn('Food Chain Island card presentation',e);
 const kit=createCardKit({root,definitions,resolveArt,numbers:ctx.numbers,fx:ctx.fx,fxOwner:'game',onError});
 const flightRenderer=createCardRenderer({document:doc,definitions,resolveArt,numbers:ctx.numbers,onError});
 const motion=createCardFXAdapter({root,fx:ctx.fx,getAnchor:(zone,id)=>kit.getAnchor(zone,id),renderVisual:v=>flightRenderer.renderMotion(v),onError,maxGhosts:2});
 const cells=new Map(),seaHosts=new Map();let revision=0,cardState=null;
 const zid=k=>'island:'+k,cid=n=>'animal-'+n,cardView=n=>({id:cid(n),definitionId:cid(n),face:'front',selectable:false});
 const zone=(id,cards,count=cards.length,width=80)=>({id,role:'tableau',layout:'stack',order:'locked',selection:'none',inspect:'public-list',cards:cards.map(cardView),count,minCardPx:16,preferredCardPx:width,gap:0,padding:0,lift:0});
 for(const [i,k] of ['whale','shark'].entries()){const host=doc.createElement('span');host.className='fci-sea-art';q('[data-action="'+k+'"] i').replaceWith(host);seaHosts.set(k,kit.mountZone(host,{id:'sea:'+k}));}
 for(const el of root.querySelectorAll('.fci-actions button,.fci-camera-tools button,.fci-footer button'))ctx.ui?.role?.(el,el.dataset.action==='end'?'button-primary':'button-secondary');
 ctx.ui?.role?.(q('.fci-status'),'panel-log');ctx.ui?.role?.(q('.fci-hud'),'panel-log');ctx.ui?.role?.(sheet,'panel-modal');
 function snapshot(state,events){return {revision:revision+1,fullSync:!events.length,events,zones:[...Object.entries(state.board).map(([k,a])=>zone(zid(k),a)),zone('sea:whale',[16],1,88),zone('sea:shark',[17],1,88)]}}
 function eventList(m,old,next){const out=[],add=(type,from,to,n)=>out.push({id:'fci-'+(revision+1)+'-'+out.length,type,fromZone:zid(from),...(to?{toZone:zid(to)}:{}),cardIds:[cid(n)]});
  if(m.kind==='eat'||m.kind==='shark'){const reverse=m.kind==='eat'&&old.next.includes(13),a=reverse?m.b:m.a,b=reverse?m.a:m.b;add('play',a,b,top(old.board[a]));}
  else if(m.kind==='move'||m.kind==='whaleMove')add('transfer',m.a,m.b,top(old.board[m.a]));
  else if(m.kind==='swap'){add('transfer',m.a,m.b,top(old.board[m.a]));add('transfer',m.b,m.a,top(old.board[m.b]));}
  else if(m.kind==='discard')add('remove',m.a,null,top(old.board[m.a]));
  return out;
 }
 let s=ctx.resumeState?.v===1&&!ctx.resumeState.ended?ctx.resumeState:rules.newGame({players:ctx.players,rng:ctx.rng}),selected=null,seaMode=null,extra=0,history=[],dead=false,sent=false,assisted=!!s.practice,lastSaved=null,view=null,all=[],drag=null,camera=null,world=null,gestures=null,dragging=false;
 const mini=q('.fci-mini'),pan=q('.fci-pan'),arrows=q('.fci-arrows'),CW=80,GAP=6,DX=CW+GAP,DY=CW*1.4+GAP,MIN=44;
 const ns='http://www.w3.org/2000/svg';
 const at=k=>cells.get(k)?.el||null;
 const match=(m,a,b)=>m.a===a&&m.b===b||m.kind==='swap'&&m.b===a&&m.a===b;
 const targetMoves=()=>all.filter(m=>seaMode==='shark'?m.kind==='shark':seaMode==='whale'?false:['eat','move','swap','discard'].includes(m.kind));
 function candidate(a,b){if(seaMode==='whale'&&typeof b==='string'&&s.board[a]&&!s.board[b]&&a!==b)return {kind:'whaleMove',a,b};const m=targetMoves().find(m=>match(m,a,b));if(m)return m;const p=s.pending[0];if(!seaMode&&p?.any&&typeof b==='string'&&s.board[a]&&!s.board[b]&&(p.only===undefined||top(s.board[a])===p.only))return {kind:'move',a,b};return null}
 function limits(){
  const orig=layouts[s.layout||0]?.rows||layouts[0].rows,pts=Object.keys(s.board).map(xy);pts.push([0,0],[Math.max(...orig.map(r=>r.length))-1,orig.length-1]);
  if(s.pending[0]?.kind==='move'&&!seaMode){for(const m of targetMoves())if(m.b)pts.push(xy(m.b));} if(seaMode==='whale'){const b=bounds(s,1);pts.push([b.x,b.y],[b.x+b.width-1,b.y+b.height-1]);} if(selected){for(const m of targetMoves())if(m.a===selected&&m.b)pts.push(xy(m.b));if(seaMode==='whale'){const [x,y]=xy(selected);pts.push([x-1,y-1],[x+1,y+1]);const b=bounds(s,1);pts.push([b.x,b.y],[b.x+b.width-1,b.y+b.height-1])}}
  return {x:Math.min(...pts.map(p=>p[0]))-extra,y:Math.min(...pts.map(p=>p[1]))-extra,x1:Math.max(...pts.map(p=>p[0]))+extra,y1:Math.max(...pts.map(p=>p[1]))+extra}
 }

 function drawMini(){if(!camera||!world)return;const v=camera.visible(),snap=camera.snapshot(),initial=layouts[s.layout||0]?.rows||layouts[0].rows,expanded=view.x<0||view.y<0||view.x1>=Math.max(...initial.map(r=>r.length))||view.y1>=initial.length;mini.toggleAttribute('hidden',!(expanded||snap.zoom>1.05));mini.setAttribute('viewBox',[world.x,world.y,world.width,world.height].join(' '));mini.replaceChildren();const rect=(a)=>{const r=doc.createElementNS(ns,'rect');for(const [k,val] of Object.entries(a))r.setAttribute(k,val);mini.append(r)};for(const k of Object.keys(s.board)){const [x,y]=xy(k);rect({x:x*DX,y:y*DY,width:CW,height:CW*1.4,rx:5,fill:'#d5dfac',stroke:'#43654c','stroke-width':2})}const x=Math.max(world.x,v.x1),y=Math.max(world.y,v.y1);rect({x,y,width:Math.max(0,Math.min(world.x+world.width,v.x2)-x),height:Math.max(0,Math.min(world.y+world.height,v.y2)-y),fill:'#ffe09b','fill-opacity':.18,stroke:'#ffe09b','stroke-width':2,'vector-effect':'non-scaling-stroke'})}
 function renderCamera(){if(!camera||!world)return;const v=camera.snapshot(),p=camera.worldToScreen(world.x,world.y);grid.style.transform='translate('+p.x+'px,'+p.y+'px) scale('+v.scale+')';drawMini();drawArrows()}
 function drawArrows(a=selected){
  arrows.replaceChildren();if(!a||!camera||!s.board[a])return;
  const [ax,ay]=xy(a),p=camera.worldToScreen(ax*DX+CW/2,ay*DY+CW*.7);
  const defs=doc.createElementNS(ns,'defs'),marker=doc.createElementNS(ns,'marker'),tip=doc.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({id:'fci-arrow-head',markerWidth:6,markerHeight:6,refX:5,refY:3,orient:'auto'}))marker.setAttribute(k,v);tip.setAttribute('d','M0 0 L6 3 L0 6 Z');tip.setAttribute('fill','#fff0a5');marker.append(tip);defs.append(marker);arrows.append(defs);
  for(const k of cells.keys()){if(k===a)continue;const m=candidate(a,k);if(!m||!['eat','shark'].includes(m.kind))continue;const [x,y]=xy(k),t=camera.worldToScreen(x*DX+CW/2,y*DY+CW*.7),dx=t.x-p.x,dy=t.y-p.y;const l=doc.createElementNS(ns,'line');
   for(const [key,val] of Object.entries({x1:p.x+dx*.36,y1:p.y+dy*.36,x2:p.x+dx*.64,y2:p.y+dy*.64,stroke:'#fff0a5','stroke-width':3,'stroke-linecap':'round','marker-end':'url(#fci-arrow-head)'}))l.setAttribute(key,val);arrows.append(l);
  }
 }
 function size(){if(!view||!board.clientWidth||!board.clientHeight)return;const cols=view.x1-view.x+1,rows=view.y1-view.y+1,w={x:view.x*DX,y:view.y*DY,width:cols*DX-GAP,height:rows*DY-GAP};grid.style.setProperty('--cols',cols);grid.style.setProperty('--cw',CW+'px');grid.style.setProperty('--gap',GAP+'px');const changed=!world||Object.keys(w).some(k=>w[k]!==world[k]);world=w;const vw=board.clientWidth,vh=board.clientHeight;if(!camera)camera=BoardSpace.createCamera({bounds:w,viewportWidth:vw,viewportHeight:vh,maxZoom:12,padding:6});else{const snap=camera.snapshot();if(snap.viewportWidth!==vw||snap.viewportHeight!==vh)camera.resize(vw,vh);if(changed){camera.setBounds(w,{preserveScale:false});camera.reset()}}if(changed){const snap=camera.snapshot();if(snap.scale*CW<MIN){const focus=selected&&s.board[selected]?xy(selected):null;camera.focusScale(focus?focus[0]*DX+CW/2:snap.x,focus?focus[1]*DY+CW*.7:snap.y,MIN/CW)}}renderCamera()}
 function zoomMap(){if(!camera)return;const a=selected?xy(selected):null,v=camera.snapshot();if(a)camera.focus(a[0]*DX+CW/2,a[1]*DY+CW*.7,Math.max(1.5,v.zoom*1.35));else camera.zoomAt(v.zoom*1.35);renderCamera()}
 function fitMap(){camera?.reset();renderCamera()}


 function syncCells(){
  const keep=new Set();
  for(let y=view.y;y<=view.y1;y++)for(let x=view.x;x<=view.x1;x++){
   const k=key(x,y),a=s.board[k];keep.add(k);let rec=cells.get(k);
   if(!rec){const el=doc.createElement('div');el.className='fci-cell';el.dataset.cell=k;el.setAttribute('role','button');const host=doc.createElement('span');host.className='fci-card-host';el.append(host);grid.append(el);rec={el,host,mount:null};cells.set(k,rec);}
   const el=rec.el;el.style.gridColumnStart=String(x-view.x+1);el.style.gridRowStart=String(y-view.y+1);el.classList.toggle('occupied',!!a);el.dataset.stack=String(!!a&&a.length>1);el.tabIndex=a?0:-1;el.setAttribute('aria-label',a?animals[top(a)]+' '+top(a)+' · '+abilities[top(a)]+' · '+a.length+'장':'빈칸 '+k);
   if(a&&!rec.mount)rec.mount=kit.mountZone(rec.host,{id:zid(k),heightLimit:112});
  }
  return keep;
 }
 function retireCells(keep){for(const [k,rec] of cells){if(!s.board[k]&&rec.mount){rec.mount.dispose();rec.mount=null}if(!keep.has(k)){rec.mount?.dispose();rec.el.remove();cells.delete(k)}}}
 function marks(a=selected,hover=null){for(const el of grid.children){const k=el.dataset.cell;const source=seaMode==='whale'?!!s.board[k]:targetMoves().some(m=>m.a===k||m.kind==='swap'&&m.b===k);el.classList.toggle('source',source);el.classList.toggle('selected',a===k);el.classList.toggle('legal',!!a&&!!candidate(a,k));el.classList.toggle('hover',hover===k);el.tabIndex=s.board[k]||a&&candidate(a,k)?0:-1;el.setAttribute('aria-pressed',String(a===k))}drawArrows(a)}
 function status(){const p=s.pending[0],left=Object.keys(s.board).length; q('[data-left]').textContent=left;q('[data-rank]').textContent=left<=3?'승리 기준 도달':'목표 3개 이하';q('[data-turn]').textContent=s.turn+'턴';q('[data-progress]').style.width=(left/16*100)+'%';q('[data-action="undo"]').disabled=!history.length||sent;
 let phase='포식',note='포식자를 선택하고 1~3 낮은 먹잇감을 선택.';
 if(s.ended){phase=rules.result(s).summary;note=assisted?'연습판 · 기록 제외':'게임 종료'}else if(seaMode==='whale'){phase='고래 · 자유 이동';note='동물 더미를 선택한 후 빈칸을 선택. 이동할 때 카드 사용.'}else if(seaMode==='shark'){phase='상어 · 특별 포식';note='인접한 낮은 숫자의 먹잇감을 선택. 이전 턴 제약 무시.'}else if(p){phase=p.kind==='move'?'필수 능력 · 이동':p.kind==='swap'?'필수 능력 · 교환':'필수 능력 · 제거';note=p.kind==='move'?(p.any?'빈칸 아무 곳으로 이동':(p.min===p.max?p.min:p.min+'~'+p.max)+'칸 이동')+(p.remaining?' · '+p.remaining+'마리 남음':''):p.kind==='swap'?'두 더미를 차례로 선택':'단독 카드 하나 선택 후 확인'}else if(s.next.length){phase='이번 포식 조건';note=s.next.map(n=>abilities[n]).join(' / ')}else if(selected&&s.board[selected]){const n=top(s.board[selected]);phase=n+' · '+animals[n];note=abilities[n]}
 if(!s.ended&&!p&&!seaMode&&!all.some(m=>m.kind==='eat')){phase='일반 포식 불가';note=s.sea.length?'남은 바다 카드를 쓰거나 정산할 수 있어.':'정산 버튼으로 결과를 확인해.'}
 q('[data-phase]').textContent=phase;q('[data-note]').textContent=note;
 q('[data-action="mapexpand"]').hidden=!(seaMode==='whale'||p?.any);q('[data-action="inspect"]').disabled=!selected||!s.board[selected];
 q('[data-action="skip"]').hidden=!all.some(m=>m.kind==='unavailable');
 q('[data-action="end"]').hidden=!all.some(m=>m.kind==='end');
 for(const k of ['whale','shark']){const el=q('[data-action="'+k+'"]');el.disabled=s.ended||!s.sea.includes(k);el.setAttribute('aria-pressed',String(seaMode===k));el.querySelector('small').textContent=s.sea.includes(k)?(k==='whale'?'한 마리 자유 이동':'인접한 하위 숫자 포식'):'사용 완료'}
 }

 function paint({rebuild=true,events=[]}={}){
  all=rules.legalMoves(s).map(JSON.parse);
  if(rebuild){
   const changed=cardState!==s,raw=changed?snapshot(s,events):null;
   const plans=raw&&events.length?motion.capture(kit.getView(),normalizeSnapshot(raw,kit.getView())):[];
   if(changed)motion.cancel();
   view=limits();const keep=syncCells();
   if(raw){if(!kit.setView(raw))throw Error('Food Chain Island card snapshot failed');revision=raw.revision;cardState=s;}
   retireCells(keep);size();kit.refreshLayout();if(plans.length)motion.play(plans);
  }
  marks();status();if(!s.ended&&lastSaved!==s){lastSaved=s;ctx.autosave?.(s)}
 }
 function choose(a){selected=s.board[a]?a:null;paint({rebuild:false});}

 function commit(m){
  if(dead||s.ended)return false;let next;
  try{if(m.kind==='whaleMove')next=rules.applyMove(rules.applyMove(s,{kind:'whale'}),{kind:'move',a:m.a,b:m.b});else next=rules.applyMove(s,m)}catch{return false}
  const old=s,oldLeft=Object.keys(old.board).length,left=Object.keys(next.board).length,events=eventList(m,old,next);
  const reverse=m.kind==='eat'&&old.next.includes(13),dest=reverse?m.a:m.b,n=m.a&&old.board[m.a]?top(old.board[m.a]):null;
  history.push(old);s=next;selected=null;seaMode=null;extra=0;paint({events});
  const to=(dest&&at(dest))||(m.a&&at(m.a))||board;
  // Card adapter owns all flights and card sounds; semantic effects never replay a flight.
  if(m.kind==='eat'||m.kind==='shark'){
   if(to!==board){void fx?.play?.('cardAction',{el:to,kind:'predation',color:m.kind==='shark'?'#70d8ff':'#e3b974',power:2,sound:false});if(m.kind==='shark')void fx?.play?.('nature',{el:to,kind:'splash',power:1});}
   if(n!==null&&n>0){const special=next.pending.length>old.pending.length||next.next.length>0;if(special){fx?.glow?.(q('.fci-status'),'#f4dc96');fx?.sfx?.('power.up')}}
  }else if(m.kind==='whaleMove'){if(to!==board){void fx?.play?.('nature',{el:to,kind:'ripple',power:1.4});void fx?.play?.('cardAction',{el:to,kind:'wildLanding',color:'#74d9ed',power:1});}}
  else if(m.kind==='swap'){fx?.ring?.(to,{color:'#a5d8ed',power:1});if(at(m.a))fx?.ring?.(at(m.a),{color:'#a5d8ed',power:1})}
  else if(m.kind==='move'&&to!==board)void fx?.play?.('cardAction',{el:to,kind:'wildLanding',sound:false,power:1});
  else if(m.kind==='discard')fx?.burst?.(to,{color:'#cfb99a',n:5});
  if(left<oldLeft)ctx.numberMotion?.popup?.(q('[data-left]'),left-oldLeft,{kind:'score',color:'#c5f0ad',art:true,size:32});
  if(oldLeft>3&&left<=3&&!s.ended)fx?.play?.('cardAction',{el:q('[data-rank]'),kind:'seal',text:'승리 기준 달성',power:2});
  if(s.ended){fx?.play?.(rules.result(s).coop.won?'win':'lose',{el:root});if(!assisted&&!sent){sent=true;ctx.clearAutosave?.();ctx.finish?.(rules.result(s))}else if(assisted)ctx.clearAutosave?.({discard:true})}
  return true;
 }
 const add=(tag,t)=>{const n=doc.createElement(tag);n.textContent=t;sheet.append(n);return n};
 function open(title){sheet.replaceChildren();add('h2',title);modal.hidden=false}
 function action(t,fn){const b=add('button',t);b.type='button';ctx.ui?.role?.(b,t==='제거'||t==='현재 판 종료 후 시작'?'button-primary':'button-secondary');b.onclick=fn;return b}
 function close(){modal.hidden=true}
 function confirmDiscard(m){const n=top(s.board[m.a]);open('단독 카드 제거');add('p',n+' · '+animals[n]+'을 섬에서 제거할까?');action('제거',()=>{close();commit(m)});action('취소',close)}
 function click(k){if(s.ended)return;const m=selected&&candidate(selected,k);if(m&&commit(m))return;const d=targetMoves().find(m=>m.kind==='discard'&&m.a===k);if(d){confirmDiscard(d);return}choose(selected===k?null:k)}

 function inspect(){if(!selected||!s.board[selected])return;const a=s.board[selected];if(a.length>1)kit.openPublicList(zid(selected));else kit.inspect(zid(selected),cid(top(a)))}
 function help(){open('게임 규칙');add('p','포식자는 보통 상하좌우에 있는 1~3 작은 숫자의 먹잇감을 먹어. 더미 전체를 이동하며 맨 위 카드가 현재 동물이야.');add('p','포식 후 특수 능력은 반드시 처리해. 고래와 상어는 각각 한 번 사용할 수 있어.');add('p','더 이상 포식할 수 없으면 정산. 더미 3개 이하가 승리, 1개면 최고 등급.');action('닫기',close)}
 function setup(){open('새 게임');const l=doc.createElement('select');l.setAttribute('aria-label','초기 배치');layouts.forEach((p,i)=>{const o=doc.createElement('option');o.value=i;o.textContent=p.name;l.append(o)});l.value=s.layout||0;const sea=doc.createElement('select');sea.setAttribute('aria-label','바다 카드 수');[2,1,0].forEach(n=>{const o=doc.createElement('option');o.value=n;o.textContent='바다 카드 '+n+'장';sea.append(o)});sea.value=s.seaTotal??2;sheet.append(l,sea);action('현재 판 종료 후 시작',()=>{s=rules.newGame({rng:ctx.rng,players:ctx.players,layout:+l.value,seaCount:+sea.value});history=[];selected=null;seaMode=null;extra=0;camera=null;world=null;sent=false;assisted=false;close();paint()});action('취소',close)}
 function undoMove(){if(!history.length||sent)return;assisted=true;s={...history.pop(),practice:true};selected=null;seaMode=null;extra=0;close();paint()}
 function menu(){open('게임 메뉴');action('새 게임',setup);const undo=action('되돌리기 · 연습판 전환',undoMove);undo.disabled=!history.length||sent;action('규칙 도움말',help);action('카드 확대',()=>{zoomMap();close()});action('화면 맞춤',()=>{fitMap();close()});action('닫기',close)}
 function target(p){if(!camera||!view)return null;const r=board.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>=r.width||y>=r.height)return null;const w=camera.screenToWorld(x,y),i=Math.floor(w.x/DX),j=Math.floor(w.y/DY);return i>=view.x&&i<=view.x1&&j>=view.y&&j<=view.y1?key(i,j):null}
 drag=BoardDrag.mount(root,{selector:'.fci-cell.occupied',revision:()=>s,source:n=>{const a=n.dataset.cell;return seaMode==='whale'||targetMoves().some(m=>m.b&&(m.a===a||m.kind==='swap'&&m.b===a))?{a,label:animals[top(s.board[a])]}:null},begin:t=>{dragging=true;selected=t.a;marks();status();return true},target,targets:t=>Array.from(grid.children).map(n=>n.dataset.cell).filter(k=>candidate(t.a,k)),validate:(t,k)=>!!candidate(t.a,k),preview:(t,k,v)=>marks(t.a,v?.ok?k:null),commit:(t,k)=>{const m=candidate(t.a,k);return !!m&&commit(m)},autoPan:(t,p,dt)=>{if(!camera)return;const r=board.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>=r.width||y>=r.height)return;const v=BoardSpace.edgeVelocity({x,y},r.width,r.height);if(v.x||v.y){camera.pan(v.x*dt,v.y*dt);renderCamera()}},end:()=>{dragging=false;if(!dead)marks()},enabled:()=>!dead&&!s.ended&&modal.hidden&&!root.querySelector('.ba-card-inspector[open]'),threshold:8,touchLift:0});
 root.onclick=e=>{const a=e.target.closest('[data-action]')?.dataset.action,k=e.target.closest('[data-cell]')?.dataset.cell;if(k){click(k);return}if(a==='mapzoom')zoomMap();else if(a==='mapfit')fitMap();else if(a==='mapexpand'){extra=Math.min(12,extra+1);paint()}else if(a==='menu')menu();else if(a==='undo'){open('연습판 전환');add('p','되돌리기를 사용하면 이번 판은 기록에서 제외돼.');action('되돌리기',undoMove);action('취소',close)}else if(a==='help')help();else if(a==='setup')setup();else if(a==='inspect')inspect();else if(['whale','shark'].includes(a)){seaMode=seaMode===a?null:a;selected=null;extra=0;paint()}else if(a==='skip')commit({kind:'unavailable'});else if(a==='end')commit({kind:'end'})};
 root.addEventListener('keydown',e=>{const k=e.target.closest('[data-cell]')?.dataset.cell;if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();click(k)}});
 root.oncontextmenu=e=>{const k=e.target.closest('[data-cell]')?.dataset.cell;if(k&&s.board[k]){e.preventDefault();selected=k;marks();status();inspect()}};
 // Shared camera gestures on the empty-board surface keep card dragging independent.
 function bindMap(){if(!camera||gestures)return;const proxy={snapshot:()=>camera.snapshot(),zoomAt:(...a)=>camera.zoomAt(...a),pan:(...a)=>camera.pan(...a)};gestures=BoardSpace.bindGestures(pan,proxy,{enabled:()=>!dragging&&!dead&&modal.hidden&&!root.querySelector('.ba-card-inspector[open]'),onChange:renderCamera,onTap:p=>{const r=board.getBoundingClientRect(),k=target({x:p.x+r.left,y:p.y+r.top});if(k)click(k)}})}
 mini.addEventListener('pointerdown',e=>{if(!camera||dragging)return;const m=mini.getScreenCTM();if(!m)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());camera.focus(p.x,p.y);renderCamera()});
 mini.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fitMap()}});
 board.addEventListener('wheel',e=>{if(e.target===pan||!camera||dragging)return;e.preventDefault();const r=board.getBoundingClientRect();camera.zoomAt(camera.snapshot().zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.025:.0015)),e.clientX-r.left,e.clientY-r.top);renderCamera()},{passive:false});
 const win=doc.defaultView;const resize=()=>{if(dead)return;const h=(win?.visualViewport?.height||doc.documentElement.clientHeight)-Math.max(0,root.getBoundingClientRect().top)-6;root.style.height=Math.max(180,Math.floor(h))+'px';size();kit.refreshLayout();bindMap()};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!dead){size();bindMap()}}):null;observer?.observe(board);win?.addEventListener('resize',resize);win?.visualViewport?.addEventListener('resize',resize);resize();paint();bindMap();
 return {destroy(){dead=true;observer?.disconnect();win?.removeEventListener('resize',resize);win?.visualViewport?.removeEventListener('resize',resize);gestures?.destroy();drag.destroy();motion.dispose();flightRenderer.dispose();kit.dispose();for(const l of sheets)l.remove();root.remove()}};
}
export function applyMove(state,move){const next=rules.applyMove(state,move);Object.assign(state,next);return state}
export default {...rules,applyMove,mount};
