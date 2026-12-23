// Release scope: base game A/B, solo and base nature spirits only.
// Pulse / Crescendo: not implemented; original expansion card patterns and scores could not all be acquired/verified. See PR #487, expansion groundwork at d8fa2b202ec6af80ee403003aa38033af81a775c.
import {CARDS,COLORS} from './harmonies-data.mjs';
import {CELLS,score,scoreDetails,newGame,legalMoves,applyMove,currentSeat,isOver,result} from './harmonies-rules.mjs';
import {botChoose} from './harmonies-ai.mjs';
import {BoardSpace} from '../../sdk/core/board-space.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import {createCardKit} from '../../sdk/src/card-kit.js';

export const meta={id:'harmonies',name:'하모니즈',version:'0.1.0',compatVersion:1,players:{min:1,max:4},minutes:30,autosave:{schema:1},net:{guests:1,multiGuests:3}};
export {newGame,legalMoves,applyMove,currentSeat,isOver,result,botChoose};
const clone=s=>JSON.parse(JSON.stringify(s));
const same=(a,b)=>!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
export function viewFor(s,seat){
 if(s.setup)return {setup:true,n:s.n,humanSeat:seat};
 const v=clone(s);v.humanSeat=seat;v.bag=v.bag.map(()=>null);v.deck=v.deck.map(()=>null);
 for(const p of v.players)if(p.seat!==seat)p.spiritOffer=p.spiritOffer.map(()=>null);
 return v;
}
export function remoteMoveOK(s,seat,m){return !!s&&!s.setup&&!s.over&&currentSeat(s)===seat&&legalMoves(s).some(x=>same(x,m));}

