import core from '../core/draftosaurus-rules.js';
import {onlineView,hydrateOnlineView,acceptOnlineMove,createDraftPublisher} from '../core/draftosaurus-online.js';
import ai from '../core/draftosaurus-ai.js';
import {draftEffects,playDraftEffects} from '../core/draftosaurus-effects.js';
import {tokenSnapshot,diceSpec,draftTokenEvents,placementReason} from '../core/draftosaurus-presentation.js';
import {BoardSpace} from '../core/board-space.js';
import {BoardDrag} from '../src/board-drag.js';
import {mountTokenEngine} from '../src/token-engine.js';
import {createDicePresenter} from '../src/dice-presenter.js';
export const meta={id:'draftosaurus',name:'드래프토사우루스',version:'0.1.6',net:{guests:1,multiGuests:3},players:{min:2,max:5},minutes:15,autosave:{schema:1}};
export function newGame({players,rng,options={}}){return core.newGame({count:players.length,seed:Math.floor(rng.next()*4294967296),firstSeat:Math.floor(rng.next()*players.length),...options,count:players.length});}
export const currentSeat=s=>s.pending.findIndex(x=>!x);
export const isOver=s=>s.phase==='done';
export const legalMoves=s=>isOver(s)?[]:core.choices(s,currentSeat(s));
export function applyMove(s,m){if(!core.submit(s,currentSeat(s),m,s.turn))throw Error('illegal move');}
export function botChoose(s,traits={},rng,opts={}){const seat=opts.seat??currentSeat(s);return {move:ai.choose(core.viewFor(s,seat),seat,'normal',traits),reason:'draft-value'};}
export function result(s){const r=core.result(s);return {ranking:r.scores.map((x,seat)=>({seat,score:x.total,rank:1+r.scores.filter(y=>y.total>x.total||y.total===x.total&&y.trex<x.trex).length})),summary:'공룡원 점수 정산',detail:r};}
export const viewFor=onlineView;
export const validNetMove=(s,seat,m)=>!!m&&m.turn===s.turn&&Number.isSafeInteger(m.choice)&&m.choice>=0&&m.choice<core.choices(s,seat).length;
const colors=['#bb3f37','#267da8','#b98a20','#398148','#d76b25','#bd679a','#70564b','#477986'];
const glyphs=['티','스','트','파','피','디','수','익'];
const def=core.types.map((type,i)=>({type,kind:'miniature',label:core.names[i],artKey:type,size:30,material:'wood',stack:'single',fallback:{shape:'pawn',color:colors[i],glyph:glyphs[i]}}));
const nameOf=id=>core.names[core.types.indexOf(core.sp(id))]||'공룡';
// Original physical boards, perspective-corrected from user-supplied photographs. Coordinates normalized to each image.
const SUMMER_MAP={"same":{"poly":[[4,5],[31,4],[37,9],[37,25],[33,29],[5,30],[3,25]],"body":[6,9,28,15],"label":[7,5,26,4]},"king":{"poly":[[62,9],[73,8],[80,11],[82,17],[78,22],[64,23],[62,18]],"body":[65,12,14,8],"label":[64,9,16,3]},"trio":{"poly":[[4,39],[12,36],[25,37],[31,40],[29,48],[32,56],[28,62],[5,62],[3,56]],"body":[7,42,20,14],"label":[7,38,20,4]},"different":{"poly":[[61,41],[92,40],[96,44],[95,61],[91,65],[62,64],[58,59],[58,46]],"body":[62,45,30,13],"label":[63,41,29,4]},"love":{"poly":[[11,68],[34,68],[36,73],[35,93],[31,95],[7,96],[8,85]],"body":[12,74,21,15],"label":[12,69,21,4]},"solitary":{"poly":[[78,67],[93,66],[97,71],[97,83],[93,88],[75,88],[73,81],[74,73]],"body":[77,72,17,12],"label":[77,67,17,4]},"river":{"poly":[[42,0],[51,0],[53,7],[61,15],[63,21],[56,30],[50,43],[44,50],[47,57],[55,64],[54,72],[61,76],[65,87],[71,100],[42,100],[40,90],[44,81],[40,73],[43,66],[37,59],[37,51],[43,41],[49,31],[52,21],[46,14],[40,6]],"body":[37,0,34,100],"label":[47,31,8,4]}};
const WINTER_MAP={"alternate":{"poly":[[5,7],[33,6],[39,11],[38,25],[33,30],[5,30],[3,25]],"body":[7,11,27,14],"label":[7,7,27,4]},"lookout":{"poly":[[62,10],[77,9],[80,12],[80,24],[76,28],[63,27],[59,22]],"body":[64,14,13,10],"label":[64,10,13,4]},"bridgeL":{"poly":[[19,36],[28,32],[43,33],[48,38],[47,49],[43,55],[19,55],[17,49]],"body":[21,38,22,13],"label":[22,34,19,4]},"bridgeR":{"poly":[[54,33],[69,31],[75,34],[79,42],[77,50],[73,55],[56,55],[51,50],[51,42]],"body":[56,37,19,14],"label":[56,33,18,4]},"quarantine":{"poly":[[4,72],[12,68],[21,68],[23,75],[24,85],[19,89],[5,88],[2,81]],"body":[6,73,14,12],"label":[6,69,14,4]},"pyramid":{"poly":[[37,64],[53,62],[92,62],[96,66],[96,85],[93,89],[36,89],[34,84],[35,70]],"body":[40,66,47,18],"label":[41,62,35,4]},"river":{"poly":[[42,0],[51,0],[55,8],[54,18],[55,25],[51,34],[51,43],[54,49],[51,56],[43,61],[37,67],[34,76],[36,85],[43,92],[55,100],[10,100],[25,91],[26,83],[26,73],[30,66],[38,59],[45,54],[43,48],[45,39],[45,29],[46,20],[44,12]],"body":[10,0,45,100],"label":[45,4,7,4]}};
const RIVER_POINTS=[[46,5],[48,11],[56,19],[52,29],[47,39],[43,48],[42,56],[48,63],[51,72],[54,82],[55,89],[57,96]];
const WINTER_RIVER_POINTS=[[47,5],[50,13],[50,21],[48,30],[48,39],[49,48],[46,55],[38,61],[32,70],[31,80],[34,89],[38,96]];
const MARINA_MAP={"fork":{"1":[20,34,19,18],"2":[53,39,19,17],"3":[35,72,17,19],"4":[55,74,12,19],"5":[75,74,13,19],"6":[94,74,11,19]},"straight":{"1":[20,34,20,18],"3":[38,69,17,22],"4":[65,71,17,22],"5":[92,71,12,22]}};
const MARINA_BRIDGES={"fork":{"1":[18.8,9],"2":[42,36],"3":[26.5,51],"4":[47,73],"5":[66,73],"6":[86,72]},"straight":{"1":[27,14],"3":[29.5,47],"4":[51,68],"5":[78,68]}};
const AERIAL_MAP={"a":{"m:0:0":[22,83,20,16],"m:0:1":[87,85,19,16],"m:1:0":[15,46,17,15],"m:1:1":[63,59,21,16],"m:2:0":[56,19,18,15]},"b":{"m:0:0":[64,69,22,15],"m:1:0":[14,40,17,16],"m:1:1":[22,82,20,16],"m:1:2":[92,32,15,15],"m:2:0":[48,16,18,16]}};
const ORIGINAL_BOARDS=new Set(['board-summer','board-winter','marina-fork','marina-straight','aerial-a','aerial-b']);
const styleText=`
.g-drafto .d-score{cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}
.g-drafto .d-score-dialog{position:fixed;inset:0;margin:auto;width:min(94vw,540px);max-width:94vw;max-height:86dvh;padding:0;border:1px solid #b6b78e;border-radius:14px;background:#203d30;color:#f8f0de;box-shadow:0 12px 40px #0008;overflow:hidden;z-index:100}
.g-drafto .d-score-dialog:not([open]){display:none!important}.g-drafto .d-score-dialog::backdrop{background:#081710b8}
.g-drafto .d-score-sheet{display:flex;flex-direction:column;max-height:86dvh;padding:12px;gap:9px;min-height:0}
.g-drafto .d-score-top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:17px}.g-drafto .d-score-close{min-height:36px;padding:0 12px;font-size:12px}
.g-drafto .d-score-tabs{display:flex;gap:4px;flex-wrap:wrap}.g-drafto .d-score-tabs button{min-height:32px;padding:3px 7px;flex:1 1 auto;font-size:11px}.g-drafto .d-score-tabs button[aria-pressed=true]{background:#c8b477;color:#172e22;border-color:#e7d9aa;font-weight:bold}
.g-drafto .d-score-content{overflow-y:auto;min-height:0;overscroll-behavior:contain;padding:0 3px 4px}.g-drafto .d-score-total{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #91a78b;padding:7px 0}.g-drafto .d-score-total strong{font-size:26px;color:#f2d28b;white-space:nowrap;font-variant-numeric:tabular-nums}
.g-drafto .d-score-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:7px 2px;border-bottom:1px solid #52705c}.g-drafto .d-score-row strong{display:block;font-size:13px}.g-drafto .d-score-row small{display:block;font-size:11px;line-height:1.35;color:#cfe1cc;margin-top:2px;overflow-wrap:anywhere}.g-drafto .d-score-row .d-score-bonus{color:#f2cb91}.g-drafto .d-score-value{align-self:center;font-variant-numeric:tabular-nums;font-size:16px;white-space:nowrap}.g-drafto .d-score-section{font-size:12px;font-weight:bold;color:#f1d493;padding:12px 2px 3px}.g-drafto .d-score-hint{font-size:11px;line-height:1.45;color:#c9d6be;margin:7px 0}.g-drafto .d-score-history summary{cursor:pointer;padding:8px 3px;font-weight:bold;color:#e4d8aa;font-size:13px}.g-drafto .d-zoom .d-score-open{width:34px;font-size:10px}

.g-drafto{box-sizing:border-box;width:100%;height:var(--draft-h,calc(100dvh - 20px));min-height:0;max-width:1440px;margin:auto;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:5px;padding:5px;background:#173e32;color:#f6eedb;border-radius:10px;overflow:hidden;font:inherit}
.g-drafto *{box-sizing:border-box}.g-drafto button,.g-drafto select{font:inherit;color:inherit;background:#355647;border:1px solid #819b7e;border-radius:7px;min-height:40px;cursor:pointer}.g-drafto button:disabled{opacity:.42;cursor:default}.g-drafto .d-players{display:grid;grid-template-columns:repeat(var(--d-n),minmax(0,1fr));gap:4px}.g-drafto .d-player{height:54px;position:relative;min-width:0;display:grid;grid-template-columns:26px minmax(0,1fr);align-items:center;gap:3px;padding:3px;text-align:left}.g-drafto .d-player[data-active=true]{border:2px solid #f5cb68}.g-drafto .d-av{width:26px;height:26px;overflow:hidden;border-radius:50%}.g-drafto .d-name{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g-drafto .d-score{font-weight:800;font-size:16px}.g-drafto .d-ready{font-size:10px;line-height:12px}.g-drafto .d-speech{position:absolute;top:100%;left:0;z-index:30;width:128px;background:#fff2d5;color:#243d2e;padding:5px;border-radius:6px;font-size:11px;pointer-events:none;box-shadow:0 2px 8px #0006}.g-drafto .d-info{display:flex;align-items:center;gap:5px;min-height:52px}.g-drafto .d-die{width:66px;flex:none}.g-drafto .d-die-fallback{text-align:center;font-size:15px;font-weight:bold}.g-drafto .d-status{font-size:12px;flex:1;line-height:1.4}.g-drafto .d-zoom{display:flex;gap:3px}.g-drafto .d-zoom button{width:34px;min-height:34px;padding:0;font-size:11px}.g-drafto .d-zoom button[aria-pressed=true]{background:#9a7031}
.g-drafto .d-board{position:relative;overflow:hidden;min-height:0;background:#21483b;border:1px solid #5c8266;border-radius:9px;touch-action:none}.g-drafto .d-world{position:absolute;width:360px;transform-origin:0 0;display:flex;flex-direction:column;gap:6px;padding:8px;background:#c8d7a4;color:#203b2b;border-radius:9px}.g-drafto .d-base{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 54px minmax(0,1fr);grid-template-rows:repeat(3,minmax(0,1fr));aspect-ratio:1;gap:4px}.g-drafto .d-pen{position:relative;min-width:0;border:2px solid #6b7650;background:#e7ddb0;border-radius:10px;display:flex;flex-direction:column;align-items:stretch;padding:3px;overflow:hidden}.g-drafto .d-pen[data-land=wood]{background:#b0c38b}.g-drafto .d-pen[data-legal=true],.g-drafto .d-slot[data-legal=true]{outline:3px solid #f8f6a0;outline-offset:-3px;box-shadow:inset 0 0 12px #fff8}.g-drafto .d-pen[data-chosen=true],.g-drafto .d-slot[data-chosen=true]{outline:3px solid #efa52c;outline-offset:-3px}.g-drafto .d-label{min-height:24px;padding:1px;font-size:11px;color:#263724;background:#ffffff64;border:0;white-space:normal;text-align:center}.g-drafto .d-rule,.g-drafto .d-require{font-size:9px;text-align:center;line-height:1.1;display:block;color:#344c32}.g-drafto .d-setup [hidden]{display:none!important}.g-drafto .d-pieces{min-height:0;flex:1;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0;pointer-events:none}.g-drafto .d-river{grid-column:2;grid-row:1/4;background:#72b1c5;border-color:#4b8a9f}.g-drafto .d-pyramid{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,23px);gap:1px;justify-items:stretch}.g-drafto .d-slot{display:grid;place-items:center;min-width:0;border:1px dashed #897450;background:#fff5d3;border-radius:4px;position:relative;font-size:10px}.g-drafto .d-slot .ba-token{position:absolute;pointer-events:none}.g-drafto .d-exp{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;min-height:65px}.g-drafto .d-exp .d-pen{min-height:0;z-index:1}.g-drafto .d-map-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;overflow:visible}.g-drafto .d-map-links path{fill:none;stroke:#467e90;stroke-width:13;stroke-linecap:round}.g-drafto .d-aviary .d-map-links path{stroke:#91734d;stroke-width:9;stroke-dasharray:12 5}.g-drafto .d-exp .d-label{font-size:10px}.g-drafto .d-aviary{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,48px)}.g-drafto .d-marina{grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:75px;gap:4px}.g-drafto .d-marina[data-side=fork]{grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(2,70px)}.g-drafto .d-marina .d-pen{background:#a3d3dccc;border-color:#4a8c9a}.g-drafto .d-marina .d-require{font-size:8px;overflow-wrap:anywhere}.g-drafto .d-has-art{background-size:100% 100%;background-position:center;background-repeat:no-repeat}.g-drafto.d-has-art{background-size:cover}.g-drafto .d-base.d-has-art .d-pen,.g-drafto .d-exp.d-has-art .d-pen{background-color:#e7ddb0aa}.g-drafto .d-base.d-has-art .d-pen[data-land=wood]{background-color:#b0c38baa}.g-drafto .d-base.d-has-art .d-river,.g-drafto .d-marina.d-has-art .d-pen{background-color:#72b1c5aa}
 .g-drafto .d-world .ba-token{width:23px!important;height:23px!important;min-width:0!important;min-height:0!important;overflow:visible;flex:0 0 23px}.g-drafto .d-river .ba-token{width:16px!important;height:16px!important;flex-basis:16px}.g-drafto .d-river .ba-token-piece{transform:scale(.48)}.g-drafto .d-world .ba-token-piece{transform:scale(.7);transform-origin:center}.g-drafto .d-hand{display:grid;grid-template-columns:repeat(var(--d-hand-count,6),minmax(0,1fr));gap:2px;min-height:48px;max-width:620px;width:100%;margin:auto}.g-drafto .d-hand-slot{display:grid;place-items:center;min-width:0;min-height:44px;border:1px dashed #607f6c;border-radius:6px}.g-drafto .d-hand .ba-token{touch-action:none;cursor:grab;margin:0;min-width:0!important;max-width:100%}.g-drafto .d-actions{display:flex;gap:4px;align-items:stretch;min-height:44px}.g-drafto .d-actions select{min-width:0;flex:1;font-size:11px}.g-drafto .d-confirm{flex:none;background:#8d6f2c!important;padding:0 13px;font-weight:bold}.g-drafto .d-reset{padding:0 8px;font-size:12px}.g-drafto .d-setup{grid-row:1/-1;display:grid;align-content:center;gap:12px;max-width:400px;width:100%;margin:auto;padding:15px}.g-drafto .d-setup label{display:flex;justify-content:space-between;align-items:center;gap:10px}.g-drafto .d-setup select{min-width:140px}.g-drafto .d-setup p{font-size:12px;line-height:1.5}
.g-drafto .d-world.d-portrait-world{padding:0;gap:6px;background:transparent;border-radius:0}
.g-drafto .d-base.d-portrait{display:block;aspect-ratio:1;background-size:100% 100%;border-radius:8px;overflow:hidden;isolation:isolate}
.g-drafto .d-base.d-portrait .d-pen{position:absolute;display:block;min-width:0;border:0!important;background:transparent!important;border-radius:0;padding:0;overflow:visible;outline:none!important;box-shadow:none!important;z-index:1}
.g-drafto .d-base.d-portrait .d-label,.g-drafto .d-base.d-portrait .d-rule{position:absolute;display:flex;align-items:center;justify-content:center;min-height:0;padding:0 2px;white-space:nowrap;overflow:hidden;border:1px solid #99642f;border-radius:5px;color:#352715;background:linear-gradient(#ffe6ac,#edc17f);box-shadow:0 1px 2px #33271599;font-size:11px;font-weight:800;line-height:1.1;text-shadow:none}
.g-drafto .d-base.d-portrait .d-rule{font-size:9px;font-weight:700;pointer-events:none}
.g-drafto .d-base.d-portrait .d-pieces{position:absolute;display:flex;gap:0;align-items:center;justify-content:center;align-content:center;min-height:0;pointer-events:none}
.g-drafto .d-base.d-portrait .d-pieces .ba-token{--ba-token-size:35px!important;width:35px!important;height:35px!important;flex:0 0 35px!important}
.g-drafto .d-base.d-portrait .d-pieces .ba-token-piece{left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 1px 1px #263a2c88)}
.g-drafto .d-base.d-portrait .d-pieces[data-dense=true] .ba-token{--ba-token-size:27px!important;width:27px!important;height:27px!important;flex-basis:27px!important}
.g-drafto .d-base.d-portrait .d-river .d-pieces{display:block}
.g-drafto .d-base.d-portrait .d-river .ba-token{position:absolute;--ba-token-size:26px!important;width:26px!important;height:26px!important;transform:translate(-50%,-50%)}
.g-drafto[data-summer-portrait=true] .d-hand .ba-token{--ba-token-size:43px!important;width:44px!important;height:44px!important}
.g-drafto[data-summer-portrait=true] .d-hand .ba-token-piece{left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 2px 1px #142c20)}
.g-drafto .d-portrait-outline{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible}
.g-drafto .d-portrait-outline polygon{fill:none;stroke:transparent;stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.g-drafto .d-portrait-outline polygon[data-legal=true]{stroke:#ffef8e;fill:#fff4ad13;filter:drop-shadow(0 0 2px #ffe878)}
.g-drafto .d-portrait-outline polygon[data-chosen=true]{stroke:#ffad32;fill:#ffda5a19;stroke-width:3.5}
.g-drafto[data-board-portrait=true] .d-hand .ba-token{--ba-token-size:43px!important;width:44px!important;height:44px!important}
.g-drafto[data-board-portrait=true] .d-hand .ba-token-piece{left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 2px 1px #142c20)}
.g-drafto .d-portrait .d-pyramid{position:absolute;grid-template-rows:repeat(3,minmax(0,1fr));grid-template-columns:repeat(6,minmax(0,1fr));gap:2px}
.g-drafto .d-portrait .d-slot{min-height:0!important;background:#eecb8cab;border:1px solid #86633e;color:#392719;font-size:10px;box-shadow:0 1px 2px #17160e66}
.g-drafto .d-portrait .d-slot .ba-token{--ba-token-size:28px!important;width:28px!important;height:28px!important;left:50%;top:50%;transform:translate(-50%,-50%)}
.g-drafto .d-portrait .d-slot .ba-token-piece{left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 1px 1px #263a2c88)}
.g-drafto .d-exp.d-illustrated{position:relative;display:block;min-height:0;aspect-ratio:var(--d-map-ratio);background-size:100% 100%;overflow:hidden;border-radius:8px;isolation:isolate}
.g-drafto .d-exp.d-illustrated .d-map-links{display:none}
.g-drafto .d-exp.d-illustrated .d-pen{position:absolute;display:block;min-height:0;padding:0;border:0!important;background:none!important;box-shadow:none!important;outline:none!important;overflow:visible;z-index:1}
.g-drafto .d-exp.d-illustrated .d-pen[data-legal=true]{outline:2px solid #fff6a4!important;outline-offset:-2px;border-radius:42%;filter:drop-shadow(0 0 2px #e9de6f)}
.g-drafto .d-exp.d-illustrated .d-pen[data-chosen=true]{outline:3px solid #ffae39!important;outline-offset:-2px;border-radius:42%}
.g-drafto .d-exp.d-illustrated .d-label,.g-drafto .d-exp.d-illustrated .d-require{position:absolute;left:0;right:0;height:23%;min-height:0;padding:0 1px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.05;font-size:9px;font-weight:800;color:#352715;border:1px solid #976a36;border-radius:5px;background:linear-gradient(#ffe5ac,#edc17f);box-shadow:0 1px 2px #35271e88;white-space:normal;overflow-wrap:anywhere}
.g-drafto .d-exp.d-illustrated .d-label{top:0}.g-drafto .d-exp.d-illustrated .d-require{bottom:0;font-size:8px;pointer-events:none}
.g-drafto .d-exp.d-illustrated .d-pieces{position:absolute;inset:24% 0 2%;display:flex;align-items:center;justify-content:center;align-content:center;gap:0}
.g-drafto .d-marina.d-illustrated .d-pieces{inset:24% 0 24%}
.g-drafto .d-exp.d-illustrated .ba-token{--ba-token-size:30px!important;width:30px!important;height:30px!important;flex:0 0 30px!important}
.g-drafto .d-marina.d-illustrated .ba-token{--ba-token-size:24px!important;width:24px!important;height:24px!important;flex:0 0 24px!important}
.g-drafto .d-marina.d-illustrated .d-pieces[data-dense=true] .ba-token{--ba-token-size:16px!important;width:16px!important;height:16px!important;flex-basis:16px!important}
.g-drafto .d-exp.d-illustrated .ba-token-piece{left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 1px 1px #132919aa)}
.g-drafto .d-info.d-info-exp{flex-wrap:wrap}.g-drafto .d-map-nav{position:static;flex:1 0 100%;display:flex;justify-content:center;gap:3px;padding:2px;border-radius:6px;background:#173d31d9;white-space:nowrap}
.g-drafto .d-map-nav button{min-height:28px;padding:0 7px;font-size:10px}.g-drafto .d-map-nav button[aria-pressed=true]{background:#b18743;color:#1f2d1d}
.g-drafto .d-exp.d-illustrated .d-label{height:auto;min-height:15px;top:auto;bottom:100%;padding:2px;white-space:normal;font-size:10px;line-height:1.1;overflow:visible}
.g-drafto .d-exp.d-illustrated .d-pieces,.g-drafto .d-marina.d-illustrated .d-pieces{inset:0}
.g-drafto .d-exp.d-illustrated .d-require{display:none}
.g-drafto .d-exp.d-illustrated .d-pen{border-radius:40%}
.g-drafto .d-marina.d-illustrated .d-pieces .ba-token{--ba-token-size:var(--d-marine-size,24px)!important;width:var(--d-marine-size,24px)!important;height:var(--d-marine-size,24px)!important;flex-basis:var(--d-marine-size,24px)!important}
.g-drafto .d-bridge-require{position:absolute;transform:translate(-50%,-50%);z-index:3;display:flex;align-items:center;justify-content:center;gap:1px;min-height:18px;max-width:42px;padding:2px 3px;border:1px solid #8f602d;border-radius:5px;background:#fff0bf;box-shadow:0 1px 3px #312110aa;color:#37291e;font-size:8px;font-weight:800;pointer-events:none;white-space:nowrap}
.g-drafto .d-bridge-require img{width:18px;height:18px;object-fit:contain}
.g-drafto .d-bridge-require[data-preview=true]{outline:2px solid #ffdc53;box-shadow:0 0 8px #ffda50}
.g-drafto .d-aerial-paths,.g-drafto .d-winter-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.g-drafto .d-aerial-paths path{stroke:#fff4bd;stroke-width:2;stroke-dasharray:3 4;stroke-linecap:round;vector-effect:non-scaling-stroke;fill:none;opacity:.70}
.g-drafto .d-aerial-paths path[data-legal=true]{stroke:#ffed70;stroke-width:3;opacity:1}
.g-drafto .d-winter-links path{stroke:#f9e0a1;stroke-width:2;stroke-dasharray:3 3;stroke-linecap:round;vector-effect:non-scaling-stroke;fill:none;opacity:.95}
.g-drafto .d-love-bridge{position:absolute;left:49%;top:60%;transform:translate(-50%,-50%);z-index:2;pointer-events:none;padding:1px 4px;border:1px solid #99642f;border-radius:5px;background:#ffe3aa;color:#50351f;font-size:10px;font-weight:bold;white-space:nowrap}
.g-drafto .d-rotate{display:none}.g-drafto[data-focus-map=marina] .d-rotate{display:block;min-height:28px;font-size:10px;padding:0 7px;white-space:nowrap}
.g-drafto .d-rotate-hint{display:none;flex-basis:100%;font-size:10px;text-align:center;color:#fff0b8}
@media (orientation:portrait) and (max-width:700px){.g-drafto[data-focus-map=marina] .d-rotate-hint{display:block}}
@media (orientation:landscape){.g-drafto[data-focus-map=marina] .d-rotate{display:none}}
.g-drafto:fullscreen{max-width:none;height:100dvh!important;border-radius:0}
body.immersive .g-drafto .d-players{padding-right:40px}
@media (orientation:landscape) and (max-height:650px){.g-drafto{grid-template-columns:minmax(0,1fr) minmax(270px,36%);grid-template-rows:auto auto auto minmax(0,1fr)}.g-drafto .d-players{grid-column:1/3;grid-row:1}.g-drafto .d-board{grid-column:1;grid-row:2/5}.g-drafto .d-info{grid-column:2;grid-row:2}.g-drafto .d-hand{grid-column:2;grid-row:3;grid-template-columns:repeat(4,minmax(0,1fr))}.g-drafto .d-actions{grid-column:2;grid-row:4;align-self:start}}
@media(min-width:900px){.g-drafto .d-player{height:64px;grid-template-columns:38px minmax(0,1fr)}.g-drafto .d-av{width:38px;height:38px}.g-drafto .d-name{font-size:13px}.g-drafto .d-score{font-size:20px}}
.g-drafto[data-map-layout=marina] .d-world,.g-drafto[data-map-layout=aerial] .d-world,.g-drafto[data-map-layout=both] .d-world{gap:0}
.g-drafto[data-map-layout=marina] .d-base,.g-drafto[data-map-layout=both] .d-base{border-bottom-left-radius:0;border-bottom-right-radius:0}
.g-drafto[data-map-layout=aerial] .d-base,.g-drafto[data-map-layout=both] .d-base{border-top-left-radius:0;border-top-right-radius:0}
.g-drafto .d-aviary.d-illustrated{border-bottom-left-radius:0;border-bottom-right-radius:0}
.g-drafto .d-marina.d-illustrated{border-top-left-radius:0;border-top-right-radius:0}
.g-drafto .d-mini{position:absolute;right:6px;bottom:6px;width:66px;max-height:125px;min-height:0;padding:0;overflow:hidden;z-index:8;background:#193d30;border:1px solid #e8d4a0;box-shadow:0 2px 6px #0007;touch-action:none}
.g-drafto .d-mini[hidden]{display:none!important}
.g-drafto .d-mini-art,.g-drafto .d-mini-panel,.g-drafto .d-mini-view{position:absolute;pointer-events:none}
.g-drafto .d-mini-art{inset:0}
.g-drafto .d-mini-panel{background:#849b65 center/100% 100% no-repeat}
.g-drafto .d-mini-panel[data-map=marina]{background-color:#5b9eae}
.g-drafto .d-mini-panel[data-map=aerial]{background-color:#bca080}
.g-drafto .d-mini-view{border:1px solid #ffe58d;background:#fff1a626;box-shadow:0 0 0 1px #122b21}
.g-drafto .d-base.d-portrait .d-rule[hidden]{display:none!important}
.g-drafto .d-base.d-portrait .d-label{border:0;background:#fff5d9d9;border-radius:3px;font-size:9px;box-shadow:none;color:#30261b}
.g-drafto .d-base.d-portrait .d-pieces .ba-token{width:28px!important;height:28px!important;flex-basis:28px!important;--ba-token-size:28px!important}
.g-drafto .d-base.d-portrait .d-pieces[data-dense=true] .ba-token{width:21px!important;height:21px!important;flex-basis:21px!important;--ba-token-size:21px!important}
.g-drafto .d-base.d-portrait .d-river .ba-token{width:22px!important;height:22px!important;--ba-token-size:22px!important}
.g-drafto .d-winter-links,.g-drafto .d-love-bridge,.g-drafto .d-aerial-paths{display:none!important}
.g-drafto .d-bridge-require{background:#fff5d6;min-width:25px;min-height:22px}
.g-drafto .d-exp.d-illustrated .d-label{font-size:8px;min-height:13px;background:#fff0cedf;box-shadow:none}
.g-drafto .d-aviary.d-illustrated .d-label{top:0;bottom:auto;min-height:0;font-size:8px}
.g-drafto .d-marina.d-illustrated .d-label{top:0;bottom:auto;min-height:12px;font-size:8px}
.g-drafto .d-mini{max-height:none}
 .g-drafto .d-roll-button{min-height:44px;width:100%;padding:2px;font-size:11px;background:#b18743;color:#1f2d1d;font-weight:bold}
.g-drafto .d-roll-button[hidden],.g-drafto .d-roll-tray[hidden],.g-drafto .d-die-fallback[hidden],.g-drafto .d-rule-notice[hidden],.g-drafto .d-discard-select[hidden]{display:none!important}
.g-drafto .d-roll-tray{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:15;width:min(85%,320px);background:#183b2ef2;border:2px solid #d4bc79;border-radius:12px;padding:5px;color:#f6e7c5;box-shadow:0 5px 25px #0008;pointer-events:none}
.g-drafto .d-flow-status{font-size:10px;color:#d4e8bd;line-height:1.3;overflow-wrap:anywhere}
.g-drafto .d-rule-notice{font-size:11px;color:#ffd6a5;line-height:1.3;font-weight:bold}
.g-drafto .d-actions{flex-wrap:wrap}
.g-drafto .d-discard-select{flex:1 0 100%!important;color:#fff0cd;border-color:#d8a875;min-height:36px}
.g-drafto .d-die-fallback{overflow-wrap:anywhere;font-size:12px}
 .g-drafto .d-board{overscroll-behavior:contain;user-select:none}
.g-drafto .d-world{will-change:transform}
.g-drafto .d-mini{bottom:5px;right:5px;border-radius:5px;max-height:132px}
.g-drafto .d-mini-view{border:2px solid #fff0a5}
.g-drafto .d-map-nav{justify-content:stretch;gap:2px;padding:0}
.g-drafto .d-map-nav button{flex:1;min-width:0;min-height:36px;padding:0 3px;font-size:11px}
.g-drafto .d-map-nav .d-rotate{flex:0 1 auto}
.g-drafto .d-rotate-hint{display:none!important}
.g-drafto .d-hand-slot{min-height:42px}
.g-drafto .d-hand .ba-token{max-width:100%!important}
.g-drafto .d-actions select{min-width:0}
@media (orientation:portrait) and (max-width:700px){
.g-drafto{gap:3px;padding:3px}
.g-drafto .d-player{height:48px}
.g-drafto .d-info{min-height:44px}
.g-drafto .d-status{font-size:11px;min-width:0}
.g-drafto .d-flow-status{font-size:10px}
.g-drafto .d-zoom{flex:0 0 auto}
.g-drafto .d-zoom button{width:33px}
.g-drafto .d-hand{min-height:44px}
.g-drafto .d-map-nav button{min-height:34px}
.g-drafto .d-actions .d-discard-select:not([hidden]){min-height:34px}
}
@media (orientation:landscape) and (max-height:650px){
.g-drafto .d-info{align-content:start;flex-wrap:wrap}
.g-drafto .d-status{min-width:80px}
.g-drafto .d-hand{max-width:none;grid-template-columns:repeat(4,minmax(0,1fr))}
.g-drafto .d-actions{align-self:start}
}
 .g-drafto .d-flow-line{display:flex;align-items:center;gap:3px;min-width:0}
.g-drafto .d-flow-status{flex:1;min-width:0}
.g-drafto .d-discard-mark{flex:none;max-width:48%;border:1px solid #b88c69;border-radius:4px;padding:2px 3px;color:#f4d2bb;font-size:9px;line-height:1.2;overflow-wrap:anywhere}
.g-drafto .d-discard-mark[hidden]{display:none!important}
.g-drafto .d-hand-slot[data-can-discard=true]{border-color:#c8a275}
.g-drafto .d-hand-slot[data-draft-place=true]{border:2px solid #a8da96;background:#335947}
.g-drafto .d-hand-slot[data-draft-discard=true]{border:2px solid #efac86;background:#6e3b30}
.g-drafto .d-draft-flight{display:grid;place-items:center;color:#fff;font-weight:bold;border-radius:6px;pointer-events:none}
.g-drafto .d-draft-flight img{width:100%;height:100%;object-fit:contain;pointer-events:none}
 /* Portrait controls: reserve board height; keep existing camera, token and hit geometry. */
@media (orientation:portrait) and (max-width:700px){
.g-drafto .d-info{min-width:0;gap:4px}
.g-drafto .d-status{min-width:0;overflow-wrap:anywhere;font-size:11px;line-height:1.25}
.g-drafto .d-zoom{flex:none;gap:2px}
.g-drafto .d-zoom button{min-height:44px;width:34px;flex:none}
.g-drafto .d-die{width:52px}
.g-drafto .d-actions{min-width:0;gap:3px}
.g-drafto .d-actions select{font-size:12px;min-height:44px;padding:3px;max-width:100%}
.g-drafto .d-actions button{min-height:44px;min-width:44px;padding-inline:7px}
.g-drafto .d-map-nav{flex-wrap:wrap}
.g-drafto .d-player:last-child .d-speech{left:auto;right:0}
}
/* S3: turn-owned overlay outside the zoom/pan coordinate space. */
.g-drafto{position:relative}
.g-drafto .d-die{width:clamp(74px,24%,108px);padding:4px;border:1px solid #829976;border-radius:8px;background:#18372b;align-self:stretch;display:flex;flex-direction:column;justify-content:center}
.g-drafto .d-die-title{text-align:center;color:#b7cbb0;font-size:10px}
.g-drafto .d-die-result{font-size:clamp(11px,3.2vw,16px);font-weight:800;text-align:center;line-height:1.25;color:#ffe6a3}
.g-drafto .d-roll-button{width:auto;min-width:96px;flex:none;padding:0 12px;background:#b18743;color:#1f2d1d;font-size:14px}
.g-drafto .d-actions[data-mode=roll] .d-roll-button{flex:1;width:100%;min-height:44px}.g-drafto .d-actions[data-mode=roll] select,.g-drafto .d-actions[data-mode=roll] .d-reset{display:none!important}
.g-drafto .d-actions .d-roll-button[hidden],.g-drafto .d-confirm[hidden],.g-drafto .d-roll-overlay[hidden],.g-drafto .d-roll-close[hidden]{display:none!important}
.g-drafto .d-roll-overlay{position:absolute;inset:0;z-index:80;display:grid;place-items:center;background:#10271ec9;padding:12px;touch-action:manipulation}
.g-drafto .d-roll-tray{position:relative;top:auto;left:auto;transform:none;z-index:auto;width:min(96%,480px);max-height:100%;padding:12px;pointer-events:auto;display:grid;gap:8px;border:2px solid #d4bc79;box-shadow:0 12px 45px #0009}
.g-drafto .d-roll-heading{font-size:16px;text-align:center;font-weight:800}
.g-drafto .d-roll-result{text-align:center;font-size:clamp(18px,5vw,26px);line-height:1.2;font-weight:900;color:#ffe9a6;min-height:1.2em}
.g-drafto .d-roll-note{text-align:center;line-height:1.35;color:#e2ead8;font-size:12px;min-height:2.7em}
.g-drafto .d-roll-close{min-height:44px;font-weight:800;background:#8d6f2c}
.g-drafto .d-roll-tray .ba-dice-presenter canvas{height:clamp(136px,30dvh,250px)!important}
.g-drafto .d-roll-tray .ba-dice-presenter div{display:none}
@media (orientation:landscape) and (max-height:500px){.g-drafto .d-roll-tray{gap:3px;padding:6px}.g-drafto .d-roll-tray .ba-dice-presenter canvas{height:clamp(85px,31dvh,160px)!important}.g-drafto .d-roll-note{min-height:0}.g-drafto .d-roll-close{min-height:36px}.g-drafto .d-roll-heading{font-size:12px}}

/* Full-size character silhouettes inside existing hit areas. */
.g-drafto .d-base:not(.d-portrait) .d-pieces .ba-token-piece{transform:scale(.80)}
.g-drafto .d-base:not(.d-portrait) .d-river .ba-token-piece{transform:scale(.57)}
.g-drafto .d-exp:not(.d-illustrated) .ba-token-piece{transform:scale(.80)}

`;
export function mount(container,ctx){
 const root=document.createElement('section');root.className='g-drafto';container.append(root);const style=document.createElement('style');style.textContent=styleText;root.append(style);
 const el=(tag,cls,parent,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;parent?.append(n);return n};
 const btn=(parent,txt,fn,cls='')=>{const b=el('button',cls,parent,txt);b.type='button';b.addEventListener('click',fn);return b};
 const players=ctx.players,net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',me=guest?net.seat:(players.find(p=>p.human)?.seat??0),offs=[];
 const publisher=host?createDraftPublisher(net):null;
 let waiting=false,lost=!!net?.lost,guestEnd=guest?net.result:null,wake=()=>{},syncState=()=>{},lastNetworkRev=-1;
 const remote=i=>host&&net.isRemote(i);
 const artUrl=id=>{if(ORIGINAL_BOARDS.has(id))return new URL('../assets/draftosaurus-original/'+id+'.webp',import.meta.url).href;if(core.types.includes(id))return new URL('../assets/draftosaurus-tokens/'+id+'.png',import.meta.url).href;const v=ctx.art?.(id)?.[0];return typeof v==='string'&&v.trim()?v:null};
 const applyArt=(node,id)=>{const url=artUrl(id);if(url){node.style.backgroundImage='url('+JSON.stringify(url)+')';node.classList.add('d-has-art');node.dataset.artId=id;}};applyArt(root,'bg');
 const shortName=t=>({trex:'티라노',stegosaurus:'스테고',triceratops:'트리케라',parasaurolophus:'파라사우',spinosaurus:'스피노',diplodocus:'디플로'}[t]||t);
 const effectLabel=e=>({egg0:'알1',egg1:'알2',free:'주사위 면제',neighbor:'왼쪽 익룡×3',3:'3점',7:'7점'}[e]||core.names[core.types.indexOf(e.slice(8))]+' 우리×1');
 let panMode=false,dead=false,s=null,timer=0,speechTimer=0,finishTimer=0,rollTimer=0,drag=null,token=null,dice=null,fx=null,ro=null,gestures=null,rev=0,selected=null,target=null,shown=me,choice=null,lastTurn=-1,finished=false,view=null,heads=[],areas=new Map(),anchors=new Map(),handSlots=[],camera=null,setup=null,seasonSide=null;
 let rotationOwned=false,ownedFullscreen=false,cancelPresentation=()=>{},detachPresentation=()=>{};
 const vv=window.visualViewport;
 const resize=()=>{const r=root.getBoundingClientRect();root.style.setProperty('--draft-h',Math.max(220,Math.floor((vv?vv.offsetTop+vv.height:window.innerHeight)-r.top-8))+'px')};
 resize();window.addEventListener('resize',resize);vv?.addEventListener('resize',resize);
 function selectField(parent,label,options){const l=el('label','',parent,label),n=el('select','',l);for(const [value,text] of options){let o=el('option','',n,text);o.value=value}return n}
 if(guest){setup=el('div','d-setup',root,'방장이 공룡원을 선택하는 중…');}
 else if(!ctx.resumeState){setup=el('div','d-setup',root);el('strong','',setup,'공룡원 선택');const side=selectField(setup,'보드',[['summer','여름'],['winter','겨울'],['series','여름·겨울 연전']]);const exp=selectField(setup,'확장',[['none','본판'],['marina','마리나 (개발판)'],['aerial','에어리얼 (개발판)'],['both','양쪽 확장 (개발판)']]);const ms=selectField(setup,'마리나 보드',[['fork','분기형'],['straight','직선형']]);const as=selectField(setup,'에어리얼 보드',[['a','기본 산악'],['b','분기 산악']]);const updateOptions=()=>{const series=side.value==='series';if(series)exp.value='none';exp.disabled=series;ms.parentElement.hidden=!['marina','both'].includes(exp.value);as.parentElement.hidden=!['aerial','both'].includes(exp.value)};exp.addEventListener('change',updateOptions);side.addEventListener('change',updateOptions);updateOptions();const level=selectField(setup,'AI',[['normal','보통'],['easy','쉬움'],['hard','어려움'],['expert','전문가 (휴리스틱)']]);el('p','',setup,'확장판은 원작 보드별 종 배정 및 세부 판정 검증 중인 개발 모드입니다.');btn(setup,'시작',()=>{const v=exp.value;s=newGame({players,rng:ctx.rng,options:{side:side.value==='series'?'summer':side.value,series:side.value==='series',marina:v==='marina'||v==='both',aerial:v==='aerial'||v==='both',marinaSide:ms.value,aerialSide:as.value}});s.difficulty=level.value;setup.remove();start()});}
 else{s=JSON.parse(JSON.stringify(ctx.resumeState));start()}
 function guestView(packet,networkRev){if(dead||lost||!packet||networkRev<lastNetworkRev)return;lastNetworkRev=networkRev;if(packet.lobby)return;let next;try{next=hydrateOnlineView(packet,me)}catch{return}const first=!s;if(first||next.turn!==s.turn||next.ready[me])waiting=false;s=next;if(first){setup?.remove();start()}else{paint();wake()}}
 function refreshNames(){for(let i=0;i<heads.length;i++){const n=heads[i].h.querySelector('.d-name');if(n)n.textContent=players[i]?.name||('플레이어 '+(i+1))}}
 if(host){offs.push(net.onMove((seat,m)=>{if(dead||!s||!remote(seat)||!acceptOnlineMove(s,seat,m))return false;paint();syncState();wake();return true}),net.on('lost',()=>{if(dead)return;refreshNames();if(s){paint();syncState();wake()}}),net.on('restored',()=>{if(dead)return;refreshNames();if(s){paint();syncState();wake()}}));if(!s)publisher.lobby()}
 if(guest){offs.push(net.on('view',guestView),net.on('reject',()=>{waiting=false;if(s){selected=null;target=null;choice=null;paint()}}),net.on('note',(kind,data)=>{if(dead||lost||!s)return;if(kind==='draft-ready'&&data?.turn===s.turn&&Array.isArray(data.ready)&&data.ready.length===s.n){const ready=s.ready.map((v,i)=>v||data.ready[i]===true);s=hydrateOnlineView({...s,ready},me);if(ready[me])waiting=false;paint()}else if(kind==='draft-say'&&Number.isInteger(data?.seat)&&typeof data.text==='string')showSpeech(data.seat,data.text)}),net.on('lost',()=>{lost=true;waiting=false;if(s)paint();else if(setup)setup.textContent='방장과 연결이 끊겼어요.'}),net.on('takeover',refreshNames),net.on('restored',refreshNames),net.on('end',r=>{guestEnd=r;if(s)wake()}));if(net.view)guestView(net.view,net.rev)}
 function showSpeech(seat,line){if(!line||!heads[seat])return false;clearTimeout(speechTimer);heads.forEach(h=>h.h.querySelector('.d-speech')?.remove());el('div','d-speech',heads[seat].h,line);speechTimer=setTimeout(()=>heads.forEach(h=>h.h.querySelector('.d-speech')?.remove()),ctx.readMs?.(line)??3500);return true}
 function start({seasonChange=false}={}){
  let rollSeen=-1,rollingTurn=-1,invalidReason='',discardId=null,dragReason='',pendingDraft=null,presenting=false,presentationEpoch=0,autoRollTurn=-1,rollResultTurn=-1,lastPresentedRoll='',lastPresentedRoller=-1;
  let transition=null;
  function stopPresentation(){presentationEpoch++;presenting=false;transition?.abort();transition=null;clearTimeout(rollTimer);rollingTurn=-1;rollResultTurn=-1;dice?.cancel?.();rollOverlay.hidden=true;fx?.cancelLocalEffects?.();ctx.numberMotion?.flush?.();token?.cancel?.();}
  cancelPresentation=stopPresentation;
  seasonSide=s.mode.side;root.dataset.summerPortrait='false';root.dataset.boardPortrait='false';root.dataset.mapLayout=s.mode.marina?(s.mode.aerial?'both':'marina'):(s.mode.aerial?'aerial':'base');
  root.style.setProperty('--d-n',s.n);fx=ctx.fx?.scope?.(root);
  const bar=el('div','d-players',root);
  for(let i=0;i<s.n;i++){let p=players[i],h=btn(bar,'',e=>{if(presenting||rollingTurn===s.turn)return;if(e.target.closest('.d-score')){openScore(i);return}shown=shown===i?me:i;paint()},'d-player'),av=el('span','d-av',h),avatar=ctx.avatar?.(i,30);if(avatar?.nodeType)av.append(avatar);else av.textContent=i===me?'나':'AI';let info=el('div','',h),n=el('div','d-name',info,p?.name||('플레이어 '+(i+1))),sc=el('div','d-score',info),ready=el('div','d-ready',info);sc.title='눌러서 점수 상세 보기';heads.push({h,sc,ready})}
  const scoreDlg=el('dialog','d-score-dialog',root),scoreSheet=el('section','d-score-sheet',scoreDlg),scoreTop=el('div','d-score-top',scoreSheet);el('strong','',scoreTop,'공룡원 점수표');const scoreClose=btn(scoreTop,'닫기',()=>scoreDlg.close(),'d-score-close');const scoreTabs=el('div','d-score-tabs',scoreSheet),scoreContent=el('div','d-score-content',scoreSheet);scoreDlg.setAttribute('aria-label','공룡원 점수표');scoreDlg.addEventListener('click',e=>{if(e.target===scoreDlg)scoreDlg.close()});let scoreSeat=me;const scoreTabButtons=players.map((_,i)=>btn(scoreTabs,'',()=>{scoreSeat=i;drawScore()}));
  const allPark=p=>[...Object.values(p.areas).flat().filter(Boolean),...Object.values(p.mountains),...Object.keys(p.marine)];
  const countType=(ids,t)=>ids.filter(id=>id&&core.sp(id)===t).length;
  const typeLabel=t=>core.names[core.types.indexOf(t)]||'공룡';
  function openScore(i){if(!view||presenting||rollingTurn===s.turn||!scoreTabButtons[i])return;scoreSeat=i;drawScore();if(!scoreDlg.open)scoreDlg.showModal()}
  function drawScore(){if(!view?.scores?.[scoreSeat])return;const seat=scoreSeat,p=view.parks[seat],a=p.areas,own=allPark(p),final=view.scores[seat],past=view.series?.summer?.[seat],cur=past?core.score(view,seat):final;const name=i=>players[i]?.name||'플레이어 '+(i+1);const prev=(seat+view.n-1)%view.n,next=(seat+1)%view.n;const pairCount=(left,right)=>core.species.reduce((n,t)=>n+Math.min(countType(left,t),countType(right,t)),0);const labels=Object.fromEntries(core.pens(view).map(([k,l])=>[k,l]));
   scoreTabButtons.forEach((b,i)=>{b.textContent=name(i)+' '+view.scores[i].total+'점';b.setAttribute('aria-pressed',String(i===seat))});scoreContent.replaceChildren();const hero=el('div','d-score-total',scoreContent);el('span','',hero,name(seat)+' · '+(view.phase==='done'?'최종 점수':'현재 잠정 점수'));el('strong','',hero,final.total+'점');el('p','d-score-hint',scoreContent,'정글의 왕·고독한 섬 등은 이후 배치에 따라 점수가 변할 수 있어요.');
   function row(parent,label,points,description,bonus=0){const r=el('div','d-score-row',parent),txt=el('div','',r);el('strong','',txt,label);el('small','',txt,description);if(bonus)el('small','d-score-bonus',txt,'티라노 보너스 +'+bonus+'점 (합계에 포함)');el('b','d-score-value',r,points+'점')}
   if(past){const hist=el('details','d-score-history',scoreContent);el('summary','',hist,'여름 정산 '+past.total+'점');const names={same:'동일종 숲',king:'정글의 왕',trio:'세 마리 숲',different:'다양성 초원',love:'사랑의 초원',solitary:'고독한 섬',river:'강',marina:'마리나',aerial:'에어리얼'};for(const [k,v] of Object.entries(past.detail||{})){if((k==='marina'||k==='aerial')&&!v)continue;row(hist,names[k]||k,v,'이전 시즌 확정 점수 · 보너스 포함')}el('div','d-score-section',scoreContent,'겨울 공룡원 · '+cur.total+'점')}else el('div','d-score-section',scoreContent,'기본 공룡원');
   let bonusTotal=0;for(const [k,l] of core.pens(view)){const ids=a[k].filter(Boolean),n=ids.length,t=core.sp(ids[0]),v=cur.detail[k],bonus=k!=='quarantine'&&countType(ids,'trex')?1:0,base=v-bonus;bonusTotal+=bonus;let why='';switch(k){case 'same':case 'alternate':why=n+'마리 · '+(k==='same'?'동일종':'교차 배열')+' 점수표 = '+base+'점';break;case 'different':why=n+'종 · '+Array.from({length:n},(_,j)=>j+1).join(' + ')+' = '+base+'점';if(!n)why='서로 다른 종 0마리 · 0점';break;case 'trio':why=n+'/3마리 · 3마리 완성 시 7점';break;case 'love':{const pairs=core.species.reduce((sum,t)=>sum+Math.floor(countType(ids,t)/2),0);why=pairs+'쌍 × 5점 = '+base+'점';break}case 'king':{const my=n?countType(own,t):0,best=n?Math.max(...view.parks.filter((_,i)=>i!==seat).map(o=>countType(allPark(o),t))):0;why=n?typeLabel(t)+' · 내 공룡원 '+my+'마리 / 상대 최대 '+best+'마리 · '+(my>=best?'최다 또는 공동 최다 7점':'최다 조건 미충족'):'공룡을 놓으면 해당 종의 보유 수 비교';break}case 'solitary':why=n?typeLabel(t)+' · 내 공룡원 '+countType(own,t)+'마리 · '+(base?'유일한 한 마리 7점':'유일종 조건 미충족'):'공룡원에서 한 마리뿐인 종이면 7점';break;case 'lookout':why=n?typeLabel(t)+' · '+name(prev)+' 공룡원 '+countType(allPark(view.parks[prev]),t)+'마리 × 2점':'배치한 종과 오른쪽 공룡원 비교';break;case 'bridgeL':why=pairCount(a.bridgeL,a.bridgeR)+'쌍 × 6점 = '+base+'점';break;case 'bridgeR':why='양쪽의 짝 점수는 왼쪽 다리에 합산';break;case 'quarantine':why='격리 자체는 0점 · 이동 후 해당 우리에서 정산';break;case 'pyramid':{const levels=[a.pyramid.slice(0,3),a.pyramid.slice(3,5),a.pyramid.slice(5,6)].map(x=>x.filter(Boolean).length);why=levels[0]+' × 2 + '+levels[1]+' × 4 + '+levels[2]+' × 7 = '+base+'점';break}default:why=n+'마리 · '+base+'점'}row(scoreContent,l,v,why,bonus)}
   row(scoreContent,'강',cur.detail.river,a.river.length+'마리 × 1점');el('p','d-score-hint',scoreContent,'티라노 보너스 총 '+bonusTotal+'점은 위 우리 점수에 이미 포함되어 있어요.');
   if(view.mode.marina){el('div','d-score-section',scoreContent,'마리나 · '+cur.detail.marina+'점');const positions=Object.values(p.marine);if(!positions.length)row(scoreContent,'수장룡',0,'아직 배치된 수장룡 없음');else positions.forEach((pos,i)=>row(scoreContent,'수장룡 '+(i+1),core.marineScore(view.mode.marinaSide,pos),'현재 수로 위치 '+pos+' · 도착 칸 점수'))}
   if(view.mode.aerial){el('div','d-score-section',scoreContent,'에어리얼 · '+cur.detail.aerial+'점');const occupied=Object.keys(p.mountains);if(!occupied.length)row(scoreContent,'산악 둥지',0,'아직 배치된 익룡 없음');else for(const k of occupied){const e=core.effect(view,k,seat),[,r,c]=k.split(':');let points=0,why='특수 능력 · 별도 점수 없음';if(e==='3'||e==='7'){points=Number(e);why='고정 '+points+'점'}else if(e==='neighbor'){const n=countType(allPark(view.parks[next]),'pterodactyl');points=3*n;why=name(next)+'의 익룡 '+n+'마리 × 3점'}else if(e.startsWith('species:')){const t=e.slice(8);points=core.pens(view).filter(([id])=>countType(a[id],t)>0).length;why=typeLabel(t)+'가 있는 우리 '+points+'개 × 1점'}else if(e==='egg0'||e==='egg1')why='부화 효과 · 부화 공룡은 해당 우리에서 정산';else if(e==='free')why='주사위 제한 면제 효과';row(scoreContent,'산악 '+(Number(r)+1)+'-'+(Number(c)+1),points,why)}}
   if(past)row(scoreContent,'연전 합산',final.total,'여름 '+past.total+'점 + 겨울 '+cur.total+'점');el('p','d-score-hint',scoreContent,'동점이면 티라노 수가 더 적은 플레이어가 앞서요. 현재 '+final.trex+'마리.');
  }
  const info=el('div','d-info',root),dieHost=el('div','d-die',info),dieTitle=el('div','d-die-title',dieHost,'배치 조건'),fallback=el('div','d-die-result',dieHost),status=el('div','d-status',info),turnStatus=el('div','d-turn-status',status),flowLine=el('div','d-flow-line',status),flowStatus=el('div','d-flow-status',flowLine),discardMark=el('span','d-discard-mark',flowLine,'폐기'),notice=el('div','d-rule-notice',status);discardMark.hidden=s.n!==2;discardMark.setAttribute('aria-label','버린 공룡');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const zoom=el('div','d-zoom',info);const scoreButton=btn(zoom,'점수',()=>openScore(shown),'d-score-open');scoreButton.setAttribute('aria-label','점수 상세표 열기');
  fallback.setAttribute('aria-live','polite');const board=el('div','d-board',root),world=el('div','d-world',board),rollOverlay=el('div','d-roll-overlay',root),rollTray=el('div','d-roll-tray',rollOverlay),rollHeading=el('div','d-roll-heading',rollTray,'배치 주사위'),rollFallback=el('div','d-die-fallback',rollTray,'굴리는 중…'),rollResult=el('div','d-roll-result',rollTray),rollNote=el('div','d-roll-note',rollTray),rollClose=btn(rollTray,'결과 확인',()=>closeRoll(),'d-roll-close');rollOverlay.hidden=true;rollClose.hidden=true;rollOverlay.setAttribute('role','dialog');rollOverlay.setAttribute('aria-label','배치 주사위 결과');rollOverlay.setAttribute('aria-modal','true');rollResult.setAttribute('aria-live','polite');const mini=el('button','d-mini',board);mini.type='button';mini.setAttribute('aria-label','미니맵: 눌러서 지도 이동');mini.hidden=true;const miniArt=el('span','d-mini-art',mini),miniView=el('span','d-mini-view',mini);
  function drawLinks(parent,positions,edges,cols,rows){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+cols*100+' '+rows*100);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('d-map-links');for(const [a,b] of edges){const p=positions[a],q=positions[b];if(!p||!q)continue;const line=document.createElementNS(ns,'path');line.setAttribute('d',`M${(p[0]-.5)*100} ${(p[1]-.5)*100} L${(q[0]-.5)*100} ${(q[1]-.5)*100}`);svg.append(line)}parent.prepend(svg)}
  const createArea=(parent,key,label,land)=>{const a=el('div','d-pen',parent);a.dataset.drop=key;a.dataset.land=land||'';const l=btn(a,label,()=>stageTarget(key,null),'d-label'),body=el('div','d-pieces',a);a.addEventListener('click',e=>{if(e.target===a||e.target===body)stageTarget(key,null)});areas.set(key,a);anchors.set(key,body);return {a,body}};
  if(s.mode.aerial){const x=el('div','d-exp d-aviary',world);applyArt(x,'aerial-'+s.mode.aerialSide);core.aviaries[s.mode.aerialSide].forEach((row,r)=>row.forEach((e,c)=>{const k='m:'+r+':'+c,req=core.aviaryPrereq[s.mode.aerialSide][k]||[],label=effectLabel(core.effect(s,k,shown));const z=createArea(x,k,'산 '+(r+1)+' · '+label);z.a.title=req.length?'선행: '+req.map(q=>q.split(':').slice(1).map(v=>Number(v)+1).join('-')).join(' 또는 '):'첫 산악';z.a.style.gridRow=String(3-r);z.a.style.gridColumn=String(c+1)}));const pos=Object.fromEntries(core.aviaries[s.mode.aerialSide].flatMap((row,r)=>row.map((_,c)=>['m:'+r+':'+c,[c+1,3-r]])));drawLinks(x,pos,Object.entries(core.aviaryPrereq[s.mode.aerialSide]).flatMap(([to,from])=>from.map(f=>[f,to])),3,3)}
  const base=el('div','d-base',world);applyArt(base,'board-'+s.mode.side);core.pens(s).forEach(([key,label,land,side],i)=>{
   const {a,body}=createArea(base,key,label,land);const hints={same:'2·4·8·12·18·24',alternate:'2·4·8·12·18·24',different:'1·3·6·10·15·21',trio:'3마리 = 7점',king:'최다 종 = 7점',solitary:'유일 종 = 7점',love:'짝당 5점',bridgeL:'건너편 짝당 6점',bridgeR:'건너편 짝당 6점',lookout:'오른쪽 동일종 ×2',quarantine:'종료 시 이동',pyramid:'아래층부터'};if(hints[key])el('small','d-rule',a,hints[key]);a.style.gridColumn=side==='left'?'1':'3';a.style.gridRow=String(Math.floor(i/2)+1);
   if(key==='pyramid'){body.className='d-pyramid';for(let j=0;j<6;j++){const z=btn(body,String(j<3?2:j<5?4:7),()=>stageTarget(key,j),'d-slot');z.dataset.drop=key;z.dataset.slot=String(j);z.style.minHeight='0';z.style.gridRow=j<3?'3':j<5?'2':'1';const c=j<3?j*2+1:j<5?(j-3)*2+2:3;z.style.gridColumn=c+'/span 2';anchors.set(key+':'+j,z)}}
  });
  createArea(base,'river','강','').a.classList.add('d-river');
  let portrait=false;const outlines=new Map(),boardMap=seasonSide==='winter'?WINTER_MAP:SUMMER_MAP,riverPoints=seasonSide==='winter'?WINTER_RIVER_POINTS:RIVER_POINTS;
  const setRect=(node,rect,box)=>{if(!node||!rect)return;const [x,y,w,h]=rect,[bx,by,bw,bh]=box;Object.assign(node.style,{left:(x-bx)/bw*100+'%',top:(y-by)/bh*100+'%',width:w/bw*100+'%',height:h/bh*100+'%'})};
  function riverLayout(){
   if(!portrait)return;
   for(const [key,shape] of Object.entries(boardMap)){const b=anchors.get(key);if(!b)continue;const pieces=[...b.querySelectorAll(':scope > .ba-token')];b.dataset.dense=String(pieces.length>6);
    if(key==='river')pieces.forEach((n,i)=>{const [x,y]=riverPoints[i%riverPoints.length];n.style.left=(x-shape.body[0])/shape.body[2]*100+'%';n.style.top=(y-shape.body[1])/shape.body[3]*100+'%'});
   }
  }
  function enablePortrait(){
   if(portrait||dead||!base.isConnected||s.mode.side!==seasonSide)return;
   portrait=true;root.dataset.boardPortrait='true';root.dataset.summerPortrait=String(seasonSide==='summer');base.classList.add('d-portrait');world.classList.add('d-portrait-world');
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('d-portrait-outline');
   for(const [key,shape] of Object.entries(boardMap)){
    const a=areas.get(key),p=shape.poly,xs=p.map(x=>x[0]),ys=p.map(x=>x[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,box=[x,y,w,h];
    Object.assign(a.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%',gridColumn:'auto',gridRow:'auto',clipPath:'polygon('+p.map(([px,py])=>(px-x)/w*100+'% '+(py-y)/h*100+'%').join(',')+')'});
    setRect(a.querySelector('.d-label'),shape.label,box);const rule=a.querySelector('.d-rule');if(rule)rule.hidden=true;setRect(anchors.get(key),shape.body,box);
    const poly=document.createElementNS(ns,'polygon');poly.setAttribute('points',p.map(q=>q.join(',')).join(' '));poly.dataset.area=key;svg.append(poly);outlines.set(key,poly);
   }
   base.append(svg);if(seasonSide==='winter'){const link=document.createElementNS(ns,'svg');link.setAttribute('viewBox','0 0 100 100');link.setAttribute('preserveAspectRatio','none');link.classList.add('d-winter-links');link.setAttribute('aria-hidden','true');const path=document.createElementNS(ns,'path');path.setAttribute('d','M 37 55 Q 43 57 49 60 Q 55 57 63 55');link.append(path);base.append(link);const b=el('span','d-love-bridge',base,'♥ 6점');b.title='중단 사랑의 다리 양쪽의 같은 종 한 쌍당 6점';}updateCamera();riverLayout();selection();
  }
  if(s.mode.marina){const m=el('div','d-exp d-marina',world);m.dataset.side=s.mode.marinaSide;applyArt(m,'marina-'+s.mode.marinaSide);for(let i of [...new Set(core.marinaEdgesFor(s,shown).map(e=>e[1]))]){const req=core.marinaEdgesFor(s,shown).find(e=>e[1]===i);const a=createArea(m,'marine:'+i,'수로 '+core.marineScore(s.mode.marinaSide,i)+'점','');a.a.removeAttribute('data-drop');a.a.dataset.from=String(req[0]);a.a.title='필요: '+[req[2]].flat().map(t=>core.names[core.types.indexOf(t)]).join(' 또는 ');el('small','d-require',a.a,[req[2]].flat().map(shortName).join('/'));const pos=s.mode.marinaSide==='fork'?({1:[1,1],2:[2,1],3:[2,2],4:[3,2],5:[4,2],6:[5,2]}[i]):({1:[1,1],3:[2,1],4:[3,1],5:[4,1]}[i]);if(pos){a.a.style.gridColumn=String(pos[0]);a.a.style.gridRow=String(pos[1]);}}const pos=s.mode.marinaSide==='fork'?{1:[1,1],2:[2,1],3:[2,2],4:[3,2],5:[4,2],6:[5,2]}:{1:[1,1],3:[2,1],4:[3,1],5:[4,1]};drawLinks(m,pos,core.marinaEdgesFor(s,shown),s.mode.marinaSide==='fork'?5:4,s.mode.marinaSide==='fork'?2:1)}
  // New expansion illustrations use their own dimensions. Legacy assets retain the previous grid.
  const expansionPanels={base,marina:world.querySelector('.d-marina'),aerial:world.querySelector('.d-aviary')};
  // Join the photographed river outlets without stretching or rotating the physical boards.
  const baseWidth=360,riverTop=seasonSide==='winter'?47:46,riverBottom=seasonSide==='winter'?28:57;
  const offsets={base:0,aerial:(riverTop-(s.mode.aerialSide==='a'?40:62))*baseWidth/100,marina:(riverBottom-(s.mode.marinaSide==='fork'?13:20))*baseWidth/100};
  const active=Object.keys(expansionPanels).filter(k=>expansionPanels[k]);const minOffset=Math.min(...active.map(k=>offsets[k])),maxOffset=Math.max(...active.map(k=>offsets[k]));const worldWidth=baseWidth+maxOffset-minOffset;
  world.style.width=worldWidth+'px';world.style.padding='0';world.style.gap='0';world.style.background='transparent';for(const k of active){const p=expansionPanels[k];p.style.width=baseWidth+'px';p.style.flexShrink='0';p.style.marginLeft=(offsets[k]-minOffset)+'px';p.style.alignSelf='flex-start';}
  let focusArea=(s.mode.marina||s.mode.aerial)&&board.clientWidth<700?'base':'all',nav=null,navButtons=[],rotateHint=null,manualCamera=false,miniSignature='';
  const bridgeBadges=new Map(),aerialPaths=[];
  function updateNav(){root.dataset.focusMap=focusArea;for(const [id,b] of navButtons)b.setAttribute('aria-pressed',String(id===focusArea))}
  function releaseRotation(){if(rotationOwned){try{screen.orientation?.unlock?.()}catch{}rotationOwned=false}if(ownedFullscreen&&document.fullscreenElement===root){ownedFullscreen=false;document.exitFullscreen?.().catch(()=>{})}}
  function focusMap(id){if(focusArea==='marina'&&id!=='marina')releaseRotation();manualCamera=false;focusArea=id;if(id==='all')camera.reset();else{const n=expansionPanels[id];if(n)camera.focusRect({x:n.offsetLeft,y:n.offsetTop,width:Math.max(1,n.offsetWidth),height:Math.max(1,n.offsetHeight)},4)}position();updateNav()}
  async function requestLandscape(){if(presenting||rollingTurn===s.turn)return;
   try{if(!screen.orientation?.lock)throw Error('unsupported');if(!document.fullscreenElement&&root.requestFullscreen){await root.requestFullscreen();ownedFullscreen=true}await screen.orientation.lock('landscape');rotationOwned=true;if(dead||focusArea!=='marina')releaseRotation()}
   catch{if(rotateHint)rotateHint.textContent='휴대폰을 가로로 돌려 주세요. 자동 회전은 이 브라우저에서 지원되지 않아요.';if(ownedFullscreen&&!rotationOwned)releaseRotation()}
  }
  function paintBridge(to,req){const b=bridgeBadges.get(to);if(!b)return;const types=[req].flat();const names=types.map(shortName).join('/');b.title='다리 통과 조건: '+types.map(t=>core.names[core.types.indexOf(t)]).join(' 또는 ');b.setAttribute('aria-label',b.title);if(b.dataset.require===names)return;b.dataset.require=names;b.replaceChildren();for(const t of types){const url=artUrl(t);if(url){const image=el('img','',b);image.src=url;image.alt=shortName(t);image.addEventListener('error',()=>image.replaceWith(document.createTextNode(shortName(t))),{once:true})}else el('span','',b,shortName(t))}}
  function enableExpansion(kind,panel,coords,ratio){
   if(dead||!panel?.isConnected)return;
   panel.classList.add('d-illustrated');panel.style.setProperty('--d-map-ratio',ratio);
   for(const [raw,[x,y,w,h]] of Object.entries(coords)){
    const key=kind==='marina'?'marine:'+raw:raw,a=areas.get(key);if(!a)continue;
    Object.assign(a.style,{left:(x-w/2)+'%',top:(y-h/2)+'%',width:w+'%',height:h+'%',gridColumn:'auto',gridRow:'auto'});
    if(kind==='marina'){const l=a.querySelector('.d-label');l.textContent=core.marineScore(s.mode.marinaSide,Number(raw))+'점';}
   }
   if(kind==='marina'){
    for(const [from,to,req] of core.marinaEdgesFor(s,shown)){const [x,y]=MARINA_BRIDGES[s.mode.marinaSide][to],b=el('span','d-bridge-require',panel);b.style.left=x+'%';b.style.top=y+'%';b.dataset.to=String(to);bridgeBadges.set(to,b);paintBridge(to,req)}
   }else{
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('d-aerial-paths');
    for(const [to,froms] of Object.entries(core.aviaryPrereq[s.mode.aerialSide]))for(const from of froms){const [x,y]=coords[from],[u,v]=coords[to],dx=u-x,dy=v-y;const path=document.createElementNS(ns,'path');path.setAttribute('d','M '+(x+dx*.23)+' '+(y+dy*.23)+' L '+(u-dx*.23)+' '+(v-dy*.23));path.dataset.from=from;path.dataset.to=to;svg.append(path);aerialPaths.push(path)}
    panel.prepend(svg);
   }
   updateCamera();layoutExpansionTokens();selection();
  }
  function layoutExpansionTokens(){if(!expansionPanels.marina?.classList.contains('d-illustrated'))return;for(const [key,body] of anchors){if(!key.startsWith('marine:'))continue;const count=body.querySelectorAll(':scope > .ba-token').length;let size=24;const w=body.clientWidth,h=body.clientHeight;if(w&&h&&count){while(size>10&&Math.max(1,Math.floor(w/size))*Math.max(1,Math.floor(h/size))<count)size--}body.style.setProperty('--d-marine-size',size+'px')}}
  function updateMapHighlights(){const opts=available(),a=choice==null?null:opts[choice];for(const [to,b] of bridgeBadges)b.dataset.preview=String(!!a?.moves?.some(m=>m.to===to));for(const p of aerialPaths)p.dataset.legal=String(!!selected&&core.sp(selected)==='pterodactyl'&&view.choices.some(a=>a.id===selected&&a.area===p.dataset.to)&&!!view.parks[shown].mountains[p.dataset.from])}
  const hand=el('div','d-hand',root);const maxHand=s.n===2&&s.mode.marina?8:s.mode.marina?7:6;hand.style.setProperty('--d-hand-count',String(maxHand));for(let i=0;i<maxHand;i++){let h=el('div','d-hand-slot',hand);handSlots.push(h);anchors.set('hand:'+i,h)}
  const actions=el('div','d-actions',root),discardSelect=el('select','d-discard-select',actions),variants=el('select','',actions);discardSelect.hidden=true;discardSelect.setAttribute('aria-label','버릴 공룡 선택');discardSelect.addEventListener('change',()=>{discardId=discardSelect.value||null;choice=null;invalidReason='';selection()});variants.setAttribute('aria-label','배치 세부 선택');variants.addEventListener('change',()=>{choice=Number(variants.value);confirm.disabled=!available()[choice];updateMapHighlights()});
  const reset=btn(actions,'취소',()=>{selected=null;target=null;choice=null;discardId=null;invalidReason='';selection()},'d-reset'),confirm=btn(actions,'확정',()=>commit(),'d-confirm'),rollButton=btn(actions,'주사위 굴리기',()=>{if(!needsRoll()||presenting)return;shown=me;beginRoll();paint();schedule()},'d-roll-button');rollButton.hidden=true;
  const wHeight=()=>Math.max(1,world.offsetHeight);camera=BoardSpace.createCamera({width:worldWidth,height:wHeight(),viewportWidth:Math.max(1,board.clientWidth),viewportHeight:Math.max(1,board.clientHeight),padding:3,maxZoom:12});
  const position=()=>{const o=camera.worldToScreen(0,0),c=camera.snapshot(),k=c.scale;world.style.transform='translate('+o.x+'px,'+o.y+'px) scale('+k+')';mini.hidden=c.zoom<=1.05;const h=wHeight(),w=worldWidth;mini.style.aspectRatio=w+'/'+h;mini.style.width=Math.min(84,132*w/h)+'px';const sig=JSON.stringify([w,h,...Object.values(expansionPanels).filter(Boolean).map(n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight,n.style.backgroundImage])]);if(sig!==miniSignature){miniSignature=sig;miniArt.replaceChildren();for(const [id,n] of Object.entries(expansionPanels)){if(!n)continue;const m=el('span','d-mini-panel',miniArt);Object.assign(m.style,{left:n.offsetLeft/w*100+'%',top:n.offsetTop/h*100+'%',width:n.offsetWidth/w*100+'%',height:n.offsetHeight/h*100+'%',backgroundImage:n.style.backgroundImage||'none'});m.dataset.map=id}}const v=camera.visible(),x=Math.max(0,v.x1),y=Math.max(0,v.y1);Object.assign(miniView.style,{left:x/w*100+'%',top:y/h*100+'%',width:Math.max(0,Math.min(w,v.x2)-x)/w*100+'%',height:Math.max(0,Math.min(h,v.y2)-y)/h*100+'%'})};
  const updateCamera=()=>{const old=camera.snapshot();camera.setBounds({x:0,y:0,width:worldWidth,height:wHeight()},{preserveScale:true});camera.resize(Math.max(1,board.clientWidth),Math.max(1,board.clientHeight));if(manualCamera){camera.focusScale(old.x,old.y,old.scale);position()}else focusMap(focusArea);layoutExpansionTokens()};
  ro=new ResizeObserver(updateCamera);ro.observe(board);mini.addEventListener('pointerdown',e=>e.stopPropagation());mini.addEventListener('click',e=>{if(presenting||rollingTurn===s.turn)return;const b=mini.getBoundingClientRect();if(!b.width||!b.height)return;if(e.detail===0){focusMap('all');return}manualCamera=true;camera.focus((e.clientX-b.left)/b.width*worldWidth,(e.clientY-b.top)/b.height*wHeight());position()});focusMap(focusArea);const zoomIn=btn(zoom,'+',()=>{if(presenting||rollingTurn===s.turn)return;manualCamera=true;camera.zoomAt(camera.snapshot().zoom*1.3);position()}),zoomOut=btn(zoom,'−',()=>{if(presenting||rollingTurn===s.turn)return;manualCamera=true;camera.zoomAt(camera.snapshot().zoom/1.3);position()});zoomIn.setAttribute('aria-label','지도 확대');zoomOut.setAttribute('aria-label','지도 축소');if(!s.mode.marina&&!s.mode.aerial)btn(zoom,'전체',()=>{if(!presenting&&rollingTurn!==s.turn)focusMap('all')});
  if(s.mode.marina||s.mode.aerial){info.classList.add('d-info-exp');nav=el('div','d-map-nav',info);for(const [id,label] of [['base','공룡원'],['marina','수로'],['aerial','산악'],['all','전체']])if(id==='all'||expansionPanels[id])navButtons.push([id,btn(nav,label,()=>{if(!presenting&&rollingTurn!==s.turn)focusMap(id)})]);if(s.mode.marina){btn(nav,'가로 화면',requestLandscape,'d-rotate');rotateHint=el('div','d-rotate-hint',info,'수로는 가로 화면에서 더 크게 볼 수 있어요.')}updateNav()}
  // Shared camera owns pointer taps, pans and pinches. Keyboard clicks retain the original buttons.
  board.setAttribute('aria-label','공룡원 지도: 터치하여 배치, 드래그 이동, 두 손가락 확대');
  board.addEventListener('click',e=>{if(e.detail>0&&world.contains(e.target)){e.preventDefault();e.stopPropagation()}},true);
  gestures=BoardSpace.bindGestures(board,camera,{enabled:()=>!dead&&!presenting&&!drag?.active&&rollingTurn!==s.turn,onManual:()=>{manualCamera=true},onChange:position,onTap:p=>{const r=board.getBoundingClientRect(),n=document.elementFromPoint(r.left+p.x,r.top+p.y)?.closest('[data-drop]');if(n&&world.contains(n))stageTarget(n.dataset.drop,n.dataset.slot===undefined?null:Number(n.dataset.slot));else{const marine=document.elementFromPoint(r.left+p.x,r.top+p.y)?.closest('.d-marina .d-pen');if(marine&&world.contains(marine)&&interactive()){invalidReason='수장룡은 강에 놓고, 조건에 맞는 공룡을 배치하면 수로를 이동해요.';selection()}}}});
  let previousTokens=null,previousShown=null;
  const mountToken=ctx.tokens?.mount||((n,o)=>mountTokenEngine(n,o));
  token=mountToken(root,{definitions:def,resolveArt:id=>artUrl(id),resolveAnchor:l=>anchors.get(l.anchorId)||root,artFlight:true,flightProfile:e=>e.kind==='gain'?{duration:300,arc:.1}:e.type==='pterodactyl'?{duration:520,arc:.32,spin:8,trail:'#9ee8d9'}:e.type==='plesiosaur'?{duration:400,arc:.07,trail:'#8bdeff'}:{duration:440,arc:.22,spin:0},afterLayout:()=>{riverLayout();layoutExpansionTokens()},adapters:{fx,numbers:ctx.numberMotion,input:{ownsPointer:true}},onIntent:e=>{if(e.kind==='activate')selectPiece(e.tokenId)}});
  dice=createDicePresenter({ctx,fx,height:'clamp(136px,30dvh,250px)',name:'배치 주사위',engine:'v4'});
  function needsRoll(){return !ctx.fast&&(guest||players[me]?.human)&&!dead&&!lost&&s.phase==='draft'&&s.roller===me&&!s.pending[me]&&rollSeen!==s.turn}
  function faceName(die=s.die){return core.faceNames[core.faces.indexOf(die)]||'—'}
   function faceExplain(die=s.die){return ({wood:'숲 구역에 배치',grass:'초원 구역에 배치',left:'왼쪽 구역에 배치',right:'오른쪽 구역에 배치',empty:'비어 있는 우리에 배치','no-trex':'티라노가 없는 우리에 배치'})[die]||''}
   function rollerName(i){return players[i]?.name||'플레이어 '+(i+1)}
   function closeRoll(){if(rollingTurn!==s.turn||rollResultTurn!==s.turn)return;clearTimeout(rollTimer);rollingTurn=-1;rollOverlay.hidden=true;rollClose.hidden=true;paint();schedule()}
   function beginRoll(){
    if(dead||lost||presenting||s.phase!=='draft'||rollSeen===s.turn)return;
    const turn=s.turn,side=seasonSide,roller=s.roller,die=s.die,specs=diceSpec(view);rollSeen=turn;autoRollTurn=-1;clearTimeout(rollTimer);
    const remember=()=>{lastPresentedRoll=faceName(die);lastPresentedRoller=roller;};
    if(ctx.fast||fx?.on===false||root.ownerDocument.hidden){remember();return;}
    rollingTurn=turn;rollResultTurn=-1;rollOverlay.hidden=false;rollHeading.textContent=rollerName(roller)+'의 배치 주사위 · '+(ctx.diceSpeed||1)+'×';rollResult.textContent='굴리는 중…';rollNote.textContent='주사위가 멈추면 이번 턴 배치 조건을 확인할 수 있어요.';rollClose.hidden=true;rollFallback.textContent='굴리는 중…';rollFallback.style.display='';
    const valid=()=>!dead&&!lost&&rollOverlay.isConnected&&rollingTurn===turn&&s.turn===turn&&seasonSide===side;
    const settled=()=>{if(!valid()||rollResultTurn===turn)return;clearTimeout(rollTimer);remember();rollResultTurn=turn;rollResult.textContent=lastPresentedRoll;rollNote.textContent=faceExplain(die)+(roller===me?' · 나는 이번 턴 제한 면제':' · 굴린 플레이어는 제한 면제');rollClose.hidden=false;if(!dice.active&&rollFallback.style.display!=='none')rollFallback.textContent=lastPresentedRoll;fallback.textContent=lastPresentedRoll;fx?.sfx?.('ui.confirm',{eventId:'draft:'+side+':'+turn+':roll-result'});fx?.buzz?.(12,{eventId:'draft:'+side+':'+turn+':roll-result'});if(root.ownerDocument.hidden){closeRoll();return;}rollTimer=setTimeout(closeRoll,Math.max(850,Math.min(1350,1050/(ctx.diceSpeed||1))));};
    requestAnimationFrame(()=>{if(!valid())return;const ok=dice.attach(rollFallback,specs,{key:'draft-'+side+'-'+turn,animate:true,label:'배치 주사위',allowLegacyFallback:true,notifyStatic:true,onSettled:settled});if(!ok)settled();});
    rollTimer=setTimeout(()=>{if(!valid())return;dice.cancel?.();rollTray.querySelector('.ba-dice-presenter')?.remove();rollFallback.style.display='';settled()},Math.max(4000,Math.min(7000,4500/(ctx.diceSpeed||1))));
   }
   function interactive(){return !dead&&!lost&&!waiting&&!presenting&&!panMode&&shown===me&&s.phase!=='done'&&!s.pending[me]&&!needsRoll()&&rollingTurn!==s.turn}
   function selectPiece(id,forcePlace=false){if(!interactive()||!view?.choices.some(a=>a.id===id))return;if(!forcePlace&&s.n===2&&target&&id!==selected&&targetChoices().some(a=>a.discard===id)){discardId=id;choice=null;invalidReason='';selection();return}selected=id;target=null;choice=null;discardId=null;invalidReason='';selection()}
  function stageTarget(area,slot){if(!interactive())return false;const reason=placementReason(view,me,selected,area,slot);if(reason){invalidReason=reason;selection();return false}target={area,slot};choice=null;discardId=null;invalidReason='';selection();return true}
  function targetChoices(){return !target||!selected?[]:view.choices.filter(a=>a.id===selected&&a.area===target.area&&(a.slot??null)===(target.slot??null))}
  function available(){const all=targetChoices();return all.some(a=>a.discard)?all.filter(a=>a.discard===discardId):all}
  function label(a){const parts=[];if(a.discard&&s.n!==2)parts.push('폐기 '+nameOf(a.discard));if(a.hatch)parts.push('부화 → '+(core.pens(s).find(x=>x[0]===a.hatch.area)?.[1]||'강')+(a.hatch.slot!=null?' '+(a.hatch.slot+1):''));if(a.moves?.length)parts.push('수장룡 '+a.moves.map(m=>m.id.split(':')[1]+'→'+core.marineScore(s.mode.marinaSide,m.to)+'점').join(', '));else if(s.mode.marina)parts.push('수로 이동 없음');return parts.join(' · ')||'선택한 구역에 배치'}
  function selection(){token.setSelection(selected?[selected]:[]);for(const [k,a] of areas){a.dataset.legal=String(!!selected&&view.choices.some(x=>x.id===selected&&x.area===k));a.dataset.chosen=String(target?.area===k);const o=outlines.get(k);if(o){o.dataset.legal=a.dataset.legal;o.dataset.chosen=a.dataset.chosen}}for(const z of world.querySelectorAll('[data-slot]')){z.dataset.legal=String(!!selected&&view.choices.some(a=>a.id===selected&&a.area===z.dataset.drop&&a.slot===Number(z.dataset.slot)));z.dataset.chosen=String(target?.area===z.dataset.drop&&target?.slot===Number(z.dataset.slot))}
   const all=targetChoices(),discards=[...new Set(all.map(a=>a.discard).filter(Boolean))];discardSelect.hidden=!discards.length;discardSelect.disabled=!interactive();discardSelect.replaceChildren();if(discards.length){const first=el('option','',discardSelect,'버릴 공룡 선택');first.value='';first.disabled=true;for(const id of discards){const o=el('option','',discardSelect,nameOf(id));o.value=id}if(discards.length===1)discardId=discards[0];if(!discards.includes(discardId))discardId=null;discardSelect.value=discardId||''}for(const slot of handSlots){const id=slot.querySelector('[data-token-id]')?.dataset.tokenId;slot.dataset.draftDiscard=String(!!discardId&&id===discardId);slot.dataset.draftPlace=String(!!selected&&id===selected);slot.dataset.canDiscard=String(!!id&&id!==selected&&discards.includes(id))}const opts=available();notice.textContent=invalidReason||'';notice.hidden=!invalidReason;variants.replaceChildren();let placeholder=el('option','',variants,opts.length>1?'세부 행동 선택':opts.length?'배치 준비 완료':discards.length?'버릴 공룡을 누르세요':selected?'배치할 우리 선택':'공룡 먼저 선택');placeholder.value='';placeholder.disabled=true;
   opts.forEach((a,i)=>{let o=el('option','',variants,label(a));o.value=String(i)});variants.title=opts.length===1?label(opts[0]):opts.length>1?'배치 세부 행동을 선택하세요':selected?'빛나는 우리를 선택하세요':'공룡을 선택하세요';if(opts.length===1)choice=0;variants.value=choice==null?'':String(choice);variants.disabled=opts.length<=1;confirm.disabled=!interactive()||choice==null||!opts[choice];reset.disabled=!selected&&!target;updateMapHighlights();
  }
  const dragStyle=el('style','',root);dragStyle.textContent='.g-drafto .d-drag-hover{outline:3px solid #f9e6a3!important;outline-offset:-3px}.g-drafto .d-hand .ba-drag-source{opacity:.4}';
  drag=BoardDrag.mount(hand,{selector:'[data-token-id]',enabled:interactive,revision:()=>[s.turn,s.phase,shown,panMode,!!s.pending[me]].join(':'),anchor:'center',touchLift:24,presentation:()=>({scale:1.08,tilt:0}),source:n=>({id:n.dataset.tokenId,label:n.getAttribute('aria-label')}),tap:t=>selectPiece(t.id),begin:t=>{dragReason='';selectPiece(t.id,true);return selected===t.id},target:p=>{const node=document.elementFromPoint(p.x,p.y)?.closest('[data-drop]');if(!node||!board.contains(node))return null;return {area:node.dataset.drop,slot:node.dataset.slot===undefined?null:Number(node.dataset.slot)}},targets:t=>[...new Map(view.choices.filter(x=>x.id===t.id).map(x=>[x.area+':'+(x.slot??''),{area:x.area,slot:x.slot??null}])).values()],key:a=>a.area+':'+(a.slot??''),autoPan:(t,p,dt)=>{if(camera.snapshot().zoom<=1.05)return;const r=board.getBoundingClientRect(),x=p.x-r.left,y=p.y-r.top;if(x<0||y<0||x>r.width||y>r.height)return;const v=BoardSpace.edgeVelocity({x,y},r.width,r.height,30,270);if(v.x||v.y){manualCamera=true;camera.pan(v.x*dt,v.y*dt);position()}},validate:(t,a)=>{if(!interactive()||selected!==t.id||!a)return false;const reason=placementReason(view,me,t.id,a.area,a.slot);return {ok:!reason,reason}},preview:(t,a,v)=>{if(a){dragReason=v.ok?'':v.reason;notice.textContent=dragReason;notice.hidden=!dragReason}for(const n of board.querySelectorAll('[data-drop]')){const slot=n.dataset.slot===undefined?null:Number(n.dataset.slot);n.classList.toggle('d-drag-hover',!!a&&n.dataset.drop===a.area&&slot===a.slot&&v.ok);}},commit:(t,a)=>selected===t.id&&stageTarget(a.area,a.slot),end:(t,res)=>{if(!res.ok&&selected===t.id&&interactive()){target=null;choice=null;discardId=null;invalidReason=dragReason||(!['stale','destroy','cancel','tap'].includes(res.reason)?res.reason:'');selection()}dragReason=''}});
  function announce(seat,key,eventId){if(guest)return false;const line=ctx.dialogue?.say?ctx.dialogue.say(seat,key,{eventId}):ctx.say?.(seat,key==='draft-finish'?'win':'good');if(!line)return false;if(host)net.note('draft-say',{seat,text:line});return showSpeech(seat,line)}
  function departureFlights(previous,next,changed){
   if(!changed||ctx.fast||!fx?.on||!fx.fly||previousShown!==me||shown!==me||previous?.phase!=='draft'||next.turn!==previous.turn+1||root.ownerDocument.hidden||root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return [];
   const placed=next.events.find(e=>e.seat===me)?.id;if(!placed)return [];
   const own=pendingDraft?.turn===previous.turn&&pendingDraft.id===placed?pendingDraft:null;
   // Only animate previously visible own-hand identities. Do not infer unknown discarded identities after a reconnect.
   if(s.n===2&&!own?.discard)return [];
   const discard=own?.discard,remaining=previous.hand.filter(id=>id!==placed&&id!==discard);
   const jobs=[];for(const [i,id] of previous.hand.entries()){if(id!==discard&&!remaining.includes(id))continue;const node=handSlots[i]?.querySelector('[data-token-id]');if(node?.dataset.tokenId!==id)continue;const box=node.getBoundingClientRect();if(box.width<=0||box.height<=0)continue;jobs.push({id,box,discard:id===discard})}return jobs;
  }
  function playDepartures(jobs){
   if(!jobs.length||!fx?.fly)return Promise.resolve();const nextSeat=(me+1)%s.n;const limit=fx.level===1?3:7;const ordered=jobs.slice().sort((a,b)=>Number(b.discard)-Number(a.discard)),pending=[];
   for(const j of ordered.slice(0,limit)){const type=core.sp(j.id),d=def.find(x=>x.type===type),to=j.discard?discardMark:heads[nextSeat]?.h?.querySelector('.d-av')||heads[nextSeat]?.h;if(!d||!to?.isConnected)continue;const dest=to.getBoundingClientRect();if(!dest.width||!dest.height)continue;
    const ghost=el('div','d-draft-flight',null);ghost.setAttribute('aria-hidden','true');const url=artUrl(type);if(url){const im=el('img','',ghost);im.alt='';im.src=url;im.addEventListener('error',()=>{im.remove();ghost.textContent=d.fallback.glyph;ghost.style.background=d.fallback.color},{once:true})}else{ghost.textContent=d.fallback.glyph;ghost.style.background=d.fallback.color}const size=Math.max(16,Math.min(38,j.box.width,j.box.height));Object.assign(ghost.style,{width:size+'px',height:size+'px',display:'grid',placeItems:'center'});if(ghost.firstElementChild)Object.assign(ghost.firstElementChild.style,{width:'100%',height:'100%',objectFit:'contain'});try{pending.push(Promise.resolve(fx.fly({from:j.box,to:dest,node:ghost,size:{w:size,h:size},dur:j.discard?300:380,arc:.08,spin:0,scale:.5,fade:true,hide:false,trail:false,land:false})).catch(()=>{}))}catch{}
   }
  fx?.sfx?.('card.slide',{gain:.65,eventId:'draft:'+seasonSide+':'+s.turn+':depart'});return Promise.allSettled(pending);
   }
  function render(){
   if(seasonSide!==s.mode.side){rebuildSeason();return}
   if(presenting&&s.turn===lastTurn&&shown===previousShown&&!lost)return;
   if((presenting&&s.turn!==lastTurn)||lost)stopPresentation();
   const previous=view;
   view=guest?s:core.viewFor(s,me);
   if(shown!==me){selected=null;target=null;choice=null;discardId=null;invalidReason=''}
   drag.refresh();
   if(s.turn!==lastTurn){selected=null;target=null;choice=null;discardId=null;invalidReason='';drag.refresh();if(rollingTurn!==s.turn){clearTimeout(rollTimer);rollingTurn=-1;rollResultTurn=-1;dice.cancel?.();rollOverlay.hidden=true}}
   const changed=lastTurn>=0&&s.turn!==lastTurn,first=lastTurn<0;lastTurn=s.turn;
   const contiguous=changed&&previous&&view.turn===previous.turn+1&&previous.mode.side===view.mode.side;
   if(s.phase==='draft'&&!lost&&rollSeen!==s.turn&&!needsRoll()){if(!view.ready[me]&&(contiguous||autoRollTurn===s.turn||first&&(seasonChange||s.turn===0&&!ctx.resumeState)))autoRollTurn=s.turn;else{rollSeen=s.turn;lastPresentedRoll=faceName();lastPresentedRoller=s.roller;}}
   const animateTurn=!!(contiguous&&!ctx.fast&&!lost&&fx?.on&&previousShown===shown&&!root.ownerDocument.hidden);
   if(animateTurn){presenting=true;transition?.abort();transition=new AbortController();}root.dataset.presenting=String(presenting||rollingTurn===s.turn);for(const b of [...zoom.querySelectorAll('button'),...navButtons.map(x=>x[1]),...(nav?.querySelectorAll('.d-rotate')||[])])b.disabled=presenting||rollingTurn===s.turn;mini.disabled=presenting||rollingTurn===s.turn;
   const updateScores=()=>{for(let i=0;i<s.n;i++){const h=heads[i];if(ctx.numberMotion?.bind)ctx.numberMotion.bind(h.sc,'draft-score-'+seasonSide+'-'+i,view.scores[i].total,{tier:i===me?'hero':'standard',popup:false,size:16,animate:!ctx.fast&&!!fx?.on&&!!contiguous});else h.sc.textContent=String(view.scores[i].total);}if(scoreDlg.open)drawScore()};
   for(let i=0;i<s.n;i++){const h=heads[i];h.h.dataset.active=String(shown===i);h.ready.textContent=view.ready[i]?'확정':i===view.roller?'주사위':'선택 중'}
   if(!animateTurn)updateScores();
   const p=view.parks[shown];if(s.mode.aerial){for(const [k,node] of areas){if(!k.startsWith('m:'))continue;const [,r,c]=k.split(':'),ef=core.effect(s,k,shown);if(ef==='egg0'||ef==='egg1'){const egg=p.eggs[Number(ef.slice(-1))];node.querySelector('.d-label').textContent='산 '+(Number(r)+1)+' · '+(egg?.startsWith('species:')?'알 '+core.names[core.types.indexOf(egg.slice(8))]:egg?'알 '+nameOf(egg):'부화 완료')}else node.querySelector('.d-label').textContent='산 '+(Number(r)+1)+' · '+effectLabel(ef)}}
   if(s.mode.marina)for(const [from,to,req] of core.marinaEdgesFor(s,shown)){const a=areas.get('marine:'+to);if(a){a.title='필요: '+[req].flat().map(t=>core.names[core.types.indexOf(t)]).join(' 또는 ');a.querySelector('.d-require').textContent=[req].flat().map(shortName).join('/');paintBridge(to,req);}}
   const departures=departureFlights(previous,view,changed);const nextTokens=tokenSnapshot(view,me,shown,++rev,interactive());
   const moves=contiguous&&!ctx.fast?draftTokenEvents(previousTokens,nextTokens,{before:previous,after:view,seat:me,previousSeat:previousShown,shown}):[];
   const incoming=new Set(nextTokens.tokens.filter(t=>t.location.anchorId.startsWith('hand:')).map(t=>t.id));
   const phaseMap=new Map(),origins=new Map(),source=heads[(me+s.n-1)%s.n]?.h?.querySelector('.d-av')?.getBoundingClientRect();
   for(const e of moves)if(e.kind==='gain'&&incoming.has(e.to)){phaseMap.set(e.id,1);if(source&&view.round===previous?.round)origins.set(e.id,source);}
   const epoch=++presentationEpoch,turn=s.turn,signal=transition?.signal,valid=()=>!dead&&!lost&&epoch===presentationEpoch&&turn===s.turn&&seasonSide===s.mode.side&&!signal?.aborted;
   const pause=ms=>new Promise(resolve=>{if(signal?.aborted||root.ownerDocument.hidden)return resolve();const finish=()=>{clearTimeout(id);signal?.removeEventListener('abort',finish);resolve()};const id=setTimeout(finish,ms);signal?.addEventListener('abort',finish,{once:true})});
   let impactDone=false,impactJobs=Promise.resolve();
   const impact=()=>{if(impactDone||!valid())return impactJobs;impactDone=true;updateScores();if(!ctx.fast&&contiguous){const effects=draftEffects(previous,view,shown);const visible=n=>{if(!n?.isConnected||!n.getClientRects().length)return false;const r=n.getBoundingClientRect(),b=board.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom};const locate=key=>{const node=anchors.get(key)||areas.get(key);return visible(node)?node:heads[shown]?.h};const jobs=[playDraftEffects(fx,effects,locate,heads[shown]?.sc,{eventId:'draft:'+seasonSide+':'+view.turn+':'+shown,roundBanner:false})];if(fx?.on){for(let i=0;i<s.n;i++){if(i===shown)continue;const delta=view.scores[i].total-previous.scores[i].total;if(delta)jobs.push(fx.float(heads[i].sc,(delta>0?'+':'')+delta,{size:19,dur:700,eventId:'draft:'+seasonSide+':'+view.turn+':'+i,subject:'score'}));}}impactJobs=Promise.allSettled(jobs);}return impactJobs;};
   let departed=false;async function depart(){if(departed||!valid())return;departed=true;if(animateTurn){impact();await pause(120);if(valid())await playDepartures(departures);}else if(!ctx.fast&&previous?.phase==='draft'&&previous.hand.length>1)fx?.sfx?.('card.slide',{gain:.55,eventId:'draft:'+seasonSide+':'+turn+':depart'});}
   const tokenResult=token.setView(nextTokens,{animate:moves.length>0,events:moves,origins,effectPhases:phaseMap,beforePhase:async phase=>{if(phase!==1)return;await depart();if(valid())fx?.sfx?.('card.draw',{gain:.65,eventId:'draft:'+seasonSide+':'+turn+':receive'});}});previousTokens=nextTokens;previousShown=shown;
   if(!animateTurn){impact();if(contiguous&&view.phase==='draft'&&view.round>previous.round&&!ctx.fast)fx?.sfx?.('round.end',{eventId:'draft:'+seasonSide+':'+turn+':round'});}
   const fi=core.faces.indexOf(s.die);rollButton.hidden=!needsRoll()||presenting||rollingTurn===s.turn;confirm.hidden=!rollButton.hidden;actions.dataset.mode=rollButton.hidden?'place':'roll';rollButton.disabled=presenting||lost;fallback.textContent=rollingTurn===s.turn&&rollResultTurn!==s.turn?'굴리는 중':presenting||autoRollTurn===s.turn?(lastPresentedRoll||'대기'):needsRoll()?'굴리기 대기':faceName();fallback.title=lastPresentedRoller>=0?rollerName(lastPresentedRoller)+' · '+lastPresentedRoll:'';
   turnStatus.textContent=lost?'연결 끊김 · 재접속을 이용하세요':waiting?'선택 전송 중…':(s.series?(s.mode.side==='summer'?'연전 · 여름 / ':'연전 · 겨울 / '):'')+(s.phase==='done'?'최종 정산':s.phase==='quarantine'?'격리 공룡을 이동하세요':'라운드 '+(s.round+1)+' · '+(s.step+1)+'번째 배치 · '+(shown!==me?'상대 공룡원':s.pending[me]?'다른 플레이어 선택 대기':needsRoll()?'내 차례 · 주사위를 굴리세요':rollingTurn===s.turn?'주사위 굴리는 중':(me===s.roller||s.parks[me].free)?'이번 턴 주사위 제한 없음':core.faceNames[fi]+' 제한'));
   const nextSeat=(me+1)%s.n,prevSeat=(me+s.n-1)%s.n,otherName=i=>players[i]?.name||'플레이어 '+(i+1);
   if(s.phase!=='draft')flowStatus.textContent='';else if(changed&&previous?.phase==='draft'){const dealt=view.round>previous.round,remaining=Math.max(0,previous.hand.length-(s.n===2?2:1));flowStatus.textContent=dealt?'새 라운드 · 공룡 '+view.hand.length+'마리 받음':remaining?'남은 '+remaining+'마리 → '+otherName(nextSeat)+' · '+otherName(prevSeat)+'에게서 '+view.hand.length+'마리 받음':'공룡 선택 완료';}else if(first)flowStatus.textContent='공룡 '+view.hand.length+'마리 · '+(s.n===2?'1마리 배치 + 1마리 폐기':'1마리 배치 후 남은 공룡 전달');
   if(!changed&&!first&&view.ready[me])flowStatus.textContent='배치'+(s.n===2?'·폐기':'')+' 선택 완료 · 다른 플레이어 대기';
   if(changed){const dropped=pendingDraft?.turn===previous?.turn&&view.events.some(e=>e.seat===me&&e.id===pendingDraft.id)?pendingDraft.discard:null;if(dropped){discardMark.textContent='폐기 · '+nameOf(dropped);discardMark.title=nameOf(dropped)+' 폐기 완료'}pendingDraft=null}else if(pendingDraft&&!waiting&&!view.ready[me])pendingDraft=null;
   if(contiguous){const event=view.events.filter(e=>e.seat!==me).sort((a,b)=>Number(!!(b.hatch||b.moves||b.pair))-Number(!!(a.hatch||a.moves||a.pair)))[0];if(event){const eventKey=event.hatch?'draft-hatch':event.moves>0?'draft-marine':event.area==='river'?'draft-river':event.pair?'draft-pair':'draft-place';announce(event.seat,eventKey,'draft:'+s.turn+':'+event.seat)}}
   selection();
   if(animateTurn){
     turnStatus.textContent='공룡 배치 및 전달 중…';
     Promise.resolve(tokenResult?.motionDone).catch(()=>{}).then(async()=>{if(!valid())return;const landed=impact();await depart();await landed;if(!valid())return;if(view.phase==='draft'&&view.round>previous.round)await fx?.play?.('roundEnd',{text:'라운드 '+(view.round+1),sub:'새로운 공룡을 받았어요',color:'#d7edb0',eventId:'draft:'+seasonSide+':'+turn+':round'});if(valid())await pause(100);}).catch(()=>{}).finally(()=>{if(!valid())return;presenting=false;transition=null;paint();schedule();});
   }else if(!presenting&&autoRollTurn===s.turn&&!needsRoll()&&!lost&&rollingTurn!==s.turn){beginRoll();rollButton.hidden=true;confirm.hidden=false;actions.dataset.mode='place';fallback.textContent=rollingTurn===s.turn?'굴리는 중':faceName();root.dataset.presenting=String(rollingTurn===s.turn);selection();}

  }
  function commit(){const a=available()[choice];if(!a||!interactive())return;const record={turn:s.turn,id:a.id,discard:a.discard||null};invalidReason='';discardId=null;if(guest){const index=view.choices.indexOf(a);if(index<0)return;waiting=true;pendingDraft=record;if(!net.move({turn:s.turn,choice:index})){waiting=false;pendingDraft=null}selected=null;target=null;choice=null;paint();return}if(core.submit(s,me,a,s.turn)){pendingDraft=record;selected=null;target=null;choice=null;paint();save();schedule()}}
  function save(){if(guest)return;if(host){publisher.update(s);return}if(!isOver(s))ctx.autosave?.(JSON.parse(JSON.stringify(s)))}
  function schedule(){clearTimeout(timer);if(dead||lost||presenting)return;if(isOver(s)){if(guest&&!guestEnd)return;if(!finished){finished=true;const finalResult=guest?guestEnd:result(s),end=finalResult.detail||core.result(s),speaker=end.winners.find(i=>i!==me),said=speaker!==undefined&&announce(speaker,'draft-finish','draft:finish:'+s.turn),won=end.winners.includes(me);if(!ctx.fast){const winner=won?me:end.winners[0];if(won)fx?.play?.('win',{el:heads[winner]?.h,text:'최고의 공룡원!',sub:end.scores[winner].total+'점',eventId:'draft:win:'+seasonSide+':'+s.turn});else{fx?.banner?.('공룡원 완성',{sub:(players[winner]?.name||'우승자')+' · '+end.scores[winner].total+'점',color:'#e8d5a4',hold:750});fx?.sfx?.('round.end');fx?.burst?.(heads[winner]?.h,{kind:'star',color:'#ffe5a0',n:12,spread:45})}}const hold=!ctx.fast&&fx?.on?Math.max(said?2200:850,1500/(fx.speed||1)):said?2200:850;finishTimer=setTimeout(()=>{if(!dead)ctx.finish?.(finalResult)},ctx.delay?.(hold)??hold)}return}if(guest||needsRoll()||rollingTurn===s.turn)return;const turn=s.turn;timer=setTimeout(()=>{if(dead||s.turn!==turn)return;for(let i=0;i<s.n;i++){if(i===me&&players[i]?.human||remote(i)||s.pending[i])continue;const v=core.viewFor(s,i),a=ai.choose(v,i,s.difficulty||'normal',players[i]?.traits||{});if(a)core.submit(s,i,a,turn);if(s.turn!==turn)break}paint();save();if(s.turn!==turn)schedule()},ctx.delay?.(420)??420)}
  const onHidden=()=>{if(!root.ownerDocument.hidden||dead)return;const rolled=rollSeen===s.turn;stopPresentation();autoRollTurn=-1;if(rolled||!needsRoll()){rollSeen=s.turn;lastPresentedRoll=faceName();lastPresentedRoller=s.roller;}paint();schedule();};
  root.ownerDocument.addEventListener('visibilitychange',onHidden);detachPresentation=()=>root.ownerDocument.removeEventListener('visibilitychange',onHidden);
  const seasonIntro=seasonChange&&!ctx.fast&&fx?.on;presenting=!!seasonIntro;
  paint=render;syncState=save;wake=schedule;paint();save();schedule();
  if(seasonIntro){const side=seasonSide,turn=s.turn;Promise.resolve(fx.play('roundEnd',{text:'겨울 공룡원',sub:'여름 점수 합산 · 후반전',color:'#bde8ff',eventId:'draft:season:'+side+':'+turn})).catch(()=>{}).then(()=>{if(dead||lost||s.mode.side!==side||s.turn!==turn||!presenting)return;presenting=false;paint();schedule()});}
  // Portrait-aware: old 1:1 images and missing art keep the original grid fallback.
  const checkArt=(id,ratio,fn,panel)=>{const url=artUrl(id);if(!url)return;const im=new Image();const clear=()=>{if(dead||!panel?.isConnected||panel.dataset.artId!==id)return;panel.style.removeProperty('background-image');panel.classList.remove('d-has-art');delete panel.dataset.artId;};im.onload=()=>{if(dead||!panel?.isConnected)return;const r=im.naturalWidth/im.naturalHeight;if(im.naturalWidth>100&&Math.abs(r-ratio)<.045){fn();return;}if(im.naturalWidth<=100||Math.abs(r-1)>=.045)clear();};im.onerror=clear;im.src=url};
  checkArt('board-'+seasonSide,1,enablePortrait,base);
  if(s.mode.marina)checkArt('marina-'+s.mode.marinaSide,2,()=>enableExpansion('marina',expansionPanels.marina,MARINA_MAP[s.mode.marinaSide],'2/1'),expansionPanels.marina);
  if(s.mode.aerial)checkArt('aerial-'+s.mode.aerialSide,2,()=>enableExpansion('aerial',expansionPanels.aerial,AERIAL_MAP[s.mode.aerialSide],'2/1'),expansionPanels.aerial);
 }
 function paint(){}
 function clearSeason(){const score=root.querySelector('.d-score-dialog');if(score?.open)score.close();if(rotationOwned){try{screen.orientation?.unlock?.()}catch{}rotationOwned=false}if(ownedFullscreen&&document.fullscreenElement===root){ownedFullscreen=false;document.exitFullscreen?.().catch(()=>{})}clearTimeout(timer);clearTimeout(speechTimer);clearTimeout(finishTimer);clearTimeout(rollTimer);detachPresentation();cancelPresentation();ro?.disconnect();gestures?.destroy();drag?.destroy();token?.destroy();dice?.destroy();fx?.releaseScope?.();fx=null;}
 function rebuildSeason(){clearSeason();for(const n of [...root.children])if(n!==style)n.remove();heads=[];areas=new Map();anchors=new Map();handSlots=[];panMode=false;selected=null;target=null;choice=null;shown=me;lastTurn=-1;finished=false;view=null;start({seasonChange:true});}
 return {destroy(){dead=true;for(const off of offs)off?.();clearSeason();window.removeEventListener('resize',resize);vv?.removeEventListener('resize',resize);root.remove()}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor};