const names=['악어','가오리','하마','수달','개구리','오리','홍학','도마뱀','생쥐','공작','다람쥐','고슴도치','벌','곰','토끼','큰부리새','개','코알라','늑대','물총새','펭귄','박쥐','사막여우','북극곰','독수리','미어캣','까마귀','라마','왜가리','너구리','무당벌레','흑표범','사자 정령','나비 정령','사슴 정령','올빼미 정령','큰까마귀 정령','황새 정령','숫양 정령','마멋 정령','잠자리 정령','거북 정령'];
const icons=['🐊','🐟','🦛','🦦','🐸','🦆','🦩','🦎','🐭','🦚','🐿️','🦔','🐝','🐻','🐇','🐦','🐕','🐨','🐺','🐦','🐧','🦇','🦊','🐻‍❄️','🦅','🦫','🐦‍⬛','🦙','🐦','🦝','🐞','🐈‍⬛','🦁','🦋','🦌','🦉','🐦‍⬛','🐦','🐏','🦫','🪰','🐢'];
const colors=['#b9ae8b','#4698ca','#92999d','#9b613c','#5a9e50','#e5bf48','#b85448'];
const labels=['기초','물','산','나무 줄기','나뭇잎','들판','건물'];
const spiritHints=['들판 무리 1~2칸 2점, 3칸 이상 10점','들판 무리마다 5점','높이 2~3 나무당 4점','높이 1~2 나무 3점, 높이 3 나무 1점','건물 무리마다 4점','건물 2개 이상 무리마다 6점','높이 2~3 산당 4점','높이 1~2 산 3점, 높이 3 산 1점','물 2칸 이상 무리마다 7점','물 한 칸당 2점'];
const scoreNames={trees:'나무',mountains:'산',fields:'들판',buildings:'건물',water:'물',animals:'동물',spirits:'정령'};
const xy=([q,r])=>[q*66,(r+q/2)*76];
const CSS=`
.g-harmonies{box-sizing:border-box;position:relative;isolation:isolate;display:flex;flex-direction:column;width:100%;height:calc(100dvh - 12px);min-height:400px;overflow:hidden;padding:6px max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));color:#f5f0dc;background:var(--hm-bg,#253f35) center/cover;font:14px/1.25 var(--fk,system-ui)}
.g-harmonies *{box-sizing:border-box}.g-harmonies [hidden]{display:none!important}
.g-harmonies button{font:inherit;color:inherit;cursor:pointer;min-height:36px;border:0;border-radius:8px;background:#eaf0dc1b;padding:4px 7px;touch-action:manipulation}
.g-harmonies button:disabled{opacity:.36;cursor:default}.g-harmonies button:focus-visible{outline:2px solid #f7d782}
.g-harmonies .hm-layout{display:grid;grid-template-rows:auto auto minmax(130px,1fr) auto auto;gap:5px;flex:1;min-height:0}
.g-harmonies .hm-head{display:flex;align-items:center;gap:4px;padding-right:36px;min-width:0}
.g-harmonies .hm-seats{display:flex;flex:1;gap:4px;min-width:0}.g-harmonies .hm-seat{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:3px;padding:4px;overflow:hidden}.g-harmonies .hm-seat span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.g-harmonies .hm-seat[data-active=true]{background:#d9b86f44}.g-harmonies .hm-seat[data-watch=true]{box-shadow:inset 0 -2px #e6d28b}
.g-harmonies .hm-cards{display:flex;gap:5px;min-width:0;overflow-x:auto;align-items:stretch;scrollbar-width:none;padding:2px}.g-harmonies .hm-cards::-webkit-scrollbar{display:none}
.g-harmonies .hm-card{flex:0 0 clamp(56px,15.5vw,90px);padding:0;background:transparent;position:relative;display:flex;flex-direction:column;align-items:stretch;gap:2px}.g-harmonies .hm-card[data-sel=true]{outline:2px solid #f2d487;outline-offset:-1px}.g-harmonies .hm-card .ba-card{width:100%;aspect-ratio:5/7;position:relative;border-radius:6px;overflow:hidden}.g-harmonies .hm-card .ba-card-body{position:absolute;inset:0}.g-harmonies .hm-face{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(#f4edda,#d3dbb6);color:#23372c;padding:3px;border-radius:5px;overflow:hidden}.g-harmonies .hm-animal{font-size:clamp(17px,4vw,27px);text-align:center;line-height:1.1}.g-harmonies .hm-name{font-size:clamp(9px,2vw,12px);font-weight:bold;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g-harmonies .hm-track{font-size:9px;text-align:center;white-space:nowrap}.g-harmonies .hm-action{font-size:11px;min-height:26px;padding:2px}
.g-harmonies .hm-pattern{position:relative;flex:1;min-height:22px;overflow:hidden}.g-harmonies .hm-mini{position:absolute;width:21%;aspect-ratio:1;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;gap:1px;flex-direction:column-reverse}.g-harmonies .hm-mini i{display:block;width:80%;height:5px;border-radius:50%;box-shadow:0 1px 1px #0005}.g-harmonies .hm-mini[data-target=true]{outline:2px solid #ee8538;border-radius:50%}
.g-harmonies .hm-board{position:relative;overflow:hidden;min-height:0;touch-action:none;background:#ffffff08;border-radius:12px}.g-harmonies .hm-world{position:absolute;width:0;height:0;transform-origin:0 0}.g-harmonies .hm-cell{position:absolute;width:85px;height:76px;transform:translate(-50%,-50%);padding:0;background:transparent;touch-action:none}.g-harmonies .hm-hex{position:absolute;inset:2px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:#c4c4a42b;pointer-events:none}.g-harmonies .hm-cell[data-legal=true] .hm-hex{background:#e9d99e66}.g-harmonies .hm-cell[data-locked=true] .hm-hex{background:#bacb9f2e}.g-harmonies .hm-cell.hm-hover .hm-hex{background:#f6ce7bba}
.g-harmonies .hm-anchor{position:absolute;width:49px;height:49px;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;display:grid;place-items:center}.g-harmonies .hm-anchor[data-cube=true]{width:24px;height:24px}.g-harmonies .hm-fallback-token{width:39px;height:29px;border-radius:50%;box-shadow:0 5px 0 #0004,inset 0 2px 2px #fff4;display:grid;place-items:center;font-size:12px}.g-harmonies .hm-anchor[data-cube=true] .hm-fallback-token{width:23px;height:23px;border-radius:4px;box-shadow:0 3px 0 #0006}
.g-harmonies .hm-board-tools{position:absolute;bottom:4px;right:4px;display:flex;gap:4px}.g-harmonies .hm-board-tools button{background:#193229c9;min-width:38px}.g-harmonies .hm-board-label{position:absolute;top:5px;left:8px;pointer-events:none;font-size:12px;background:#19322999;border-radius:6px;padding:4px}
.g-harmonies .hm-bottom{display:flex;flex-direction:column;gap:3px}.g-harmonies .hm-market,.g-harmonies .hm-pending{display:flex;gap:4px;justify-content:center;align-items:center}.g-harmonies .hm-group{display:flex;gap:2px;align-items:center;justify-content:center;flex:1;min-width:0;background:#e9f1d518;padding:4px;min-height:40px}.g-harmonies .hm-token{display:inline-grid;place-items:center;width:clamp(17px,5vw,26px);height:clamp(17px,5vw,26px);border-radius:50%;box-shadow:inset 0 2px 2px #fff5,0 3px 0 #0005;color:#fff;font-size:10px;text-shadow:0 1px 1px #000;flex:none}.g-harmonies .hm-pick{min-height:42px;min-width:44px}.g-harmonies .hm-pick[data-sel=true]{outline:2px solid #f3dc91}
.g-harmonies .hm-actions{display:flex;gap:4px;align-items:center;min-width:0}.g-harmonies .hm-status{flex:1;font-size:12px}.g-harmonies .hm-end{background:#a9be7d!important;color:#203520!important;min-height:44px;font-weight:bold!important}
.g-harmonies .hm-overlay{position:absolute;inset:0;display:grid;place-items:center;z-index:20;background:#0d211ac2;padding:10px}.g-harmonies .hm-dialog{width:min(420px,100%);max-height:94%;overflow:auto;padding:16px;border-radius:14px;background:#29483a;box-shadow:0 12px 40px #0006;display:grid;gap:8px}.g-harmonies .hm-dialog h3{margin:0}.g-harmonies .hm-detail-row{display:flex;justify-content:space-between;gap:12px;padding:3px}.g-harmonies .hm-large{width:160px;margin:auto}.g-harmonies .hm-large .ba-card{width:160px;aspect-ratio:5/7;position:relative}.g-harmonies .hm-large .hm-name{font-size:15px}.g-harmonies .hm-large .hm-track{font-size:13px}.g-harmonies .hm-large .hm-mini i{height:9px}.g-harmonies .hm-large .hm-animal{font-size:48px}
.g-harmonies .hm-setup{margin:auto;width:min(350px,94%);display:grid;gap:12px;padding:16px;background:#eaf0dc13;border-radius:12px}.g-harmonies .hm-speech{position:absolute;z-index:12;top:45px;left:12px;right:12px;margin:auto;width:max-content;max-width:85%;padding:7px 12px;border-radius:9px;background:#182b22ed;pointer-events:none;font-size:12px}
@media(orientation:landscape) and (min-width:680px){.g-harmonies .hm-layout{grid-template-columns:minmax(140px,1fr) minmax(260px,2.5fr) minmax(140px,1fr);grid-template-rows:auto minmax(0,1fr) auto}.g-harmonies .hm-head{grid-column:1/-1}.g-harmonies .hm-market-cards{grid-column:1;grid-row:2}.g-harmonies .hm-board{grid-column:2;grid-row:2}.g-harmonies .hm-held{grid-column:3;grid-row:2}.g-harmonies .hm-bottom{grid-column:1/-1;grid-row:3}.g-harmonies .hm-cards{align-content:start;align-items:start;flex-wrap:wrap;overflow:auto}.g-harmonies .hm-card{flex:0 0 clamp(60px,7vw,100px)}}

/* Responsive presentation only; preserve card IDs, patterns, rules and storage. */
.g-harmonies{background-image:linear-gradient(#152d2566,#152d2580),var(--hm-bg,none);background-color:#253f35;background-position:center;background-size:cover}
.g-harmonies .hm-head{background:#18382de8;border:1px solid #d7d8b83b;border-radius:10px;padding:3px 38px 3px 4px}
.g-harmonies .hm-seat{color:#fff9e9}.g-harmonies .hm-seat span{font-size:12px}.g-harmonies .hm-seat b{white-space:nowrap}
.g-harmonies .hm-board{background:#18342d99;border:1px solid #e3ebcf42}
.g-harmonies .hm-cell{min-height:0;border:0;border-radius:0;background:none}
.g-harmonies .hm-hex{background:#e7e2b4a3;inset:2px;box-shadow:none}
.g-harmonies .hm-cell[data-legal=true] .hm-hex{background:#fce3a0}
.g-harmonies .hm-cell[data-locked=true] .hm-hex{background:#aab78e}
.g-harmonies .hm-board-label{background:#173329ec;color:#fff7df}
.g-harmonies .hm-bottom{background:#19382dec;border:1px solid #d9e7cc33;border-radius:10px;padding:5px;gap:4px}
.g-harmonies .hm-group{background:#dfeacd20;gap:2px;border:1px solid #e1edce22;min-height:44px}
.g-harmonies .hm-token{background:none!important;box-shadow:none;text-shadow:none;width:clamp(17px,5vw,28px);height:clamp(17px,5vw,28px);overflow:visible}
.g-harmonies .hm-token[data-fallback=true]{background:var(--token-color)!important;box-shadow:inset 0 2px 2px #fff5,0 2px 0 #0006;text-shadow:0 1px 1px #000}
.g-harmonies .hm-token img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 1px 1px #0005)}
.g-harmonies .hm-card .ba-card,.g-harmonies .hm-large .ba-card{container-type:inline-size;aspect-ratio:5/7;border-radius:7px;overflow:hidden;box-shadow:0 2px 6px #10261b8c}
.g-harmonies .hm-card .ba-card-body,.g-harmonies .hm-large .ba-card-body{position:absolute;inset:0}
.g-harmonies .hm-face{inset:0;display:grid;grid-template-rows:49% 10% 32% 9%;padding:0;border:1px solid #d8ccab;border-radius:6px;gap:0;background:#f6f1dc;color:#213b2d}
.g-harmonies .hm-animal{min-height:0;overflow:hidden;display:grid;place-items:center;background:#d7e1c7;position:relative}
.g-harmonies .hm-animal img{display:block;width:100%;height:100%;min-height:0;object-fit:cover;object-position:center 48%}
.g-harmonies .hm-name,.g-harmonies .hm-large .hm-name{font-weight:800;display:grid;place-items:center;font-size:clamp(8px,12cqw,20px);line-height:1.08;padding:0 2px;background:#e9ead2;min-width:0}
.g-harmonies .hm-pattern{min-height:0;display:grid;place-items:center;padding:1px 4px;overflow:hidden}
.g-harmonies .hm-pattern svg{width:100%;height:100%;display:block;overflow:visible}
.g-harmonies .hm-track,.g-harmonies .hm-large .hm-track{display:flex;align-items:center;justify-content:center;gap:2px;padding:0 3px 2px;white-space:nowrap;font-size:clamp(8px,11cqw,17px);font-weight:800;line-height:1}
.g-harmonies .hm-track span{flex:1;text-align:center;border-top:1px solid #8b9b7d66;min-width:0}
.g-harmonies .hm-track span[data-placed=true]{color:#39744f;background:#e0e9c9}
.g-harmonies .hm-action{background:#18382de8!important;color:#fff9e9;min-height:28px}
.g-harmonies .hm-overlay{padding:10px;background:#0a201ac9}
.g-harmonies .hm-dialog{background:#1e3e31;border:1px solid #e1dcb44d;gap:8px;padding:12px;max-height:96%;align-content:start;box-shadow:0 10px 40px #0007}
.g-harmonies .hm-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.g-harmonies .hm-dialog-head h3{font-size:17px;margin:0}.g-harmonies .hm-close{font-size:24px;line-height:1;min-width:40px;min-height:40px;padding:0;background:#e5ecd21c}
.g-harmonies .hm-dialog p{margin:0;font-size:13px;line-height:1.4}
.g-harmonies .hm-large{width:min(250px,72vw,39dvh);margin:0 auto}
.g-harmonies .hm-large .ba-card{width:100%}
.g-harmonies .hm-detail-note{background:#eff5dc12;border-radius:8px;padding:8px;color:#e9ebda}
.g-harmonies .hm-detail-select{background:#d9e6ad!important;color:#203b28!important;font-weight:800;min-height:42px}
@media(orientation:landscape) and (min-width:680px){
 .g-harmonies .hm-dialog.hm-card-dialog{width:min(620px,96%);grid-template-columns:minmax(110px,1fr) minmax(180px,1.4fr);align-items:center}
 .g-harmonies .hm-card-dialog .hm-dialog-head{grid-column:1/-1}
 .g-harmonies .hm-card-dialog .hm-large{grid-column:1;grid-row:2/5;width:min(200px,43dvh)}
 .g-harmonies .hm-card-dialog .hm-detail-note,.g-harmonies .hm-card-dialog .hm-detail-select{grid-column:2}
}


/* Harmonies visual finish: explicit card regions and local wood-stack projection. */
.g-harmonies .hm-layout{gap:6px;grid-template-rows:auto auto minmax(100px,1fr) auto auto}
.g-harmonies .hm-market-cards{gap:4px;padding:2px 2px 4px;justify-content:space-between}
.g-harmonies .hm-market-cards .hm-card{flex:0 0 calc((100% - 16px)/5);min-width:0;max-width:140px}
.g-harmonies .hm-card{gap:0;min-width:0}
.g-harmonies .hm-card>button:first-child{width:100%;display:block;border-radius:7px;padding:0!important;min-height:0!important}
.g-harmonies .hm-card .ba-card,.g-harmonies .hm-large .ba-card{display:block;position:relative;width:100%;aspect-ratio:5/7;overflow:hidden;border-radius:7%;box-shadow:0 2px 5px #10251d99}
.g-harmonies .hm-card .ba-card-body,.g-harmonies .hm-large .ba-card-body{inset:0;left:0;top:0;width:100%;height:100%;transform:none;border-radius:inherit}
.g-harmonies .hm-face{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,43fr) minmax(0,10fr) minmax(0,35fr) minmax(0,12fr);justify-content:stretch;justify-items:stretch;align-content:stretch;align-items:stretch;width:100%;height:100%;min-width:0;min-height:0;padding:3%;gap:0;border:1px solid #9c8050;border-radius:inherit;background:linear-gradient(125deg,#fff7dd,#e5d8b6 70%,#f5ead1);box-shadow:inset 0 0 0 1px #fff2c8;overflow:hidden}
.g-harmonies .hm-face[data-spirit=true]{background:linear-gradient(125deg,#fff6c5,#d9bd76 70%,#fff1c7);border-color:#a17b38}
.g-harmonies .hm-animal{display:block;position:relative;min-width:0;min-height:0;border-radius:5px 5px 0 0;border:1px solid #8e9a73;overflow:hidden;background:#c8d4b0}
.g-harmonies .hm-animal img{position:absolute;inset:0;width:100%;height:100%;max-height:none;object-fit:cover;object-position:center 46%}
.g-harmonies .hm-name,.g-harmonies .hm-large .hm-name{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;overflow:hidden;background:#e4e5c6;color:#24412d;font-size:clamp(7px,11cqw,22px);line-height:1;padding:0 1px;border:1px solid #a6ac89;border-top:0;white-space:nowrap}
.g-harmonies .hm-pattern{display:block;position:relative;min-width:0;min-height:0;height:100%;width:100%;padding:0;overflow:hidden;background:radial-gradient(ellipse at center,#fffdf0,#f1e7cc);border-left:1px solid #b6aa89;border-right:1px solid #b6aa89}
.g-harmonies .hm-pattern svg{position:absolute;inset:0;display:block;width:100%;height:100%;min-width:0;min-height:0;max-width:100%;max-height:100%;overflow:hidden}
.g-harmonies .hm-track,.g-harmonies .hm-large .hm-track{display:flex;align-items:stretch;justify-content:space-evenly;min-width:0;min-height:0;gap:1px;padding:0;background:#e6d9b8;border:1px solid #b6aa89;border-radius:0 0 4px 4px;font-size:clamp(7px,10.5cqw,19px);line-height:1;font-weight:800;color:#354732}
.g-harmonies .hm-track span{display:grid;place-items:center;border:0;border-right:1px solid #b6aa8988;min-width:0}
.g-harmonies .hm-track span:last-child{border-right:0}
.g-harmonies .hm-track span[data-placed=true]{background:#518254;color:#fffbe7}
.g-harmonies .hm-action{margin-top:2px;border:1px solid #c2c89944!important;border-radius:5px;min-height:26px;font-size:11px}
.g-harmonies .hm-held{min-height:22px;gap:5px;align-items:center;padding:3px 4px;background:#172f2366;border-radius:8px}
.g-harmonies .hm-held .hm-card{flex:0 0 clamp(65px,18vw,105px)}
.g-harmonies .hm-held small{padding:4px 8px;color:#f5efda}
.g-harmonies .hm-board{background:radial-gradient(ellipse,#8caa6e99,#36533ad9);border:1px solid #dfd5a180;box-shadow:inset 0 0 16px #152d2455}
.g-harmonies .hm-hex{inset:1px;background:#6f8052;filter:none}
.g-harmonies .hm-hex::after{content:'';position:absolute;inset:3px;clip-path:inherit;background:linear-gradient(145deg,#eee9c7,#d4d6ac);box-shadow:inset 0 0 8px #71845355}
.g-harmonies .hm-cell[data-legal=true] .hm-hex{background:#d1a33c}
.g-harmonies .hm-cell[data-legal=true] .hm-hex::after{background:linear-gradient(145deg,#fff3b2,#e6ce80)}
.g-harmonies .hm-cell[data-locked=true] .hm-hex::after{background:linear-gradient(145deg,#dbdfb6,#b3c498)}
.g-harmonies .hm-cell.hm-hover .hm-hex::after{background:#ffe49e}
.g-harmonies .hm-cell{overflow:visible;isolation:isolate}
.g-harmonies .hm-anchor{width:59px;height:59px;top:50%;margin-top:0;overflow:visible}
.g-harmonies .hm-anchor[data-cube=true]{width:29px;height:29px}
.g-harmonies .hm-anchor .ba-token-visual{filter:drop-shadow(0 2px 1px #1a211f45)}
.g-harmonies .hm-anchor .hm-fallback-token{width:49px;height:37px;box-shadow:0 7px 0 #0004,inset 0 2px 2px #fff4}
.g-harmonies .hm-anchor .hm-fallback-token img{width:100%;height:100%;object-fit:contain}
.g-harmonies .hm-anchor[data-cube=true] .hm-fallback-token{width:26px;height:26px}
.g-harmonies .hm-board-label,.g-harmonies .hm-board-tools{z-index:3}
.g-harmonies .hm-market{gap:3px}
.g-harmonies .hm-group{padding:3px 1px;gap:0;min-width:0;border-radius:7px;min-height:40px}
.g-harmonies .hm-group .hm-token{width:min(5.7vw,24px);height:min(5.7vw,24px);flex:0 1 24px;min-width:0}
.g-harmonies .hm-group:disabled{opacity:1;background:#e9f0d009;border-color:#e1edce18}
.g-harmonies .hm-group:disabled .hm-token{opacity:.78}
.g-harmonies .hm-group:not(:disabled){border-color:#e4d79999;background:#c1d29e28}
.g-harmonies .hm-group:not(:disabled):active{background:#e7d08a55}
.g-harmonies .hm-pending:empty{display:none}
.g-harmonies .hm-pending .hm-pick{display:flex;align-items:center;gap:3px;background:#2c543b;min-height:40px}
.g-harmonies .hm-large{width:min(300px,80vw,43dvh)}
@media(orientation:landscape) and (min-width:680px){
 .g-harmonies .hm-layout{grid-template-rows:auto minmax(0,1fr) auto}
 .g-harmonies .hm-market-cards{justify-content:flex-start;align-content:start}
 .g-harmonies .hm-market-cards .hm-card,.g-harmonies .hm-held .hm-card{flex:0 0 clamp(60px,7vw,105px)}
 .g-harmonies .hm-large{width:min(225px,42dvh)}
}

/* The former flex justify-content:space-between survived the grid conversion and shrink-wrapped the implicit column. All four rows must span the full card. */
.g-harmonies .hm-face>.hm-animal,.g-harmonies .hm-face>.hm-name,.g-harmonies .hm-face>.hm-pattern,.g-harmonies .hm-face>.hm-track{grid-column:1;width:100%;max-width:100%;justify-self:stretch;min-width:0}
.g-harmonies .hm-face>.hm-track>span{flex:1 1 0;min-width:0}

/* Installed frame art overlays the illustration; the lower data rows stay above it. */
.g-harmonies .hm-face[data-frame=true]{padding:0;border:0;box-shadow:none;grid-template-rows:minmax(0,45fr) minmax(0,10fr) minmax(0,31fr) minmax(0,14fr);background:none;border-radius:inherit}
.g-harmonies .hm-face[data-frame=true]>.hm-frame-art{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;z-index:1;pointer-events:none}
.g-harmonies .hm-face[data-frame=true]>.hm-animal{border:0;border-radius:0;background:none;z-index:0}
.g-harmonies .hm-face[data-frame=true]>.hm-name,.g-harmonies .hm-face[data-frame=true]>.hm-pattern,.g-harmonies .hm-face[data-frame=true]>.hm-track{background:none;border:0;z-index:2}
.g-harmonies .hm-face[data-frame=true]>.hm-name{padding-inline:15%;font-size:clamp(7px,10.5cqw,20px)}
.g-harmonies .hm-face[data-frame=true]>.hm-pattern{padding:0;position:relative}
.g-harmonies .hm-face[data-frame=true]>.hm-pattern svg{inset:6% 11%;width:78%;height:88%}
.g-harmonies .hm-face[data-frame=true]>.hm-track{padding:0 9%}
.g-harmonies .hm-face[data-frame=true]>.hm-track span{border:0}
.g-harmonies .hm-face[data-frame=true]>.hm-track span[data-placed=true]{background:#4c8054b8;border-radius:5px}
.g-harmonies .hm-deck{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;color:#fff9e9;font-size:11px}
.g-harmonies .hm-deck img{width:16px;height:22px;object-fit:contain;border-radius:2px}

.g-harmonies .hm-undo{flex:0 0 auto;min-height:40px;background:#3c5c43!important;border:1px solid #e5d3a677!important;color:#fff5d9;font-weight:700;white-space:nowrap}
.g-harmonies .hm-undo:active{background:#6a8051!important}


/* P1–P4: fixed game-owned layout, shared CardKit/TokenKit/standing/number roles. */
.g-harmonies{height:100%;min-height:0;max-height:100dvh;flex:1}
.g-harmonies .hm-layout{grid-template-rows:auto auto minmax(84px,1fr) auto auto;gap:5px}
.g-harmonies .hm-head{padding:3px 36px 3px 3px;align-items:center}
.g-harmonies .hm-seats{gap:4px;align-items:stretch}
.g-harmonies .hm-seat{position:relative;display:grid;grid-template-columns:minmax(35px,44%) minmax(0,1fr);min-height:75px;padding:0 3px 0 0;gap:2px;border:0;overflow:hidden;background:#183c2d9c;isolation:isolate;text-align:left}
.g-harmonies .hm-seat[data-active=true]{background:#a9b97544;box-shadow:inset 0 -2px #e9d08a}
.g-harmonies .hm-portrait{height:100%;min-height:75px;width:100%;align-self:end;display:grid;place-items:end center;overflow:hidden;pointer-events:none}
.g-harmonies .hm-portrait>.av{width:100%;height:100%;min-height:75px;background-position:center bottom;font-size:16px}
.g-harmonies .hm-portrait>.av:is([data-ba-standing],.ba-profile-standing){background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;filter:drop-shadow(0 2px 2px #0006)}
.g-harmonies .hm-seat[data-active=true] .hm-portrait>.av:is([data-ba-standing],.ba-profile-standing){filter:drop-shadow(0 0 4px #e9da9c88)}
.g-harmonies .hm-seat-info{display:grid;gap:2px;align-content:center;min-width:0;z-index:1}
.g-harmonies .hm-seat-name{font-size:11px!important;white-space:normal!important;overflow-wrap:anywhere;line-height:1.15;max-height:2.3em}
.g-harmonies .hm-seat-score{font-size:17px;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
.g-harmonies .hm-seat-sub{font-size:9px;color:#e3e6cd;white-space:nowrap}
.g-harmonies .hm-score-button{min-width:42px;min-height:44px;padding:4px}
.g-harmonies .hm-deck{flex-direction:column;gap:1px}
.g-harmonies .hm-deck img{width:18px;height:25px}
.g-harmonies .hm-cards{overflow-y:hidden;overflow-x:auto;align-items:start}
.g-harmonies .hm-market-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:2px}
.g-harmonies .hm-market-cards .hm-card{width:100%;max-width:none;min-width:0;min-height:0}
.g-harmonies .hm-market-cards:has(>.hm-card:nth-child(3):last-child){grid-template-columns:repeat(3,minmax(0,1fr));justify-content:center}
.g-harmonies .hm-market-cards:has(>.hm-card:nth-child(3):last-child) .hm-card{max-width:110px;justify-self:center}
.g-harmonies .hm-card-mount{width:100%;aspect-ratio:5/7;min-width:0;position:relative}
.g-harmonies .hm-card-mount .ba-card-zone-header,.g-harmonies .hm-card-mount .ba-card-zone-empty{display:none!important}
.g-harmonies .hm-card-mount .ba-card-zone,.g-harmonies .hm-card-mount .ba-card-zone-body,.g-harmonies .hm-card-mount .ba-card-zone-hand,.g-harmonies .hm-card-mount .ba-card-hand{width:100%;min-width:0;height:100%;overflow:hidden}
.g-harmonies .hm-card-mount .ba-card-hand-item{padding:0!important;border:0!important;background:none!important;min-height:0;min-width:0;border-radius:0}
.g-harmonies .hm-card-mount .ba-card-hand-item>.ba-card{position:absolute;left:50%;top:50%;margin:0}
.g-harmonies .hm-card[data-empty=true] .hm-card-mount{border:1px dashed #e9e4bf44;border-radius:7px;background:#18352a44}
.g-harmonies .hm-card .ba-card-body,.g-harmonies .ba-card-inspector-card .ba-card-body{left:50%;top:50%;width:100%;height:100%;inset:auto;transform:translate(-50%,-50%);left:50%;top:50%;border-radius:7%}
.g-harmonies .hm-card .ba-card-hand-selected>.ba-card{margin-top:0}
.g-harmonies .hm-action{min-height:36px;padding:2px;font-size:11px}
.g-harmonies .hm-held{height:clamp(104px,16.8vh,168px);min-height:0;align-items:start;position:relative;gap:5px;overflow-x:auto;overflow-y:hidden}
.g-harmonies .hm-held .hm-card{flex:0 0 clamp(52px,calc((16.8vh - 42px)*.714),94px);max-width:none}
.g-harmonies .hm-held[data-empty=true]::before{content:'보유 동물 카드';position:absolute;inset:0;display:grid;place-items:center;color:#dce4cc99;font-size:11px;pointer-events:none}
.g-harmonies .hm-board{min-height:84px}
.g-harmonies .hm-board-tools button{min-height:44px}
.g-harmonies .hm-group{min-height:44px}
.g-harmonies .hm-pending{min-height:44px;justify-content:center}
.g-harmonies .hm-pending:empty{display:flex}
.g-harmonies .hm-tray-anchor{position:relative;display:inline-block;width:clamp(15px,5vw,23px);height:24px;flex:none;pointer-events:none}
.g-harmonies .hm-tray-anchor>.ba-token{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
.g-harmonies .hm-tray-anchor>.hm-token{width:100%;height:100%}
.g-harmonies .hm-status{min-width:0;font-size:11px;white-space:normal}
.g-harmonies .hm-end,.g-harmonies .hm-undo{min-height:44px}
.g-harmonies .ba-card-inspector{width:min(94vw,420px);max-height:94dvh;background:#203c30;color:#fff7dc;padding:12px;border:1px solid #d7c59466;border-radius:14px}
.g-harmonies .ba-card-inspector-panel{gap:8px;align-items:stretch}
.g-harmonies .ba-card-inspector-card{width:min(100%,280px,calc(51dvh * 5 / 7));align-self:center;container-type:inline-size}
.g-harmonies .ba-card-inspector-close{align-self:flex-end;min-height:44px}
.g-harmonies .ba-card-inspector-panel p{font-size:13px;margin:0}
.g-harmonies .ba-card-inspector-panel .hm-detail-select{min-height:44px}
.g-harmonies .hm-speech{top:78px;max-width:90%;z-index:12;pointer-events:none}
@media(max-width:420px){.g-harmonies .hm-seat-sub{display:none}.g-harmonies .hm-seat{grid-template-columns:minmax(23px,43%) minmax(0,1fr)}.g-harmonies .hm-seat-score{font-size:15px}.g-harmonies .hm-seat-name{font-size:10px!important}.g-harmonies .hm-action{font-size:10px}}
@media(min-width:650px) and (orientation:portrait){.g-harmonies .hm-head{padding-right:46px}.g-harmonies .hm-seat{min-height:105px}.g-harmonies .hm-portrait,.g-harmonies .hm-portrait>.av{min-height:105px}.g-harmonies .hm-market-cards{max-width:900px;width:100%;justify-self:center}.g-harmonies .hm-market-cards .hm-card{max-width:130px;justify-self:center}.g-harmonies .hm-held .hm-card{flex-basis:100px}.g-harmonies .hm-held{height:184px}}
@media(orientation:landscape) and (min-width:680px){.g-harmonies .hm-layout{grid-template-columns:minmax(120px,1fr) minmax(240px,2.7fr) minmax(115px,1fr);grid-template-rows:auto minmax(0,1fr) auto}.g-harmonies .hm-seat{min-height:58px}.g-harmonies .hm-portrait,.g-harmonies .hm-portrait>.av{min-height:58px}.g-harmonies .hm-market-cards,.g-harmonies .hm-market-cards:has(>.hm-card:nth-child(3):last-child){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;overflow-y:auto;height:100%;max-height:100%}.g-harmonies .hm-held{height:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;overflow-y:auto;overflow-x:hidden}.g-harmonies .hm-held .hm-card{width:100%;max-width:120px}.g-harmonies .hm-bottom{display:grid;grid-template-columns:minmax(180px,1fr) auto minmax(160px,1fr);align-items:center}.g-harmonies .hm-actions{justify-content:flex-end}.g-harmonies .ba-card-inspector-card{width:min(160px,36dvh)}}
@media(orientation:landscape) and (min-height:620px){.g-harmonies .hm-seat{min-height:100px}.g-harmonies .hm-portrait,.g-harmonies .hm-portrait>.av{min-height:100px}.g-harmonies .hm-market-cards .hm-card{max-width:130px;justify-self:center}.g-harmonies .hm-held .hm-card{max-width:130px;justify-self:center}}




/* Nature redesign H14–H20. Geometry is viewport-only; art and state never resize a region. */
.g-harmonies.g-harmonies{height:calc(100dvh - 10px - env(safe-area-inset-bottom,0px));min-height:0;max-height:none;flex:none;padding:4px;--hm-head-h:clamp(52px,8.2dvh,78px);--hm-market-h:clamp(88px,calc((100vw - 35px)*.28 + 27px),19dvh);--hm-tray-h:clamp(52px,8.2dvh,72px);--hm-held-h:clamp(76px,12dvh,110px);--hm-ctrl-h:43px;background:var(--hm-light-bg,linear-gradient(150deg,#f9f5e6,#e4edcf)) center/cover!important;color:#30482f;font-family:var(--fk,system-ui)}
.g-harmonies .hm-layout{height:100%;min-height:0;min-width:0;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--hm-head-h) var(--hm-market-h) var(--hm-tray-h) minmax(0,1fr) var(--hm-held-h) var(--hm-ctrl-h);gap:4px;align-content:stretch}
.g-harmonies .hm-head{grid-row:1;display:flex;padding:2px 35px 2px 3px!important;min-height:0;overflow:hidden;align-items:center}
.g-harmonies .hm-seats{height:100%;min-height:0;align-items:stretch;gap:3px}
.g-harmonies .hm-seat{height:100%;min-height:0;grid-template-columns:minmax(20px,43%) minmax(0,1fr);padding:0 2px 0 0!important}
.g-harmonies .hm-portrait,.g-harmonies .hm-portrait>.av{height:100%;min-height:0}
.g-harmonies .hm-seat-info{min-height:0;gap:1px}
.g-harmonies .hm-seat-score{line-height:1.1;font-size:16px}
.g-harmonies .hm-seat-name{font-size:11px!important}
.g-harmonies .hm-deck{color:#41533a}
.g-harmonies .hm-market-cards{grid-row:2;display:grid;padding:0 1px;gap:3px;align-items:start;min-height:0;overflow:hidden;height:100%;grid-template-columns:repeat(5,minmax(0,1fr))}
.g-harmonies .hm-market-cards>.hm-card{width:100%;max-width:min(100%,calc((var(--hm-market-h) - 25px)*5/7));justify-self:center}
.g-harmonies .hm-card-mount{aspect-ratio:5/7}
.g-harmonies .hm-action{min-height:23px;height:23px;padding:1px;margin-top:1px;font-size:10px}
.g-harmonies .hm-card[data-empty=true] .hm-card-mount{background:#d6c69f20;border:1px dashed #a6b48b66}
.g-harmonies .hm-tray-dock{grid-row:3;position:relative;min-width:0;min-height:0;display:grid;grid-template:100% / minmax(0,1fr);align-items:center}
.g-harmonies .hm-market,.g-harmonies .hm-pending{grid-area:1/1;min-width:0;min-height:0;height:100%;margin:0}
.g-harmonies .hm-market{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;align-items:center}
.g-harmonies .hm-tray-dock[data-pending=true] .hm-market{visibility:hidden;pointer-events:none}
.g-harmonies .hm-group{position:relative;display:block;width:min(100%,var(--hm-tray-h));height:100%;min-height:0;min-width:0;padding:0!important;justify-self:center;overflow:visible}
.g-harmonies .hm-group .hm-tray-anchor{position:absolute;display:block;width:23px;height:23px;transform:translate(-50%,-50%);pointer-events:none}
.g-harmonies .hm-group .hm-tray-anchor:nth-child(1){left:50%;top:29%}
.g-harmonies .hm-group .hm-tray-anchor:nth-child(2){left:30%;top:65%}
.g-harmonies .hm-group .hm-tray-anchor:nth-child(3){left:70%;top:65%}
.g-harmonies .hm-group:empty::before{content:''}
.g-harmonies .hm-tray-anchor>.ba-token,.g-harmonies .hm-anchor>.ba-token{position:absolute!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;width:var(--ba-token-size,23px)!important;height:var(--ba-token-size,23px)!important;margin:0!important;pointer-events:none}
.g-harmonies :is(.hm-tray-anchor,.hm-anchor) .ba-token-piece{left:0!important;top:0!important}
.g-harmonies .hm-pending{gap:5px;align-items:center;justify-content:center}
.g-harmonies .hm-pending:empty{display:none!important}
.g-harmonies .hm-pick{display:flex;align-items:center;justify-content:center;gap:4px;min-height:42px;height:42px;padding:2px 8px!important}
.g-harmonies .hm-pick .hm-tray-anchor{position:relative;width:23px;height:23px;flex:0 0 23px}
.g-harmonies .hm-board-frame{grid-row:4;min-height:0;min-width:0;display:grid;grid-template-rows:27px minmax(0,1fr);overflow:hidden;background:none}
.g-harmonies .hm-board{height:100%;min-height:0;min-width:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.g-harmonies .hm-board-bar{min-height:0;display:flex;align-items:center;justify-content:space-between;padding:0 3px;gap:4px;background:none}
.g-harmonies .hm-board-label{position:static;background:none;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;font-weight:700;color:#405437}
.g-harmonies .hm-board-tools{position:static;display:flex;gap:3px;flex:none}
.g-harmonies .hm-board-tools button{min-height:25px!important;height:25px;min-width:30px;padding:1px 5px!important;font-size:11px}
.g-harmonies .hm-cell{width:85px;height:76px;background:none!important;border:0!important;box-shadow:none!important;overflow:visible}
.g-harmonies .hm-hex{inset:0;clip-path:none;background:none;filter:drop-shadow(0 2px 1px #59472b30)}
.g-harmonies .hm-hex::before{content:'';position:absolute;inset:0;clip-path:polygon(25% 0,75% 0,100% 47%,100% 53%,75% 100%,25% 100%,0 53%,0 47%);background:#9c8654}
.g-harmonies .hm-hex::after{content:'';position:absolute;inset:0 0 5px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:linear-gradient(145deg,#dce9ae,#afc67f);box-shadow:none}
.g-harmonies[data-hex-art=true] .hm-hex::before{clip-path:none;background:var(--hm-hex-art) center/100% 100% no-repeat}
.g-harmonies[data-hex-art=true] .hm-hex::after{background:none}
.g-harmonies .hm-cell[data-legal=true] .hm-hex::after{background:#fff5a876}
.g-harmonies .hm-cell[data-locked=true] .hm-hex::after{background:#405b3018}
.g-harmonies .hm-cell.hm-hover .hm-hex::after{background:#ffe185a6}
.g-harmonies .hm-anchor .ba-token-visual{filter:drop-shadow(0 2px 1px #513b2b55)}
.g-harmonies .hm-held,.g-harmonies .hm-held[data-empty=true]{grid-row:5;height:100%;min-height:0;padding:2px 3px;gap:4px;align-items:start;overflow-x:auto;overflow-y:hidden}
.g-harmonies .hm-held[data-empty=true]::before{content:'보유 동물 카드';color:#6c795d;font-size:11px}
.g-harmonies .hm-held .hm-card{flex:0 0 calc((var(--hm-held-h) - 28px)*5/7);max-width:none}
.g-harmonies .hm-bottom{grid-row:6;height:100%;min-height:0;display:flex;justify-content:center;padding:0 2px!important;overflow:hidden}
.g-harmonies .hm-actions{width:100%;min-height:0;height:100%;gap:3px}
.g-harmonies .hm-status{color:#405437;font-size:11px}
.g-harmonies .hm-end,.g-harmonies .hm-undo{min-height:38px!important;height:38px;padding:3px 8px!important}
.g-harmonies .hm-overlay{background:#263b3077}
.g-harmonies .hm-dialog,.g-harmonies .ba-card-inspector{color:#354b31}
.g-harmonies .hm-detail-note{background:#dce7c155;color:#405437}
.g-harmonies .hm-speech{color:#405437;top:calc(var(--hm-head-h) + 5px)}
/* Keep shared semantic roles and motion. Harmonies owns its installed paint, not generic dark wood. */
.g-harmonies.g-harmonies :is(.hm-head,.hm-bottom,.hm-seat,.hm-seat-score,.hm-board-frame,.hm-held,.hm-group,.hm-dialog,.ba-card-inspector,.hm-setup,.hm-speech):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background-image:none!important;border-image:none!important;border:0!important;outline:0!important;box-shadow:none!important;border-radius:8px!important;color:#354b31!important}
.g-harmonies.g-harmonies :is(.hm-head,.hm-bottom):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#f8f2e1b0 var(--hm-panel-art,none) center/100% 100% no-repeat!important}
.g-harmonies.g-harmonies .hm-seat:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#fffaf038!important}
.g-harmonies.g-harmonies .hm-seat[data-active=true]:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#dbe8bd88!important;box-shadow:inset 0 -2px #86a459!important}
.g-harmonies.g-harmonies .hm-seat-score:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:none!important;padding:0!important}
.g-harmonies.g-harmonies :is(.hm-board-frame,.hm-held):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:none!important}
.g-harmonies.g-harmonies .hm-group:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:var(--hm-tray-art,radial-gradient(ellipse at 50% 43%,#f4e4c1 0 56%,#c6a779 58% 66%,transparent 68%)) center/100% 100% no-repeat!important}
.g-harmonies.g-harmonies .hm-group:disabled:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){opacity:.7}
.g-harmonies.g-harmonies :is(.hm-dialog,.ba-card-inspector,.hm-setup,.hm-speech):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#f9f3e3!important;box-shadow:0 4px 20px #40543733!important}
.g-harmonies.g-harmonies :is(.hm-score-button,.hm-board-tools button,.hm-action,.hm-undo,.hm-end,.hm-pick,.hm-detail-select,.hm-close,.ba-card-inspector-close,.hm-setup button,.hm-actions button,.hm-dialog button):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#eee1bb var(--hm-button-normal,none) center/100% 100% no-repeat!important;border:0!important;border-image:none!important;color:#405437!important;box-shadow:0 1px 2px #5b513322!important;border-radius:7px!important}
.g-harmonies.g-harmonies :is(.hm-end,.hm-detail-select,.hm-pick[data-sel=true],.hm-setup button):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:#c5d89e var(--hm-button-primary,none) center/100% 100% no-repeat!important;color:#30482f!important}
.g-harmonies.g-harmonies :is(.hm-head,.hm-bottom,.hm-seat,.hm-seat-score,.hm-group,.hm-board-tools button,.hm-score-button,.hm-end,.hm-undo,.hm-pick,.hm-dialog,.ba-card-inspector):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::before,.g-harmonies.g-harmonies :is(.hm-head,.hm-bottom,.hm-seat,.hm-seat-score,.hm-group,.hm-board-tools button,.hm-score-button,.hm-end,.hm-undo,.hm-pick,.hm-dialog,.ba-card-inspector):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_)::after{background-image:none!important;border-image:none!important;box-shadow:none!important}
@media(orientation:portrait) and (min-width:650px){.g-harmonies{--hm-head-h:84px;--hm-market-h:clamp(120px,19dvh,200px);--hm-held-h:clamp(90px,12dvh,145px)}.g-harmonies .hm-market-cards>.hm-card{max-width:min(135px,calc((var(--hm-market-h) - 25px)*5/7))}}
@media(orientation:landscape) and (min-width:680px){
 .g-harmonies{--hm-head-h:clamp(45px,11dvh,80px);--hm-tray-h:clamp(48px,12dvh,70px);--hm-ctrl-h:43px}
 .g-harmonies .hm-layout{grid-template-columns:minmax(100px,1fr) minmax(0,3.2fr) minmax(100px,1fr);grid-template-rows:var(--hm-head-h) minmax(0,1fr) var(--hm-tray-h) var(--hm-ctrl-h)}
 .g-harmonies .hm-head{grid-column:1/-1;grid-row:1}
 .g-harmonies .hm-market-cards,.g-harmonies .hm-market-cards:has(>.hm-card:nth-child(3):last-child){grid-column:1;grid-row:2;grid-template-columns:repeat(2,minmax(0,1fr));overflow:auto;align-content:start;height:100%;max-height:none}
 .g-harmonies .hm-market-cards>.hm-card{max-width:120px;width:100%}
 .g-harmonies .hm-board-frame{grid-column:2;grid-row:2}
 .g-harmonies .hm-held,.g-harmonies .hm-held[data-empty=true]{grid-column:3;grid-row:2;height:100%;min-height:0;overflow:auto;align-content:start}
 .g-harmonies .hm-held .hm-card{width:100%;max-width:120px}
 .g-harmonies .hm-tray-dock{grid-column:1/-1;grid-row:3;width:min(100%,520px);justify-self:center}
 .g-harmonies .hm-bottom{grid-column:1/-1;grid-row:4}
}


/* Harmonies nature finish: fixed regions, independent art and placement feedback. */
.g-harmonies.g-harmonies{font-family:system-ui,"Noto Sans KR","Malgun Gothic",sans-serif;--hm-market-h:clamp(100px,calc((100vw - 35px)*.28 + 36px),20dvh);--hm-held-h:clamp(76px,12dvh,116px);--hm-tray-h:clamp(96px,13dvh,118px)}
.g-harmonies .hm-layout{gap:3px}
.g-harmonies .hm-market-cards,.g-harmonies .hm-held{position:relative;padding-top:19px;border-top:1px solid #a7b68a65}
.g-harmonies .hm-market-cards::before,.g-harmonies .hm-held::before,.g-harmonies .hm-held[data-empty=true]::before,.g-harmonies .hm-tray-dock::before{position:absolute;inset:0 auto auto 3px;display:block;line-height:16px;height:16px;padding:0 6px;border-radius:0 0 5px 5px;background:#e6d7ae;color:#405437;font-size:10px;font-weight:750;pointer-events:none;z-index:1}
.g-harmonies .hm-market-cards::before{content:'동물 카드 시장'}
.g-harmonies .hm-held::before,.g-harmonies .hm-held[data-empty=true]::before{content:'보유 동물'}
.g-harmonies .hm-market-cards>.hm-card{max-width:min(100%,calc((var(--hm-market-h) - 43px)*5/7))}
.g-harmonies .hm-held .hm-card{flex-basis:calc((var(--hm-held-h) - 42px)*5/7)}
.g-harmonies .hm-card .hm-action{font-weight:650}
.g-harmonies .hm-card .hm-action:disabled{opacity:.58}
.g-harmonies .hm-tray-dock{padding-top:16px;grid-template:minmax(0,1fr) 39px / minmax(0,1fr);gap:2px;border-top:1px solid #a7b68a65}
.g-harmonies .hm-tray-dock::before{content:'중앙 토큰'}
.g-harmonies .hm-market{grid-area:1/1;gap:4px;max-width:520px;width:100%;justify-self:center}
.g-harmonies .hm-tray-dock[data-pending=true] .hm-market{visibility:visible;pointer-events:auto}
.g-harmonies .hm-group{width:min(100%,58px);height:100%;max-height:58px;aspect-ratio:1;align-self:center}
.g-harmonies .hm-group .hm-tray-anchor{width:23px;height:23px}
.g-harmonies.g-harmonies .hm-group:disabled:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){opacity:.78}
.g-harmonies .hm-group:empty{opacity:.4!important}
.g-harmonies .hm-pending,.g-harmonies .hm-pending:empty{display:flex!important;grid-area:2/1;min-height:0;height:100%;gap:4px}
.g-harmonies .hm-pending::before{content:'배치할 토큰';font-size:10px;font-weight:750;color:#526346;white-space:nowrap;margin-right:2px}
.g-harmonies .hm-pending:empty::after{content:'받침대에서 토큰 3개 선택';font-size:11px;color:#6b785e}
.g-harmonies .hm-pick{min-height:35px;height:35px;padding:2px 6px!important;min-width:44px;font-weight:650}
.g-harmonies .hm-pick[data-sel=true]{outline:2px solid #6a934b;outline-offset:-2px}
.g-harmonies .hm-board-frame{grid-template-rows:26px minmax(0,1fr)}
.g-harmonies .hm-board-bar{border-top:1px solid #a7b68a65}
.g-harmonies .hm-board-label{background:#e6d7ae99;border-radius:0 0 5px 5px;font-size:12px;padding:3px 7px}
.g-harmonies .hm-board{background:radial-gradient(ellipse at center,#bed49a38,transparent 72%);border-radius:10px}
.g-harmonies .hm-cell .hm-hex,.g-harmonies .hm-cell[data-legal=true] .hm-hex,.g-harmonies .hm-cell[data-locked=true] .hm-hex,.g-harmonies .hm-cell.hm-hover .hm-hex{background:transparent!important;clip-path:none}
.g-harmonies[data-hex-art=true] .hm-cell .hm-hex::before{clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
.g-harmonies .hm-cell[data-legal=true] .hm-hex::after,.g-harmonies .hm-cell[data-locked=true] .hm-hex::after,.g-harmonies .hm-cell.hm-hover .hm-hex::after{background:linear-gradient(145deg,#dce9ae,#afc67f)}
.g-harmonies[data-hex-art=true] .hm-cell[data-legal=true] .hm-hex::after,.g-harmonies[data-hex-art=true] .hm-cell[data-locked=true] .hm-hex::after,.g-harmonies[data-hex-art=true] .hm-cell.hm-hover .hm-hex::after{background:transparent}
.g-harmonies .hm-board[data-selecting=true] .hm-cell[data-legal=false] .hm-hex{filter:brightness(.86) saturate(.8) drop-shadow(0 2px 1px #59472b30)}
.g-harmonies .hm-cell[data-legal=true] .hm-hex::after{background:linear-gradient(145deg,#dce9ae,#afc67f)}
.g-harmonies[data-hex-art=true] .hm-cell[data-legal=true] .hm-hex::after{background:transparent}
.g-harmonies .hm-cell[data-legal=true] .hm-hex{filter:drop-shadow(0 0 1.5px #fff7b1) drop-shadow(0 2px 1px #59472b30)}
.g-harmonies .hm-cell[data-legal=true] .hm-hex::before{filter:brightness(1.04)}
.g-harmonies .hm-cell.hm-hover .hm-hex{filter:brightness(1.22) drop-shadow(0 0 2px #f2d76c)!important}
.g-harmonies .hm-anchor .ba-token-visual{filter:drop-shadow(0 3px 1px #47362165)}
.g-harmonies.g-harmonies .hm-held:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(180deg,#f4e5c473,#eee0b940)!important;border-radius:8px 8px 0 0!important}
.g-harmonies.g-harmonies .hm-bottom:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){border-radius:0 0 8px 8px!important}
.g-harmonies .hm-status{font-size:11px;font-weight:600}
.g-harmonies .hm-end,.g-harmonies .hm-undo{font-weight:750}
@media(orientation:portrait) and (min-width:650px){
 .g-harmonies.g-harmonies{--hm-market-h:clamp(125px,18dvh,195px);--hm-held-h:clamp(100px,12dvh,145px)}
 .g-harmonies .hm-market-cards>.hm-card{max-width:min(135px,calc((var(--hm-market-h) - 43px)*5/7))}
}
@media(orientation:landscape) and (min-width:680px){
 .g-harmonies.g-harmonies{--hm-tray-h:clamp(53px,13dvh,74px)}
 .g-harmonies .hm-tray-dock{width:min(100%,840px);grid-template:minmax(0,1fr) / minmax(0,1.2fr) minmax(0,1fr);gap:8px;padding-top:13px}
 .g-harmonies .hm-pending,.g-harmonies .hm-pending:empty{grid-area:1/2;flex-wrap:nowrap}
 .g-harmonies .hm-market-cards>.hm-card{max-width:120px}
 .g-harmonies .hm-held .hm-card{width:100%;max-width:120px}
}


/* CardKit inspector uses the same full 5:7 face as the market; explicit block
   size avoids collapsed absolutely-positioned faces in modal/theme layouts.
   Full-bleed top-aligned illustrations preserve the head area without blurred sidebars. */
.g-harmonies .hm-animal{background:#dce3c9;isolation:isolate}
.g-harmonies .hm-face[data-frame=true]>.hm-animal{background:#dce3c9}
.g-harmonies .hm-animal::before{content:none}
.g-harmonies .hm-animal img{inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;object-position:center top;z-index:1}
.g-harmonies .ba-card-inspector-panel{display:flex!important;flex-direction:column!important;align-items:center!important;gap:7px;min-width:0}
.g-harmonies .ba-card-inspector-panel>.ba-card-inspector-card{position:relative!important;display:block!important;flex:0 0 auto!important;width:min(72vw,300px,36dvh)!important;height:min(100.8vw,420px,50.4dvh)!important;min-height:min(100.8vw,420px,50.4dvh)!important;aspect-ratio:5/7;overflow:hidden;border-radius:7%;box-shadow:0 5px 15px #283b3250;container-type:inline-size}
.g-harmonies .ba-card-inspector-card>.ba-card-body{position:absolute!important;inset:0!important;left:0!important;top:0!important;width:100%!important;height:100%!important;transform:none!important}
.g-harmonies .ba-card-inspector-close{align-self:flex-end!important;min-height:36px!important;min-width:46px!important;padding:4px 8px!important}
.g-harmonies .ba-card-inspector-panel>.hm-detail-note{width:100%;font-size:12px;line-height:1.4;margin:0;padding:5px 8px}
.g-harmonies .ba-card-inspector-panel>.hm-detail-select{width:100%}
@media(orientation:landscape) and (min-width:680px){
 .g-harmonies .ba-card-inspector-panel>.ba-card-inspector-card{width:min(220px,36dvh)!important;height:min(308px,50.4dvh)!important;min-height:min(308px,50.4dvh)!important}
}


/* Final composition: keep the physical pieces, give the landscape a shared visual base. */
.g-harmonies .hm-board{background:radial-gradient(ellipse at 50% 50%,#bfd69c45 0%,#d4e4b525 52%,transparent 76%)}
.g-harmonies .hm-cell .hm-hex{filter:drop-shadow(0 3px 1px #6e573344)}
.g-harmonies .hm-cell[data-occupied=false] .hm-hex::before{filter:saturate(.83) brightness(1.04)}
.g-harmonies .hm-cell[data-occupied=true] .hm-hex::before{filter:saturate(1.06)}
.g-harmonies .hm-cell .hm-placement-mark{position:absolute;inset:2px 2px 6px;pointer-events:none;z-index:1;opacity:0;background:#fff5ae;clip-path:polygon(evenodd,25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%,25% 0,27% 6%,7% 50%,27% 94%,73% 94%,93% 50%,73% 6%,27% 6%);filter:none}
.g-harmonies .hm-cell[data-legal=true] .hm-placement-mark{opacity:.8}
.g-harmonies .hm-cell.hm-hover .hm-placement-mark{opacity:1;background:#fffdf0}
.g-harmonies .hm-anchor .ba-token-visual{filter:drop-shadow(0 3px 1px #45362570)}
.g-harmonies .hm-anchor[data-cube=true] .ba-token-visual{filter:drop-shadow(0 2px 1px #382a1877)}
.g-harmonies .hm-anchor[data-cube=false] .hm-fallback-token{width:57px;height:46px}
.g-harmonies .hm-tray-dock[data-stage=placed] .hm-pending:empty::after{content:'토큰 배치 완료'}
.g-harmonies .hm-tray-dock[data-stage=waiting] .hm-pending:empty::after{content:'상대 차례 또는 대기 중'}
.g-harmonies .hm-group[data-empty=true]{opacity:.42!important}
.g-harmonies .hm-card[data-empty=true] .hm-card-mount{border-color:#a6b48b66}
.g-harmonies .hm-status{font-variant-numeric:tabular-nums}
.g-harmonies .hm-end:disabled{opacity:.48}
.g-harmonies .hm-undo:disabled{opacity:.45}
@media(orientation:portrait),(max-width:679px){
 .g-harmonies.g-harmonies{--hm-held-h:clamp(112px,15dvh,144px);--hm-tray-h:clamp(88px,12dvh,108px)}
 .g-harmonies .hm-layout{grid-template-columns:minmax(0,1.6fr) minmax(124px,1fr);grid-template-rows:var(--hm-head-h) var(--hm-market-h) var(--hm-tray-h) minmax(0,1fr) var(--hm-held-h);column-gap:0;row-gap:3px}
 .g-harmonies :is(.hm-head,.hm-market-cards,.hm-tray-dock,.hm-board-frame){grid-column:1/-1}
 .g-harmonies .hm-held,.g-harmonies .hm-held[data-empty=true]{grid-row:5;grid-column:1;align-items:start;padding:19px 3px 3px;gap:5px;flex-wrap:nowrap}
 .g-harmonies .hm-held .hm-card{flex:0 0 clamp(48px,calc((var(--hm-held-h) - 42px)*5/7),78px);max-width:none}
 .g-harmonies.g-harmonies .hm-held:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(150deg,#f4e7c7c7,#e9dbb6aa)!important;border-radius:9px 0 0 9px!important}
 .g-harmonies.g-harmonies .hm-bottom:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){grid-column:2;grid-row:5;border-radius:0 9px 9px 0!important;background:linear-gradient(150deg,#f4e7c7c7,#e9dbb6aa)!important;border-left:1px solid #c0aa7555!important;padding:5px!important}
 .g-harmonies .hm-actions{display:flex;flex-wrap:wrap;align-content:center;justify-content:flex-end;gap:4px;height:100%;overflow-y:auto}
 .g-harmonies .hm-status{flex:0 0 100%;text-align:center;font-size:11px;line-height:1.25;padding:4px 2px;background:#f9f4e1b0;border-radius:6px}
 .g-harmonies .hm-actions button{flex:1 1 45%;min-width:0;min-height:32px!important;height:auto;padding:4px 3px!important;font-size:clamp(10px,2.8vw,13px);white-space:normal;line-height:1.2}
 .g-harmonies .hm-actions .hm-end{min-height:38px!important}
 .g-harmonies .hm-market-cards{justify-self:stretch}
 .g-harmonies .hm-tray-dock{grid-template:minmax(0,1fr) 35px / minmax(0,1fr)}
 .g-harmonies .hm-group{max-height:52px}
 .g-harmonies .hm-pick{height:33px;min-height:33px}
}
@media(orientation:portrait) and (min-width:650px){
 .g-harmonies.g-harmonies{--hm-held-h:clamp(130px,15dvh,180px)}
 .g-harmonies .hm-held .hm-card{flex-basis:clamp(66px,calc((var(--hm-held-h) - 42px)*5/7),105px)}
}


/* Harmonies-only score art. Equal canvases and uniform slots preserve the glyph
   height for single and double digits without changing the card/frame layout. */
.g-harmonies .hm-track[data-score-track=true]>.hm-score-value{position:relative;flex:1 1 0;min-width:0;min-height:0;overflow:hidden}
.g-harmonies .hm-track .hm-score-symbol{position:absolute;z-index:1;inset:0;display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center;pointer-events:none}
.g-harmonies .hm-track .hm-score-value[data-placed=true]>.hm-score-symbol{filter:brightness(0) invert(1)}
.g-harmonies .hm-face[data-frame=true]>.hm-track[data-score-track=true]{padding-inline:6%}
.g-harmonies .hm-face[data-frame=true]>.hm-track>.hm-score-value[data-placed=true]{background:none}
.g-harmonies .hm-face[data-frame=true]>.hm-track>.hm-score-value[data-placed=true]::before{content:'';position:absolute;inset:5% 0 8%;background:#4c8054d9;border-radius:4px}
@media(orientation:portrait) and (max-width:649px){
 .g-harmonies.g-harmonies{--hm-held-h:clamp(132px,17dvh,160px)}
 .g-harmonies .hm-held .hm-card{flex-basis:clamp(60px,calc((var(--hm-held-h) - 42px)*5/7),92px)}
}

`;
export function mount(container,ctx){
 const doc=container.ownerDocument,root=doc.createElement('section');root.className='g-harmonies';container.append(root);
 const e=(tag,cls='',text)=>{const n=doc.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const btn=(text,fn,cls='')=>{const b=e('button',cls,text);b.type='button';b.onclick=fn;return b};
 const style=e('style');style.textContent=CSS;root.append(style);
 const art=(g,n=1)=>(ctx.artAt?.(g)??ctx.art?.(g)??[])[n-1]??null;
 const terrainArt=n=>art('land-v2',n)||art('land',n),cubeArt=n=>art('cube-v2',n)||art('cube',n);
 const useArt=(key,group,n=1)=>{const url=art(group,n);if(url&&/^data:image\//.test(url)){root.style.setProperty(key,'url("'+url+'")');return true}return false};
 useArt('--hm-light-bg','bg-light');useArt('--hm-tray-art','tray');root.dataset.hexArt=String(useArt('--hm-hex-art','hex'));useArt('--hm-panel-art','panel');useArt('--hm-button-normal','button',1);useArt('--hm-button-primary','button',2);
 const fx=ctx.fx?.scope?.(root)||ctx.fx,net=ctx.net,host=net?.role==='host',guest=net?.role==='guest',players=ctx.players;
 const mySeat=guest?net.seat:(players.find(p=>p.human)?.seat??players[0]?.seat??0);
 let s=guest?null:ctx.resumeState?clone(ctx.resumeState):null,watch=0,sel=null,dead=false,waiting=false,lost=!!net?.lost,finished=false,timer=null,speechTimer=null,rev=0,tokenRev=0,lastNet=-1,endRes=null,event=0,ack=null,standingSeat=null,overlayClosable=true,cardRev=0;
 const offs=[],cardSlots=new Map(),seatNodes=new Map(),trayAnchors=new Map(),trayPieces=[],cells=[],anchors=new Map(),boardFrame=e('div','hm-board-frame'),boardBar=e('div','hm-board-bar'),board=e('div','hm-board'),world=e('div','hm-world'),layout=e('div','hm-layout'),setup=e('div','hm-setup'),head=e('div','hm-head'),seats=e('div','hm-seats'),marketCards=e('div','hm-cards hm-market-cards'),held=e('div','hm-cards hm-held'),trayDock=e('div','hm-tray-dock'),bottom=e('div','hm-bottom'),market=e('div','hm-market'),pending=e('div','hm-pending'),actions=e('div','hm-actions'),status=e('div','hm-status'),boardLabel=e('div','hm-board-label'),tools=e('div','hm-board-tools'),overlay=e('div','hm-overlay'),dialog=e('div','hm-dialog'),speech=e('div','hm-speech');
 root.append(setup,layout,overlay,speech);layout.append(head,marketCards,trayDock,boardFrame,held,bottom);head.append(seats);trayDock.append(market,pending);bottom.append(actions);for(const [n,r] of [[setup,'panel-standard'],[head,'panel-standard'],[bottom,'panel-standard'],[dialog,'panel-modal'],[speech,'bubble-speech']])ctx.ui?.role?.(n,r);boardFrame.append(boardBar,board);boardBar.append(boardLabel,tools);board.append(world);overlay.append(dialog);overlay.hidden=true;speech.hidden=true;layout.hidden=true;
 const playerInfo=seat=>players.find((p,i)=>(p.seat??i)===seat);
 const me=()=>s?.seats.indexOf(mySeat)??-1;
 const human=()=>!!s&&!s.over&&!dead&&!waiting&&!lost&&currentSeat(s)===mySeat&&watch===me();
 const legal=()=>human()?legalMoves(s):[];
 const closeOverlay=()=>{overlay.hidden=true;};
 overlay.addEventListener('click',ev=>{if(ev.target===overlay&&overlayClosable)closeOverlay()});
 const open=(title,close=true)=>{cardKit.closeInspector();overlayClosable=close;dialog.classList.remove('hm-card-dialog');const header=e('div','hm-dialog-head');header.append(e('h3','',title));if(close){const b=btn('×',closeOverlay,'hm-close');b.setAttribute('aria-label','닫기');ctx.ui?.role?.(b,'button-secondary');header.append(b)}dialog.replaceChildren(header);overlay.hidden=false;return dialog;};
 const tokenImage=(group,num)=>{const src=group==='land'?terrainArt(num):group==='cube'?cubeArt(num):art(group,num);if(!src||!/^data:image\//.test(src))return null;const img=e('img');img.src=src;img.alt='';img.draggable=false;return img;};
 const dot=(color)=>{const n=e('span','hm-token');n.title=labels[color];n.setAttribute('aria-label',labels[color]);const img=tokenImage('land',color);if(img)n.append(img);else{n.dataset.fallback='true';n.style.setProperty('--token-color',colors[color]);n.textContent=labels[color].slice(0,1)}return n;};
 function face(c,placed=0){
  const n=e('div','hm-face'),a=e('div','hm-animal',icons[c.id]),im=tokenImage('animal',c.id+1);if(im)a.replaceChildren(im);
  n.dataset.spirit=String(c.spirit);n.append(a,e('div','hm-name',names[c.id]));
  const pat=e('div','hm-pattern'),ns='http://www.w3.org/2000/svg',node=(tag,attrs={})=>{const el=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
  // Fit all stacks and target rings in a dedicated vector view box, never in the score row.
  const step=12,rad=22,pts=c.pattern.map(([q,r,st])=>({q,r,st,x:q*54,y:(r+q/2)*64}));
  const minX=Math.min(...pts.map(p=>p.x))-rad-4,maxX=Math.max(...pts.map(p=>p.x))+rad+4,minY=Math.min(...pts.map(p=>p.y-(p.st.length-1)*step))-rad-4,maxY=Math.max(...pts.map(p=>p.y))+rad+4;
  const svg=node('svg',{viewBox:[minX,minY,maxX-minX,maxY-minY].join(' '),preserveAspectRatio:'xMidYMid meet','aria-hidden':'true',width:'100%',height:'100%'});
  for(const p of [...pts].sort((a,b)=>a.y-b.y||a.x-b.x)){
   const target=p.q===0&&p.r===0;
   if(target)svg.append(node('ellipse',{cx:p.x,cy:p.y+5,rx:22,ry:16,fill:'#efb35d22',stroke:'#d78529','stroke-width':2.6}));
   for(const [j,v] of p.st.entries()){
    const y=p.y-j*step,src=v>0?terrainArt(v):null;
    if(src&&/^data:image\//.test(src))svg.append(node('image',{href:src,x:p.x-20,y:y-20,width:40,height:40,preserveAspectRatio:'xMidYMid meet'}));
    else if(v===0){svg.append(node('ellipse',{cx:p.x,cy:y+6,rx:17,ry:9,fill:'#b9ae8b',stroke:'#786e57','stroke-width':1.2,'stroke-dasharray':'3 2'}));}
    else {svg.append(node('ellipse',{cx:p.x,cy:y+5,rx:17,ry:10,fill:colors[v],stroke:'#465742','stroke-width':1}));}
   }
     }
  const target=pts.find(p=>p.q===0&&p.r===0);if(target)svg.append(node('ellipse',{cx:target.x,cy:target.y-(target.st.length-1)*step-1,rx:21,ry:15,fill:'none',stroke:'#e38526','stroke-width':2.7}));
  pat.append(svg);const track=e('div','hm-track');
  if(c.spirit)track.append(e('span','',placed?'정령 활성':'정령'));else{
   track.dataset.scoreTrack='true';
   c.points.forEach((v,i)=>{
    const t=e('span','hm-score-value'),img=e('img','hm-score-symbol');t.dataset.placed=String(i<placed);
    t.setAttribute('aria-label',v+'점 · '+(i<placed?'획득':'미획득'));
    img.src=new URL('./assets/card-scores/'+v+'.png',import.meta.url).href;
    img.alt=String(v);img.draggable=false;img.width=240;img.height=192;t.append(img);track.append(t);
   });
  }
  n.append(pat,track);const frame=tokenImage('frame',c.spirit?2:1);if(frame){n.dataset.frame='true';frame.className='hm-frame-art';n.append(frame)}return n;
 }
 const cardKit=createCardKit({root,definitions:CARDS.map(c=>({id:'a'+c.id,aspect:{width:5,height:7},renderer:'custom',label:names[c.id],fallback:{label:names[c.id],color:'#e5e8c8'}})),backs:[{id:'common',aspect:{width:5,height:7},art:{group:'back',slot:1},color:'#274a36'}],resolveArt:ref=>art(ref.group,ref.slot),numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx,fxOwner:'game',factories:Object.fromEntries(CARDS.map(c=>['a'+c.id,(_d,v)=>face(c,v.data?.placed??0)])),onIntent(intent){if(intent.type==='activate')showCard(intent.zoneId,intent.cardIds[0]);},onError:err=>console.warn('Harmonies card kit',err)});
 function showCard(zone,id){
  const rec=cardSlots.get(zone);if(!rec||rec.id==null||id!=='a'+rec.id||!cardKit.inspect(zone,id))return;
  const c=CARDS[rec.id],p=root.querySelector('.ba-card-inspector[open] .ba-card-inspector-panel');if(!p)return;
  ctx.ui?.role?.(p.parentElement,'panel-modal');ctx.ui?.role?.(p.querySelector('.ba-card-inspector-close'),'button-secondary');
  if(c.spirit)p.append(e('p','hm-detail-note',spiritHints[rec.id-32]));
  p.append(e('p','hm-detail-note','주황 테두리 = 큐브를 놓을 칸. 회전 가능, 반사 불가.'+(c.pattern.some(x=>x[2].includes(0))?' 점선 토큰은 산·나무 줄기·건물 중 하나인 기초입니다.':'')));
  if(rec.move&&legal().some(m=>same(m,rec.move))){const action=btn(rec.mode==='draft'?'가져오기':'선택',()=>{cardKit.closeInspector();act(rec.move)},'hm-detail-select');ctx.ui?.role?.(action,'button-primary');p.append(action);}else if(rec.mode==='held'&&legal().some(m=>m.type==='settle'&&m.id===rec.id)){const action=btn('배치할 동물 선택',()=>{cardKit.closeInspector();sel={type:'settle',id:rec.id};refreshSelection()},'hm-detail-select');ctx.ui?.role?.(action,'button-primary');p.append(action);}
 }
 function scorePanel(){if(!s)return;const p=s.players[watch],d=scoreDetails(p,s.side),box=open((playerInfo(p.seat)?.name??'플레이어')+' · '+score(p,s.side)+'점');for(const [k,v] of Object.entries(d))box.append(detailRow(scoreNames[k],v+'점'));box.append(e('p','','빈칸 '+p.board.filter(x=>!x.length).length+' / 23 · 동물 '+p.cubes.filter(c=>c!==null&&!CARDS[c].spirit).length+'마리'));}
 const detailRow=(label,value)=>{const row=e('div','hm-detail-row');row.append(e('span','',label),e('b','',value));return row};
 const deckBadge=e('span','hm-deck');const scoreBtn=btn('점수',scorePanel,'hm-score-button');ctx.ui?.role?.(scoreBtn,'button-secondary');head.append(deckBadge,scoreBtn);boardLabel.textContent='내 보드';
 for(let i=0;i<CELLS.length;i++){const [x,y]=xy(CELLS[i]),n=btn('',()=>{},'hm-cell');n.style.left=x+'px';n.style.top=y+'px';n.dataset.cell=String(i);n.style.zIndex=String(Math.round(y/2)+1);n.append(e('div','hm-hex'),e('span','hm-placement-mark'));n.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();chooseCell(i);}};for(let j=0;j<4;j++){const a=e('div','hm-anchor');a.style.top='calc(50% + '+(9-j*17)+'px)';a.style.zIndex=String(j+1);a.dataset.cube=String(j===3);a.hidden=true;n.append(a);anchors.set(i+':'+j,a);}world.append(n);cells.push(n);}
 const camera=BoardSpace.createCamera({bounds:{x:-44,y:-62,width:352,height:405},viewportWidth:320,viewportHeight:320,maxZoom:3,padding:5});
 const drawCamera=()=>{const c=camera.snapshot();world.style.transform='translate('+(c.viewportWidth/2-c.x*c.scale)+'px,'+(c.viewportHeight/2-c.y*c.scale)+'px) scale('+c.scale+')'};
 const resize=()=>{const w=board.clientWidth,h=board.clientHeight,c=camera.snapshot();if(w&&h&&(w!==c.viewportWidth||h!==c.viewportHeight)){camera.resize(w,h);drawCamera()}};
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(board);
 const hit=p=>{const rect=board.getBoundingClientRect();if(!BoardDrag.inside(p,rect))return null;const w=camera.screenToWorld(p.x-rect.left,p.y-rect.top);let best=null,d=Infinity;CELLS.forEach((c,i)=>{const [x,y]=xy(c),a=Math.hypot(w.x-x,w.y-y);if(a<d&&a<43){best=i;d=a}});return best};
 tools.addEventListener('pointerdown',ev=>ev.stopPropagation());
 const gestures=BoardSpace.bindGestures(board,camera,{enabled:()=>!drag?.active,onChange:drawCamera,onTap:p=>{const rect=board.getBoundingClientRect(),i=hit({x:p.x+rect.left,y:p.y+rect.top});if(i!==null)chooseCell(i)}});
 for(const [t,fn] of [['−',()=>camera.zoomAt(camera.snapshot().zoom/1.35)],['+',()=>camera.zoomAt(camera.snapshot().zoom*1.35)],['전체',()=>camera.reset()]]){const control=btn(t,()=>{fn();drawCamera()});ctx.ui?.role?.(control,'button-secondary');tools.append(control)};
 let tokens=null;
 const tokenDefs=COLORS.slice(1).map((_,i)=>({type:'land'+(i+1),kind:'resource',label:labels[i+1],material:'wood',size:62,artKey:'land'+(i+1),fallback:{shape:'circle',color:colors[i+1],glyph:labels[i+1].slice(0,1)}})).concat([{type:'cube',kind:'marker',label:'동물 큐브',size:27,material:'wood',artKey:'cube',fallback:{shape:'square',color:'#ed9a3e',glyph:'•'}},{type:'spirit',kind:'marker',label:'정령 큐브',size:27,material:'wood',artKey:'spirit',fallback:{shape:'square',color:'#eee3ad',glyph:'✦'}}]);
 const trayDefs=COLORS.slice(1).map((_,i)=>({type:'small'+(i+1),kind:'resource',label:labels[i+1],material:'wood',size:23,artKey:'land'+(i+1),fallback:{shape:'circle',color:colors[i+1],glyph:labels[i+1].slice(0,1)}}));
 if(ctx.tokens?.mount)tokens=ctx.tokens.mount(root,{definitions:tokenDefs.concat(trayDefs),resolveAnchor:l=>anchors.get(l.anchorId)||trayAnchors.get(l.anchorId),resolveArt:id=>id.startsWith('land')?terrainArt(+id.slice(4)):cubeArt(id==='spirit'?2:1),fxOwner:'game'});
 function trayPiece(parent,key,color){const anchor=e('span','hm-tray-anchor');anchor.title=labels[color];parent.append(anchor);trayAnchors.set(key,anchor);trayPieces.push({id:'tray-'+key,type:'small'+color,quantity:1,location:{boardId:'harmonies',anchorId:key},visibility:'public',interactive:false});}
 function selectedMove(cell,selection=sel){return selection?legal().find(m=>m.type===selection.type&&m.cell===cell&&(m.type==='place'?m.color===selection.color:m.id===selection.id)):null}
 function chooseCell(i){const m=selectedMove(i);if(m)act(m);}
 function renderBoard(){
  const p=s.players[watch],ts=[];board.dataset.selecting=String(!!sel&&human());boardLabel.textContent=(watch===me()?'내 보드':(playerInfo(p.seat)?.name??'상대')+' 보드')+' · '+score(p,s.side)+'점';
  for(let i=0;i<23;i++){const st=p.board[i],cube=p.cubes[i],n=cells[i];n.dataset.occupied=String(st.length>0);n.dataset.legal=String(!!selectedMove(i));n.dataset.locked=String(cube!==null);n.setAttribute('aria-label',(i+1)+'번 칸 '+st.map(c=>labels[c]).join(' ') +(cube!==null?' '+names[cube]:''));
   for(let j=0;j<4;j++){const a=anchors.get(i+':'+j),visible=j===3?cube!==null:j<st.length;a.hidden=!visible;if(j===3)a.style.top='calc(50% + '+(9-(st.length-1)*17-24)+'px)';if(!visible)continue;
    const type=j===3?(CARDS[cube].spirit?'spirit':'cube'):'land'+st[j];ts.push({id:'b'+watch+'-'+i+'-'+j,type,quantity:1,location:{boardId:'harmonies',anchorId:i+':'+j},visibility:'public',interactive:false});}
  }
  const applied=tokens?.setView({revision:++tokenRev,zones:[],tokens:ts.concat(trayPieces)},{animate:false})?.applied;
  if(!applied){for(const a of anchors.values())a.replaceChildren();for(const t of ts){const a=anchors.get(t.location.anchorId),n=e('div','hm-fallback-token',t.type.startsWith('land')?labels[+t.type.slice(4)].slice(0,1):'•');const land=t.type.startsWith('land'),img=tokenImage(land?'land':'cube',land?+t.type.slice(4):t.type==='spirit'?2:1);if(img){n.replaceChildren(img);n.style.cssText='background:none;box-shadow:none'}else n.style.backgroundColor=land?colors[+t.type.slice(4)]:'#eea14b';a.append(n)}for(const t of trayPieces){const a=trayAnchors.get(t.location.anchorId);a.replaceChildren(dot(+t.type.slice(5)))}}
 }
 function renderCards(){
  const p=s.players[watch],mine=watch===me(),ls=legal(),wanted=new Set(),zones=[];
  function slot(dest,key,id,placed,mode,move){
   wanted.add(key);let rec=cardSlots.get(key);
   if(!rec){const wrap=e('div','hm-card'),mount=e('div','hm-card-mount'),action=btn('',()=>{const r=cardSlots.get(key);if(!r||r.id==null)return;if(r.mode==='held'){sel={type:'settle',id:r.id};refreshSelection()}else if(r.move)act(r.move)},'hm-action');wrap.append(mount,action);dest.append(wrap);rec={wrap,mount,action,handle:cardKit.mountZone(mount,{id:key})};cardSlots.set(key,rec);}
   Object.assign(rec,{id,placed,mode,move});
   const {wrap,action}=rec;wrap.dataset.empty=String(id===null);wrap.dataset.sel=String(sel?.type==='settle'&&sel.id===id);
   action.hidden=id===null||mode==='held'&&!mine;action.disabled=id===null||(mode==='held'?!ls.some(m=>m.type==='settle'&&m.id===id):!ls.some(m=>same(m,move)));
   action.textContent=id===null?'':mode==='draft'?'가져오기':mode==='spirit'?'선택':placed>=CARDS[id].points.length?'완료':placed+'/'+CARDS[id].points.length+' 배치';
   if(id!==null&&mode==='held'&&mine){action.dataset.drag='settle';action.dataset.id=String(id);}else{delete action.dataset.drag;delete action.dataset.id;}
   if(wrap.parentElement!==dest)dest.append(wrap);
   zones.push({id:key,role:mode==='draft'?'market':'collection',layout:'row',order:'locked',selection:'single',inspect:'front',minCardPx:32,preferredCardPx:180,gap:0,padding:0,lift:0,cards:id===null?[]:[{id:'a'+id,face:'front',definitionId:'a'+id,selectable:true,data:{placed}}]});
  }
  s.display.forEach((id,i)=>slot(marketCards,'market-'+i,id,0,'draft',{type:'draft',slot:i}));
  if(mine&&p.spiritOffer.length)p.spiritOffer.filter(id=>id!==null).forEach(id=>slot(held,'held-'+id,id,0,'spirit',{type:'spirit',id}));else p.cards.forEach(c=>slot(held,'held-'+c.id,c.id,c.placed,'held',null));
  for(const [key,r] of cardSlots)if(!wanted.has(key)){r.handle.dispose();r.wrap.remove();cardSlots.delete(key)}
  held.dataset.empty=String(![...wanted].some(k=>k.startsWith('held-')));
  if(!cardKit.setView({revision:++cardRev,zones}))console.warn('Harmonies card projection rejected');
  cardKit.refreshLayout();
 }
 function refreshSelection(){renderBoard();for(const [key,r] of cardSlots){const selected=r.mode==='held'&&sel?.type==='settle'&&sel.id===r.id;r.wrap.dataset.sel=String(selected);cardKit.setSelection(key,selected?['a'+r.id]:[]);}for(const b of pending.querySelectorAll('[data-color]'))b.dataset.sel=String(sel?.type==='place'&&+b.dataset.color===sel.color);}
 // Offline placement history is optional local UI metadata; no new network moves or rule/AI changes.
 function terrainHistory(){
  const h=s?.uiTerrainUndo;
  return !net&&h&&h.turn===s.turns&&h.seat===currentSeat(s)&&Array.isArray(h.steps)?h:null;
 }
 function terrainUndoKind(){
  if(!human()||net||!s.taken||!s.pending.length)return null;
  const h=terrainHistory();if(!h)return null;
  const p=s.players[s.active],last=h.steps.at(-1);
  if(last){const st=p.board[last.cell];return st?.length===last.height&&st.at(-1)===last.color&&p.cubes[last.cell]===null?'place':null;}
  return Number.isInteger(h.slot)&&s.pending.length===3&&s.market[h.slot]?.length===0?'take':null;
 }
 function undoTerrain(){
  const kind=terrainUndoKind();if(!kind)return;
  const h=terrainHistory(),p=s.players[s.active];
  if(kind==='place'){const last=h.steps.pop();p.board[last.cell].pop();s.pending.splice(Math.min(last.pendingIndex,s.pending.length),0,last.color);sel={type:'place',color:last.color};}
  else{s.market[h.slot]=s.pending.slice();s.pending=[];s.taken=false;sel=null;delete s.uiTerrainUndo;}
  render();save();
 }
 function render(){
  if(dead||!s)return;rev++;deckBadge.replaceChildren();const back=tokenImage('back',1);if(back)deckBadge.append(back);deckBadge.append(doc.createTextNode(String(s.deck.length)));deckBadge.title='남은 동물 카드';market.replaceChildren();pending.replaceChildren();actions.replaceChildren();trayDock.dataset.pending=String(s.pending.length>0);trayDock.dataset.stage=!human()?'waiting':s.taken&&!s.pending.length?'placed':'choose';trayAnchors.clear();trayPieces.length=0;
  s.players.forEach((p,i)=>{
   let r=seatNodes.get(p.seat);
   if(!r){const b=btn('',()=>{watch=s.seats.indexOf(p.seat);sel=null;render()},'hm-seat'),portrait=e('div','hm-portrait'),info=e('div','hm-seat-info'),name=e('span','hm-seat-name'),total=e('b','hm-seat-score'),sub=e('small','hm-seat-sub');const avatar=ctx.avatar?.(p.seat,'css');if(avatar?.nodeType)portrait.append(avatar);info.append(name,total,sub);b.append(portrait,info);ctx.ui?.role?.(b,'panel-player');ctx.ui?.role?.(total,'counter-score');seats.append(b);r={b,name,total,sub};seatNodes.set(p.seat,r);}
   const {b,name,total,sub}=r;b.dataset.watch=String(watch===i);b.dataset.active=String(s.active===i&&!s.over);name.textContent=p.seat===mySeat?'나':playerInfo(p.seat)?.name??'AI';const v=score(p,s.side);if(ctx.numberMotion?.bind)ctx.numberMotion.bind(total,'hm-score-'+p.seat,v,{tier:'standard',semanticRole:'score-total',minDigits:3,suffix:'점',popup:false});else total.textContent=v+'점';sub.textContent=p.cubes.filter(c=>c!==null).length+'마리 · '+p.board.filter(c=>!c.length).length+'칸';b.setAttribute('aria-label',name.textContent+' 보드 '+v+'점');
  });
  const ls=legal();s.market.forEach((g,slot)=>{const b=btn('',()=>act({type:'take',slot}),'hm-group');b.disabled=!ls.some(m=>m.type==='take'&&m.slot===slot);b.dataset.empty=String(!g.length);g.forEach((c,j)=>trayPiece(b,'m'+slot+'-'+j,c));b.setAttribute('aria-label',g.map(c=>labels[c]).join(' '));market.append(b);});
  for(const c of new Set(s.pending)){const b=btn('',()=>{sel={type:'place',color:c};refreshSelection()},'hm-pick');trayPiece(b,'p'+c,c);b.append(doc.createTextNode('×'+s.pending.filter(x=>x===c).length));b.disabled=!ls.some(m=>m.type==='place'&&m.color===c);b.dataset.drag='place';b.dataset.color=String(c);pending.append(b);}
  status.textContent=s.over?'게임 종료':waiting?'상대 응답 대기':lost?'연결 끊김':(s.finalRound?'마지막 ':'')+s.round+'라운드 · '+(currentSeat(s)===mySeat?'내 차례':playerInfo(currentSeat(s))?.name??'상대')+(s.pending.length?' · 남은 토큰 '+s.pending.length:'');
  actions.append(status);const undoKind=terrainUndoKind();if(undoKind){const u=btn(undoKind==='take'?'↶ 선택 취소':'↶ 배치 취소',undoTerrain,'hm-undo');ctx.ui?.role?.(u,'button-secondary');actions.append(u)}
  if(watch!==me())actions.append(btn('내 보드',()=>{watch=me();sel=null;render()}));
  if(ls.some(m=>m.type==='discard')){const b=btn('카드 버리기',()=>{const d=open('버릴 카드 선택');for(const m of ls.filter(m=>m.type==='discard'))d.append(btn(names[s.display[m.slot]],()=>{closeOverlay();act(m)}));});actions.append(b)}
  const end=btn('턴 종료',()=>act({type:'end'}),'hm-end');end.disabled=!ls.some(m=>m.type==='end');ctx.ui?.role?.(end,'button-primary');actions.append(end);
  if(s.pending.length&&human()&&(!sel||sel.type==='place'&&!ls.some(m=>m.type==='place'&&m.color===sel.color))){const first=ls.find(m=>m.type==='place');sel=first?{type:'place',color:first.color}:null;}
  renderCards();refreshSelection();const active=s.over?null:currentSeat(s);if(active!==standingSeat){if(standingSeat!==null)ctx.standingAvatars?.set(standingSeat,0);if(active!==null)ctx.standingAvatars?.set(active,2);standingSeat=active;}resize();
 }
 function speak(seat,key='round.complete',fallback='good'){const line=ctx.dialogue?.say?.(seat,key,{eventId:'hm:'+event,fallback});if(!line)return;speech.textContent=(playerInfo(seat)?.name??'AI')+' · '+line;speech.hidden=false;clearTimeout(speechTimer);speechTimer=setTimeout(()=>speech.hidden=true,ctx.readMs?.(line)??2200);if(host)net.note?.('say',{seat,text:line});}
 function save(){if(guest)return;if(host)net.publish(s);else if(!s.over)ctx.autosave?.(clone(s))}
 function finish(){if(dead||finished||!s?.over||guest&&!endRes)return;finished=true;const r=endRes??result(s);ctx.standingAvatars?.finish(r);const p=open('최종 점수',false);for(const x of r.ranking){p.append(detailRow(x.rank+'위 · '+(playerInfo(x.seat)?.name??'플레이어'),x.score+'점'));const d=r.scores?.find(a=>a.seat===x.seat)?.detail;if(d)p.append(e('small','',Object.entries(d).map(([k,v])=>scoreNames[k]+' '+v).join(' · ')))}if(r.suns!==undefined)p.append(detailRow('태양',r.suns+'개'));const done=btn('결과 기록',()=>{done.disabled=true;ctx.finish?.(r)});ctx.ui?.role?.(done,'button-primary');p.append(done);if(host)net.end(r);}
 function act(m,isBot=false,reason='',dragged=false,remote=false){
  if(dead||!s||s.over||(!isBot&&!remote&&!human())||!legalMoves(s).some(x=>same(x,m)))return false;
  if(guest){waiting=true;sel=null;let promise=null;if(dragged)promise=new Promise((resolve,reject)=>{ack={resolve,reject}});const ok=net.move(m);if(!ok){waiting=false;ack?.resolve(false);ack=null;}render();return promise??!!ok;}
  clearTimeout(timer);timer=null;const seat=currentSeat(s),actor=s.active,before=score(s.players[actor],s.side);
  const localUndo=!net&&!isBot&&!remote&&seat===mySeat;
  const pendingIndex=localUndo&&m.type==='place'?s.pending.indexOf(m.color):-1;
  const oldHistory=localUndo?terrainHistory():null;
  applyMove(s,m,ctx.rng);
  if(localUndo&&m.type==='take')s.uiTerrainUndo={turn:s.turns,seat,slot:m.slot,steps:[]};
  else if(localUndo&&m.type==='place'&&s.pending.length){const h=oldHistory??{turn:s.turns,seat,slot:null,steps:[]};h.steps.push({cell:m.cell,color:m.color,pendingIndex,height:s.players[actor].board[m.cell].length});s.uiTerrainUndo=h;}
  else if(m.type==='settle'||m.type==='place'||m.type==='end'||m.type==='discard'||m.type==='take')delete s.uiTerrainUndo;
  event++;const after=score(s.players[actor],s.side);sel=null;
  if(s.active!==actor)watch=me();render();save();if(m.type==='draft'||m.type==='spirit')fx?.sfx?.('card.draw',{eventId:'hm:draw:'+event});
  if(m.type==='place'||m.type==='settle'){const target=watch===actor?cells[m.cell]:seats.children[actor];if(target){if(watch===actor)void fx?.play?.('nature',{el:target,kind:m.type==='settle'?'life':(['','ripple','stone','earth','leaf','petal','earth'][m.color]||'grass'),power:m.type==='settle'?1.2:.8,eventId:'hm:nature:'+event});fx?.sfx?.(m.type==='place'?'tile.place':'place',{eventId:'hm:'+event});}if(after!==before)ctx.numberMotion?.popup?.(seats.children[actor],after-before,{art:true,kind:'score'});}
  if(m.type==='settle'){ctx.standingAvatars?.set(seat,1);if(isBot)speak(seat,'habitat.complete','good');}else if(isBot&&m.type==='end')speak(seat,'round.complete','start');if(s.over)finish();else schedule();return true;
 }
 function schedule(){clearTimeout(timer);timer=null;if(dead||guest||!s||s.over)return;const seat=currentSeat(s),p=playerInfo(seat);if(seat===mySeat||host&&net.isRemote(seat))return;timer=setTimeout(()=>{timer=null;if(dead||guest||s.over||currentSeat(s)!==seat||host&&net.isRemote(seat))return;try{const choice=botChoose(s,p?.traits??{},ctx.rng);act(choice.move,true,choice.reason)}catch(err){status.textContent='AI 오류: '+err.message;}},ctx.delay?.(160)??160);}
 let drag=BoardDrag.mount(root,{selector:'[data-drag]',enabled:human,revision:()=>rev,source:n=>n.dataset.drag==='place'?{type:'place',color:+n.dataset.color}:{type:'settle',id:+n.dataset.id},target:p=>hit(p),validate:(d,i)=>i!==null&&!!selectedMove(i,d),ghost:d=>d.type==='place'?dot(d.color):e('div','hm-fallback-token','◆'),ghostSize:()=>({width:44,height:44}),preview:(_d,i,v)=>{cells.forEach((n,j)=>n.classList.toggle('hm-hover',j===i&&v.ok))},commit:(d,i)=>{const m=selectedMove(i,d);return m?act(m,false,'',true):false},end:()=>cells.forEach(n=>n.classList.remove('hm-hover')),touchLift:8});
 function start(options){if(guest)return;s=newGame({players,rng:ctx.rng,options});watch=me();setup.hidden=true;layout.hidden=false;render();camera.reset();drawCamera();save();schedule()}
 function setupUI(){setup.replaceChildren(e('h3','','하모니즈'),e('p','','보드 면과 자연의 정령을 선택해.'));const select=e('select');for(const side of ['A','B']){const o=e('option','',side==='A'?'A면 · 강':'B면 · 섬');o.value=side;select.append(o)}const lab=e('label'),check=e('input');check.type='checkbox';lab.append(check,doc.createTextNode(' 자연의 정령'));const startBtn=btn('시작',()=>start({side:select.value,spirits:check.checked}));ctx.ui?.role?.(startBtn,'button-primary');setup.append(select,lab,startBtn)}
 function receive(v,r){if(dead||!v||r<lastNet)return;waiting=false;lost=false;if(r===lastNet){if(s)render();return;}lastNet=r;ack?.resolve(true);ack=null;if(drag.needsSync)drag.reconcile();if(v.setup){setup.hidden=false;layout.hidden=true;setup.textContent='방장이 게임을 준비 중';return;}s=v;watch=me();sel=null;setup.hidden=true;layout.hidden=false;render();if(s.over)finish();}
 if(host){offs.push(net.onMove((seat,m)=>{if(dead||!net.isRemote(seat)||!remoteMoveOK(s,seat,m))return false;return act(m,false,'',false,true)}),net.on('lost',schedule),net.on('restored',schedule));}
 if(guest){offs.push(net.on('view',receive),net.on('reject',()=>{waiting=false;ack?.resolve(false);ack=null;if(s)render()}),net.on('end',r=>{endRes=r;finish()}),net.on('lost',()=>{lost=true;waiting=false;ack?.reject(new Error('connection lost'));ack=null;if(s)render()}),net.on('restored',()=>{lost=false;if(s)render()}),net.on('note',(type,d)=>{if(type==='say'&&d?.text){speech.textContent=(playerInfo(d.seat)?.name??'AI')+' · '+String(d.text).slice(0,200);speech.hidden=false;clearTimeout(speechTimer);speechTimer=setTimeout(()=>speech.hidden=true,2200)}}));endRes=net.result;receive(net.view,net.rev);}
 else if(s){watch=me();setup.hidden=true;layout.hidden=false;render();save();if(s.over)finish();else schedule()}else{setupUI();if(host)net.publish({setup:true,n:players.length})}
 return {destroy(){dead=true;ack?.resolve(false);ack=null;clearTimeout(timer);clearTimeout(speechTimer);for(const off of offs)try{off?.()}catch{}ro?.disconnect();gestures.destroy();drag.destroy();tokens?.destroy();cardKit.dispose();fx?.cancel?.();root.remove()}};
}
export default {meta,newGame,currentSeat,isOver,legalMoves,applyMove,botChoose,result,mount,viewFor,remoteMoveOK};
