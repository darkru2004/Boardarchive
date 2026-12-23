import {attachCardUiPreset} from '../../sdk/src/card-ui-presets.js';
// Shared UNO family game mount.
// CardKit owns all card presentation and card-motion; BoardDrag owns drag input.
import {createCardKit} from '../../sdk/src/card-kit.js';
import {createCardFXAdapter,createCardArtPool} from '../../sdk/src/card-adapters.js';
import {createCardRenderer} from '../../sdk/src/card-renderer.js';
import {BoardDrag} from '../../sdk/src/board-drag.js';
import {createUnoFamilyArt} from './uno-family-art.js';
const A={width:5,height:7};
const CN={red:'빨강',yellow:'노랑',green:'초록',blue:'파랑'};
const PAL={red:'#d53746',yellow:'#d8a018',green:'#218957',blue:'#3274c6'};
const PACKS={stack:'스택',reverse:'리버스',swap:'스왑',speed:'스피드',billie:'빌리 아일리시',defense:'디펜스'};
const NAMES={skip:'스킵',reverse:'방향 전환',draw2:'+2',draw4:'+4',wild:'와일드',wild4:'와일드 +4',stack1:'스택 +1',stack2:'스택 +2',wildStack3:'와일드 스택 +3',wildStackNumber:'와일드 랜덤 스택',reverseDraw2:'리버스 +2',reverseSkip:'리버스 스킵',wildPowerReverse:'파워 리버스',wildNoU:'NO U',swap1:'한 장 교환',refreshHand:'손패 새로 뽑기',wildForceTrade:'두 손패 교환',wildPassHands:'손패 돌리기',wildDoubleSpeed:'스피드 +2',revealHands:'손패 공개',wildPassColor:'색상 카드 전달',trickWild:'트릭 와일드',wildColorChallenge:'색상 챌린지',wildBlock:'방어',wildBlockRebound:'반격 +1',wildBlockDeflect:'벌칙 넘기기',wildRedirect:'대상 지정',wildDraw2:'와일드 +2',wildDraw4:'와일드 +4',wildSkip:'와일드 스킵',wildSkip2:'두 명 스킵',wildReverse:'와일드 리버스',wildTargetDraw2:'대상 +2',wildForcedSwap:'손패 교환',skipEveryone:'전원 스킵',discardAll:'같은 색 전부 버리기',wildReverseDraw4:'리버스 +4',wildColorRoulette:'색상 룰렛',wildDraw6:'와일드 +6',wildDraw10:'와일드 +10',wildDiscardAll:'색상 전부 버리기',wildReverseDraw8:'리버스 +8',wildFinalAttack:'최후의 공격',wildSuddenDeath:'서든데스',doubleDraw2:'더블 +2'};
const ACTION={color:'색상 선택',draw:'카드 뽑기',discard:'버린 카드 가져오기',pass:'턴 종료',crash:'스피드 실패',accept:'벌칙 수락',challenge:'이의 제기',declare:'UNO!',catch:'UNO 적발',spin:'룰렛 돌리기',continue:'계속',noGroup:'버리지 않기',group:'종류 선택',pick:'카드 선택',unpick:'선택 취소',commit:'버리기 확정',warTop:'맨 위 카드 선택',nextRound:'다음 라운드',mercy:'생존 코인 사용',eliminate:'탈락 수락',coinSetup:'코인 선택',roulette:'색상 선택',showColor:'색상 공개',failColor:'해당 색 없음',reveal:'뒤집기',replace:'교체',reject:'뽑은 카드 버리고 뒤집기',clear:'열 제거',end:'턴 종료',double:'공격 대상 선택',done:'정산 확정',raceClaim:'UNO SPIN!'};
const WHEEL={almost:'2장만 남기기',number:'같은 숫자 버리기',color:'같은 색 버리기',red:'빨강까지 뽑기',blue:'파랑까지 뽑기',trade:'손패 교환',show:'손패 공개',war:'숫자 대결',race:'UNO SPIN 외치기'};
const LABEL={play:'카드 내기',drawn:'뽑은 카드 선택',reaction:'공격 대응',stack:'누적 공격 대응',forced:'뽑은 카드 제출',overflow:'25장 탈락 위기',coinSetup:'코인 선택',roulette:'색상 선택',color:'색상 선택',colorChallenge:'색상 챌린지',spin:'룰렛 차례',wheelGroup:'버릴 종류 선택',wheelSelect:'버릴 카드 선택',warTop:'대결 결과',race:'UNO SPIN!',show:'손패 공개',setup:'첫 카드 공개',draw:'카드 가져오기',replace:'카드 교체',post:'열 제거 또는 턴 종료',action:'공격 대상 선택',finalClear:'최종 열 제거',roundEnd:'라운드 종료'};
const key=id=>'card:'+String(id);
const type=c=>[c.set||'classic',c.color||'wild',c.kind,c.speed||0,c.spin?'spin':'',c.replay?'replay':'',c.points??''].join(':');
const css=`
.uf-wheel img{width:clamp(54px,13vh,104px);aspect-ratio:1;object-fit:contain;display:block}.uf-wheel:not([hidden]){display:flex;align-items:center;gap:6px}.uf-wheel span{max-width:120px;font-size:12px;font-weight:750}

.uf-root{--uf-accent:var(--acc,#ffda72);position:relative;box-sizing:border-box;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:6px;height:calc(100vh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:0;max-height:none;width:100%;overflow:hidden;padding:6px;color:#fff;background:radial-gradient(ellipse at center,var(--tb,#215d46),var(--tb2,#112e25));isolation:isolate}
.uf-root *{box-sizing:border-box;min-width:0}.uf-root button{font:inherit;cursor:pointer}.uf-root button:disabled{cursor:default;opacity:.55}.uf-top,.uf-info,.uf-tools{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap}.uf-info{font-size:12px}.uf-top strong{font-size:14px}.uf-btn{min-height:40px;padding:5px 10px;border:1px solid #ffffff50;border-radius:8px;background:#142e25;color:#fff;font-weight:650;white-space:normal}.uf-btn.active,.uf-btn.primary{background:#f6d778;color:#211807;border-color:#e7c35a}
.uf-seats{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:4px;max-height:122px;overflow:auto}.uf-seat{display:flex;align-items:center;gap:4px;position:relative;padding:4px;border-radius:8px;background:#0003;border:1px solid transparent;min-height:36px}.uf-seat.on{border-color:#ffdb65;background:#ffffff14}.uf-seat.out{opacity:.5}.uf-av{width:26px;height:26px;flex:none;overflow:hidden;border-radius:50%}.uf-seat-name{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.uf-seat-value{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}.uf-seat-copy{flex:1}.uf-bubble{position:absolute;left:4px;right:4px;top:100%;padding:4px;border-radius:4px;background:#1d3029;z-index:4;pointer-events:none;font-size:11px}
.uf-center{display:grid;align-content:center;justify-items:center;min-height:0;overflow:hidden;gap:6px}.uf-piles{display:grid;grid-template-columns:repeat(2,minmax(76px,130px));justify-content:center;gap:16px;width:100%}.uf-piles.held{grid-template-columns:repeat(3,minmax(62px,106px));gap:6px}.uf-pile{width:100%;min-height:0}.uf-pile .ba-card-zone-header{font-size:11px;white-space:nowrap}.uf-pile .ba-card-zone{background:transparent}.uf-status{font-size:13px;font-weight:700;text-align:center;min-height:18px}.uf-wheel{font-size:14px;background:#142e25;border:1px solid #ffdb65;border-radius:12px;padding:6px 10px;text-align:center;max-width:95%}.uf-own{min-height:0;padding:3px;display:grid;gap:3px;overflow:hidden}.uf-own .ba-card-zone-header{font-size:12px}.uf-own .ba-card-zone{background:none}.uf-card .ba-card-body{border:2px solid #fff7e3}.uf-root .ba-card-body{border:2px solid #fff7e3}.uf-root .ba-card-hand-item:focus-visible{outline:2px solid #ffd369;outline-offset:1px}.uf-root button.ba-card-hand-item{touch-action:none;cursor:grab}.uf-root .ba-card-hand-selected .ba-card-body{outline:2px solid #ffd369;outline-offset:1px}.uf-actions{display:flex;flex-wrap:wrap;gap:4px;max-height:120px;overflow:auto;align-content:start}.uf-actions .uf-btn{flex:1 0 auto}.uf-sheet{position:absolute;z-index:20;left:5px;right:5px;bottom:5px;max-height:70%;overflow:auto;padding:10px;border:1px solid #ffdb65;border-radius:12px;background:#172f26;box-shadow:0 -6px 24px #0009}.uf-sheet[hidden]{display:none}.uf-sheet h3{font-size:15px;margin:0 0 8px}.uf-sheet .uf-actions{max-height:none}.uf-config{position:absolute;inset:0;z-index:30;background:#142e25;display:grid;place-items:center;padding:12px;overflow:auto}.uf-config[hidden]{display:none}.uf-config-box{width:min(100%,400px);display:grid;gap:8px}.uf-config-row{display:flex;gap:8px;align-items:center;min-height:42px;padding:4px 8px;background:#fff1;border-radius:8px}.uf-config-row input{width:20px;height:20px}.uf-grid{width:100%;overflow:auto;min-height:0}.uf-grid .ba-card-zone-header{display:none}.uf-grid .ba-card-zone-body{min-height:0}.uf-coins{display:flex;gap:3px;align-items:center}.uf-token{min-width:44px;min-height:44px}.uf-note{font-size:11px;color:#d9e6df}.uf-log{display:grid;gap:4px;font-size:13px;max-height:50vh;overflow:auto}.uf-drag-over{outline:2px solid #ffdb65;border-radius:9px}
@media(max-height:600px){.uf-seats{max-height:80px}.uf-seat{min-height:28px}.uf-av{width:20px;height:20px}.uf-root{gap:3px;padding:3px}.uf-btn{min-height:36px;padding:3px 6px}.uf-actions{max-height:90px}.uf-piles{gap:6px}.uf-wheel{padding:3px}.uf-info{font-size:11px}}


/* Family-only geometry; shared CardKit styles are attached for this mount. */
.uf-root{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto auto}
.uf-root .uf-top{padding-right:40px;flex-wrap:nowrap}
.uf-root .uf-top>strong{flex:1;min-width:0;overflow-wrap:anywhere}
.uf-root .uf-tools{flex:0 0 auto;flex-wrap:nowrap;gap:4px}
.uf-root .uf-tools .uf-btn{min-height:34px;padding:3px 6px;font-size:12px}
.uf-root .uf-seats{grid-template-columns:repeat(var(--uf-seat-cols,3),minmax(0,1fr));max-height:none;overflow:hidden}
.uf-root .uf-center{grid-template-columns:minmax(0,1fr);align-content:safe center;width:100%}
.uf-root .uf-center>[hidden],.uf-root .uf-coins:empty{display:none!important}
.uf-root .uf-piles{grid-template-columns:repeat(2,minmax(0,130px));align-items:start;gap:clamp(8px,4vw,24px)}
.uf-root .uf-piles.held{grid-template-columns:repeat(3,minmax(0,106px));gap:6px}
.uf-root .uf-pile .ba-card-zone-header{min-height:20px;padding:0 4px}
.uf-root .uf-pile .ba-card-zone-decor{padding:14px 0 8px}
.uf-root .uf-pile .ba-card-zone-decor>.ba-card{width:min(100%,var(--uf-pile-w,84px))}
.uf-root .uf-own{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;align-content:start;width:100%;padding:4px}
.uf-root .uf-hand-host{width:100%;min-width:0;min-height:0}
.uf-root .uf-own .ba-card-zone-header{display:none}
.uf-root .ba-card-hand,.uf-root .ba-card-zone-body,.uf-root .ba-card-zone-hand{width:100%;min-width:0}
.uf-root .ba-card-hand{overflow-x:auto;overflow-y:hidden}
.uf-root .ba-card-hand-item{margin:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;min-width:0!important;min-height:0!important}
.uf-root .ba-card-body{border:0}



.uf-root .uf-actions{min-height:40px}
@media(max-width:600px){.uf-root .uf-seat{min-height:30px;padding:3px;gap:3px}.uf-root .uf-av{width:23px;height:23px}.uf-root .uf-seat-value{font-size:12px}.uf-root .uf-seat-name{font-size:10px}.uf-root .uf-actions .uf-btn{min-height:38px}}
@media(max-height:520px){.uf-root .uf-seat{min-height:24px}.uf-root .uf-tools .uf-btn{min-height:28px}.uf-root .uf-top{gap:3px}.uf-root .uf-actions .uf-btn{min-height:30px}}
/* All front definitions have a fixed sequence: frame, face, corner-top, corner-bottom, optional modifiers. */
.uf-root .ba-card[data-face=front] .ba-card-layer:nth-of-type(5){transform:rotate(180deg)}






.uf-root .uf-own .ba-card-hand-item:not(button) .ba-card{filter:brightness(.72)}
.uf-root .uf-own button.ba-card-hand-item .ba-card{filter:drop-shadow(0 0 3px #ffd66c)}

/* P1/P2: UNO family table stage; geometry only, existing art and CardKit retained. */
.uf-root.uf-orbit{grid-template-rows:auto minmax(0,1fr) auto auto;gap:4px;padding:5px}
.uf-root.uf-orbit .uf-stage{position:relative;isolation:isolate;min-height:0;display:grid;grid-template: minmax(0,1fr)/minmax(0,1fr);overflow:hidden}

.uf-root.uf-orbit .uf-seats{position:absolute;inset:0;display:block;z-index:2;overflow:visible;pointer-events:none}
.uf-root.uf-orbit .uf-seat{position:absolute;left:var(--seat-x);top:var(--seat-y);transform:translate(-50%,-50%);width:clamp(56px,19vw,105px);height:auto;min-height:0;display:grid;grid-template-columns:1fr;justify-items:center;gap:1px;padding:0 2px;pointer-events:auto;background:none!important;border:0!important;box-shadow:none!important;outline:0!important;border-radius:0!important;color:#fff}
.uf-root.uf-orbit .uf-seat .uf-av{width:clamp(46px,15vw,76px);height:clamp(46px,8.5dvh,78px);border-radius:9px;display:grid;place-items:center;overflow:visible;position:relative}
.uf-root.uf-orbit .uf-seat>.uf-av>.av:not(#_):not(#_){display:grid!important;place-items:center;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:100%;max-height:100%;flex:none!important;margin:0!important;aspect-ratio:auto!important;background-size:cover;background-position:center;background-repeat:no-repeat;filter:drop-shadow(0 2px 3px #0008)}
.uf-root.uf-orbit .uf-seat>.uf-av>.av:is(.ba-profile-standing,[data-ba-standing]):not(#_):not(#_){border-radius:0!important;background-color:transparent!important;background-size:contain!important;background-position:center bottom!important;background-repeat:no-repeat!important;box-shadow:none!important}
.uf-root.uf-orbit .uf-seat .uf-av :is(.ba-profile-standing,[data-ba-standing]){max-width:100%;max-height:100%;object-fit:contain}
.uf-root.uf-orbit .uf-seat.on .uf-av{filter:drop-shadow(0 0 6px #ffd46f) drop-shadow(0 0 10px #ffb44477)}
.uf-root.uf-orbit .uf-seat-copy{max-width:100%;display:grid;justify-items:center;gap:0}
.uf-root.uf-orbit .uf-seat-name{max-width:100%;font-size:clamp(10px,2.8vw,13px);font-weight:800;line-height:1.15;padding:2px 4px;border-radius:5px;background:#152d35dd;text-shadow:0 1px 2px #000;color:#fff;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.uf-root.uf-orbit .uf-seat.on .uf-seat-name{background:#f3d06d;color:#39280f;text-shadow:none}
.uf-root.uf-orbit .uf-seat-value{position:absolute;right:1px;top:0;padding:2px 4px;min-width:20px;background:#234d66;color:white;border:1px solid #ffffff7a;border-radius:5px;font-size:11px;line-height:1.15;box-shadow:0 2px 3px #0005}
.uf-root.uf-orbit .uf-seat[data-one="true"] .uf-seat-value{background:#b32f36;color:#fff0c7;box-shadow:0 0 6px #ffc14d}
.uf-root.uf-orbit .uf-seat-fan{position:relative;width:38px;height:25px;display:flex;justify-content:center;margin-top:2px;pointer-events:none}
.uf-root.uf-orbit .uf-seat-fan i{display:block;width:18px;height:25px;flex:none;margin:0 -4px;border-radius:3px;background:var(--uf-back-art,#293e48) center/100% 100% no-repeat;box-shadow:0 1px 2px #0007;transform:rotate(calc((var(--fan-i) - 1)*11deg))}
.uf-root.uf-orbit .uf-seat.me .uf-seat-fan{display:none}
.uf-root.uf-orbit .uf-center{position:relative;align-self:center;justify-self:center;width:57%;min-width:0;overflow:visible;gap:4px;z-index:1}
.uf-root.uf-orbit .uf-center .uf-piles{grid-template-columns:repeat(2,minmax(0,var(--uf-pile-w,84px)));gap:clamp(5px,2vw,15px);width:100%;isolation:isolate;position:relative;align-items:center}
.uf-root.uf-orbit .uf-pile .ba-card-zone-decor{padding:3px 0 7px}
.uf-root.uf-orbit .uf-pile .ba-card-zone-header{justify-content:center;font-size:10px;padding:0;min-height:15px;gap:2px}
.uf-root.uf-orbit .uf-pile .ba-card-zone-count{margin:0}
.uf-root.uf-orbit .uf-route{position:absolute;inset:-8% -7%;width:114%;height:116%;color:#fbdc8880;z-index:-1;pointer-events:none;filter:drop-shadow(0 0 3px #ffd37f55)}
.uf-root.uf-orbit .uf-route.ccw{transform:scaleX(-1)}
.uf-root .uf-color{display:flex;align-items:center;justify-content:center;gap:5px;font-size:12px;font-weight:800;line-height:1.25}
.uf-root .uf-color-dot{width:20px;height:20px;border:2px solid #fff8;border-radius:50%;background:var(--uf-current,#808a8a);box-shadow:0 2px 4px #0005}
.uf-root .uf-color[hidden],.uf-root .uf-route[hidden]{display:none!important}
.uf-root.uf-orbit .uf-status{font-size:clamp(11px,3.1vw,15px);line-height:1.3;min-height:0;max-width:100%;color:#fff3d1;text-shadow:0 1px 3px #000}
.uf-root.uf-orbit[data-my-turn="true"] .uf-status{color:#ffe07a}
.uf-root.uf-orbit .uf-own:not(#_):not(#_):not(#_){background:none!important;background-image:none!important;border:0!important;border-image:none!important;box-shadow:none!important;outline:0!important;padding:0 2px!important}
.uf-root.uf-orbit .uf-own::before,.uf-root.uf-orbit .uf-own::after{display:none!important;content:none!important}
.uf-root.uf-orbit .uf-own .ba-card-hand{padding-top:5px}
.uf-root.uf-orbit .uf-own .ba-card-hand-item:not(button) .ba-card{filter:brightness(.84)}
.uf-root.uf-orbit .uf-own button.ba-card-hand-item .ba-card{margin-top:-3px;filter:drop-shadow(0 0 4px #ffde7d)}
.uf-root.uf-orbit .uf-actions{max-height:88px;gap:6px;align-items:center}
.uf-root.uf-orbit .uf-actions .uf-btn:not(#_):not(#_){min-height:44px;border-radius:12px!important;font-size:14px;font-weight:800}
.uf-root.uf-orbit .uf-actions .uf-uno:not(#_):not(#_):not(#_):not(#_){flex:0 0 58px;min-width:58px;width:58px;height:48px;padding:0!important;border:2px solid #ffd879!important;border-radius:50%!important;background:#b62c34!important;background-image:radial-gradient(circle at 36% 24%,#f56c57,#b3212b 65%,#7e1822)!important;color:#fff7cf!important;box-shadow:0 3px 0 #67212a,0 5px 8px #0006!important;text-shadow:0 1px 2px #6b1717}
.uf-root.uf-orbit .uf-actions .uf-uno.active:not(#_):not(#_){box-shadow:0 0 10px #ffe06b,0 3px 0 #67212a!important}
.uf-root.uf-orbit .uf-actions .uf-draw:not(#_):not(#_){flex:1 1 100px;min-height:44px;background:#edc76b!important;color:#30220d!important;border-color:#ffe29c!important}
.uf-root.uf-orbit .uf-actions .uf-accept:not(#_):not(#_){flex:1 1 100px;background:#e2a94e!important;color:#39250f!important}
.uf-root.uf-orbit.uf-compact .uf-stage{grid-template-rows:auto minmax(0,1fr);gap:3px}
.uf-root.uf-orbit.uf-compact .uf-stage::before{display:none}
.uf-root.uf-orbit.uf-compact .uf-seats{position:relative;inset:auto;display:grid;grid-template-columns:repeat(var(--uf-seat-cols,3),minmax(0,1fr));gap:2px;max-height:90px;overflow:auto;pointer-events:auto}
.uf-root.uf-orbit.uf-compact .uf-seat{position:relative;left:auto;top:auto;transform:none;width:100%;grid-template-columns:26px minmax(0,1fr);min-height:32px;align-items:center;gap:2px}
.uf-root.uf-orbit.uf-compact .uf-seat .uf-av{width:25px;height:28px}
.uf-root.uf-orbit.uf-compact .uf-seat .uf-seat-value{position:static;font-size:10px;padding:0 2px}
.uf-root.uf-orbit.uf-compact .uf-seat-fan{display:none}
.uf-root.uf-orbit.uf-compact .uf-center{width:100%;overflow:auto;max-height:100%}
@media(max-height:580px){.uf-root.uf-orbit:not(.uf-compact) .uf-seat .uf-av{height:34px;width:34px}.uf-root.uf-orbit:not(.uf-compact) .uf-seat-fan{height:18px}.uf-root.uf-orbit:not(.uf-compact) .uf-seat-fan i{width:13px;height:18px}.uf-root.uf-orbit .uf-actions .uf-uno:not(#_):not(#_):not(#_):not(#_){height:40px;flex-basis:48px;min-width:48px;width:48px}}
@media(orientation:landscape) and (max-height:520px){.uf-root.uf-orbit .uf-stage{grid-template-rows:auto minmax(0,1fr);gap:2px}.uf-root.uf-orbit .uf-stage::before{display:none}.uf-root.uf-orbit .uf-seats{position:relative;display:grid;grid-template-columns:repeat(var(--uf-seat-cols,5),minmax(0,1fr));max-height:56px;overflow:auto;pointer-events:auto}.uf-root.uf-orbit .uf-seat{position:relative;left:auto;top:auto;transform:none;width:100%;grid-template-columns:24px minmax(0,1fr);gap:2px}.uf-root.uf-orbit .uf-seat .uf-av{width:24px;height:24px}.uf-root.uf-orbit .uf-seat .uf-seat-value{position:static;font-size:10px;padding:0}.uf-root.uf-orbit .uf-seat-fan{display:none}.uf-root.uf-orbit .uf-center{width:100%;overflow:auto;max-height:100%}.uf-root.uf-orbit .uf-actions{max-height:44px}}

/* Portrait table alignment: enlarge slightly and bottom-anchor the image,
   so a cover image can move upward even when there is no vertical crop. */
.uf-root.uf-orbit.uf-table-art{background-size:cover;background-position:center center;background-repeat:no-repeat}
@media(orientation:portrait) and (max-aspect-ratio:3/5){
 .uf-root.uf-orbit.uf-table-art{background-size:auto 105%;background-position:center bottom}
}

.uf-countdown{font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.2;background:#142e25e8;color:#fff;padding:4px 9px;border-radius:999px;white-space:nowrap}.uf-countdown[data-warning="true"]{background:#a53324;color:#fff}.uf-countdown[hidden]{display:none}
`;
export function mountFamily(game,container,ctx,{kind,definitions,options={}}){
 const doc=container.ownerDocument,win=doc.defaultView,root=doc.createElement('div');root.className='uf-root g-'+game.meta.id+(kind==='golf'?'':' uf-orbit');
 const node=(tag,cls,text)=>{const el=doc.createElement(tag);el.className=cls;if(text!=null)el.textContent=text;return el;};
 const append=(p,tag,cls,text)=>{const e=node(tag,cls,text);p.append(e);return e;};
 const button=(p,label,fn,primary=false)=>{const b=append(p,'button','uf-btn'+(primary?' primary':''),label);b.type='button';b.dataset.uiRole=primary?'button-primary':'button-secondary';b.addEventListener('click',fn);return b;};
 const st=node('style','',css+(kind!=='golf'?FAMILY_PARTY_CSS:GOLF_PARTY_CSS));container.replaceChildren(st,root);
 if(ctx.theme){root.style.setProperty('--tb',ctx.theme.table||'#215d46');root.style.setProperty('--tb2',ctx.theme.table2||'#112e25');}
 const top=append(root,'div','uf-top'),info=append(top,'strong',''),tools=append(top,'div','uf-tools');
 const orbit=kind!=='golf',stage=orbit?append(root,'div','uf-stage'):root;
 const seats=append(stage,'div','uf-seats'),center=append(stage,'div','uf-center'),status=append(center,'div','uf-status'),countdown=append(center,'div','uf-countdown'),wheel=append(center,'div','uf-wheel');
 countdown.hidden=true;countdown.setAttribute('aria-label','스택 제한 남은 행동 수');
 const piles=append(center,'div','uf-piles'),deckHost=append(piles,'div','uf-pile'),discardHost=append(piles,'div','uf-pile'),heldHost=append(piles,'div','uf-pile');
 const route=doc.createElementNS('http://www.w3.org/2000/svg','svg');route.setAttribute('class','uf-route');route.setAttribute('viewBox','0 0 240 160');route.setAttribute('aria-hidden','true');route.setAttribute('preserveAspectRatio','none');
 const line=doc.createElementNS(route.namespaceURI,'path');line.setAttribute('d','M28 111 Q3 65 45 27 L37 45 M45 27 L25 28 M79 16 Q132 1 184 28 L166 29 M184 28 L178 12 M210 49 Q234 96 196 133 L202 114 M196 133 L216 129 M166 146 Q110 159 58 136 L76 136 M58 136 L64 152');line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','3.5');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');route.append(line);if(orbit)piles.prepend(route);
 const colorInfo=append(center,'div','uf-color'),colorDot=append(colorInfo,'span','uf-color-dot'),colorText=append(colorInfo,'span','');colorInfo.hidden=true;
 const opponentGrid=append(center,'div','uf-grid'),own=append(root,'div','uf-own');own.dataset.uiRole='panel-player';
 const ownInfo=append(own,'div','uf-info'),handHost=append(own,'div','uf-hand-host'+(kind==='golf'?' uf-grid':'')),coins=append(own,'div','uf-coins');
 const actions=append(root,'div','uf-actions'),sheet=append(root,'section','uf-sheet');sheet.hidden=true;sheet.dataset.uiRole='panel-modal';sheet.setAttribute('role','dialog');
 const config=append(root,'div','uf-config');config.hidden=true;
 const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',localSeat=guest?net.seat:(ctx.players.find(p=>p.human)?.seat??0);
 let s=guest?net.view:null,dead=false,waiting=false,finished=false,armed=false,inspect=false,revision=0,botTimer=null,sheetState=null,selectedOpp=null,lastRaceRev=null,raceTimers=[],endRes=null,log=[],coinKit=null,coinRevision=0,drag=null,firstSnapshot=true;
 const offs=[],byKey=new Map(definitions.map(c=>[key(c.id),c])),byId=new Map(definitions.map(c=>[c.id,c]));
 const fx=ctx.fx?.scope?.(root);
 const name=p=>p===localSeat?'나':ctx.players[p]?.name||('플레이어 '+(p+1));
 const cname=id=>{const c=byId.get(id);if(!c)return '카드';return (c.color?CN[c.color]+' ':'')+(NAMES[c.kind]||c.kind)+(c.spin?' · 스핀':'')+(c.speed?' · 속도 +'+c.speed:'');};
 const labelFor=c=>cname(c.id);
 const artwork=createUnoFamilyArt(ctx,kind,win);
 if(orbit){const bg=ctx.artAt?.('bg')?.[0]||ctx.art?.('bg')?.[0];if(typeof bg==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(bg)){root.style.backgroundImage='url("'+bg+'")';root.classList.add('uf-table-art');}const b=artwork.resolve('back');if(b)stage.style.setProperty('--uf-back-art','url("'+b+'")');}
 const types=new Map();for(const c of definitions)if(!types.has(type(c)))types.set(type(c),c);
 const cardDefs=[...types].map(([id,c])=>{
  const numeric=/^\d+$/.test(c.kind);
  const center=numeric?'glyph-'+c.kind:'icon-'+c.kind;
  const amount={draw2:'+2',draw4:'+4',wild4:'+4',stack1:'+1',stack2:'+2',wildStack3:'+3',reverseDraw2:'+2',wildBlockRebound:'+1',wildDraw2:'+2',wildDraw4:'+4',wildTargetDraw2:'+2',wildReverseDraw4:'+4',wildDraw6:'+6',wildDraw10:'+10',wildReverseDraw8:'+8',doubleDraw2:'×2'}[c.kind];
  const corner=amount?'glyph-'+amount:center;
  const cornerWidth=amount?.length>=3?.35:.28;
  const art=(id,group,rect)=>({id,kind:'art',rect,art:{group,slot:1}});
  const layers=[
   art('frame','frame-'+(c.color||'wild'),[0,0,1,1]),
   art('face',center,[.12,.20,.76,.60]),
   art('corner-top',corner,[.045,.025,cornerWidth,.18]),
   art('corner-bottom',corner,[.955-cornerWidth,.795,cornerWidth,.18])
  ];
  const mark=c.spin?'mark-spin':c.speed?'mark-speed':c.replay?'mark-replay':null;
  if(mark)layers.push(art('modifier','icon-'+mark,[.72,.04,.22,.15]));
  // Golf printed values are not the HUD; only special-card point values require an extra mark.
  if(c.points!=null&&!numeric)layers.push(art('points','glyph-'+c.points,[.09,.81,.21,.15]));
  return {id,aspect:A,renderer:'layers',material:'glare',label:labelFor(c),fallback:{color:PAL[c.color]||'#222735'},layers};
 });
 const backs=[{id:'common',aspect:A,label:'뒷면',color:'#242631',art:{group:'back',slot:1}}];
 const resolveArt=r=>artwork.resolve(r.group),report=e=>console.error('UNO family card kit',e);
 const kit=createCardKit({root,definitions:cardDefs,backs,numbers:ctx.numbers,numberMotion:ctx.numberMotion,fx:ctx.fx,fxOwner:'game',resolveArt,onIntent:i=>{if(i.type==='activate')activate(i.zoneId,i.cardIds[0]);},onError:report});
 // The game supplies public seat anchors; the shared SDK owns flight rendering,
 // portal, audio, motion claims and cleanup. No duplicate CardKit auto-flight.
 const motionArt=createCardArtPool({resolveArt,baseURI:doc.baseURI,onError:report});
 const motionRenderer=createCardRenderer({document:doc,definitions:cardDefs,backs,acquireArt:motionArt.acquire,onError:report});
 const seatAnchor=p=>{const e=seats.querySelector('[data-seat="'+p+'"]');const fan=e?.querySelector('.uf-seat-fan i:last-child');return fan?.getBoundingClientRect().width>0?fan:e?.querySelector('.uf-av')||e;};
 function anchor(zone,id){
  if(!zone)return null;
  if(zone.startsWith('seat:'))return seatAnchor(Number(zone.slice(5)));
  if(id!=null){const e=kit.getAnchor(zone,id);if(e?.isConnected&&e.getBoundingClientRect().width>0)return e.querySelector('.ba-card')||e;}
  const host={hand:handHost,deck:deckHost,discard:discardHost,held:heldHost,opponent:opponentGrid}[zone];
  return host?.querySelector('.ba-card-zone:not([hidden]) .ba-card-zone-decor:not([hidden]) .ba-card')||host?.querySelector('.ba-card-zone:not([hidden]) .ba-card-zone-body:not([hidden]) .ba-card-hand-item:last-child .ba-card')||host||null;
 }
 const motion=createCardFXAdapter({root,fx:ctx.fx,getAnchor:anchor,renderVisual:v=>{const h=motionRenderer.renderMotion(v);const corner=v?.face==='front'?h?.element?.querySelector('.ba-card-layer:nth-of-type(5)'):null;if(corner)corner.style.transform='rotate(180deg)';return h;},onError:report,maxGhosts:12});
 let lastPublic=null,lastMotionRev=null,pendingDeal=false,lastCoinSide=null;
 // Load the existing SDK CSS for this game mount rather than duplicating the engine.
 const cardStyles=['card-kit.css','card-hand.css','card-zones.css','card-adapters.css'].map(file=>{
  const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('../../sdk/src/'+file,import.meta.url).href;
  link.addEventListener('load',()=>{if(!dead)kit.refreshLayout();},{once:true});doc.head.append(link);return link;
 });
 const height=()=>Math.max(82,Math.min(210,(root.clientHeight||win?.innerHeight||600)*(win?.innerHeight<520 ? .22 : .27)));
 kit.mountZone(handHost,{id:'hand',heightLimit:kind==='golf'?()=>Math.max(120,Math.min(300,(root.clientHeight||600)*.38)):height});
 for(const [el,id] of [[deckHost,'deck'],[discardHost,'discard'],[heldHost,'held'],[opponentGrid,'opponent']])kit.mountZone(el,{id,heightLimit:()=>Math.max(65,Math.min(155,(root.clientHeight||600)*.22))});
 const canAct=()=>!!s&&!dead&&!waiting&&!finished&&s.phase!=='over'&&s.turn===localSeat;
 const legal=()=>canAct()?game.legalMoves(s):[];
 const front=(id,selectable=false)=>({id:key(id),face:'front',definitionId:type(byId.get(id)),selectable});
 const back=(id,selectable=false)=>({id,face:'back',backKey:'common',selectable});
 const hid=(p,i,row)=>'hidden:'+p+':'+i+':'+row;
 const golfSlots=new Map();let shownOpponent=null;
 function gridZone(view,p,id,ms,preferred){
  const g=view.grids[p]||[],cards=[];
  for(let row=0;row<2;row++)for(let index=0;index<g.length;index++){
   const c=g[index][row],cid=c.up?key(c.id):hid(p,index,row);
   const selectable=id==='hand'&&ms.some(m=>m.index===index&&(m.row===row||m.t==='clear'));
   if(id==='hand')golfSlots.set(cid,{index,row});
   cards.push(c.up?front(c.id,selectable):back(cid,selectable));
  }
  return {id,role:'tableau',label:id==='hand'?'내 카드 격자':name(p)+' 카드 격자',layout:'grid',columns:Math.max(1,g.length),selection:'single',order:'locked',inspect:'front',cards,minCardPx:34,preferredCardPx:preferred,gap:4,padding:2};
 }
 function cardZones(v,ms){
  golfSlots.clear();
  const party=kind!=='golf'&&root.dataset.cardUiPreset==='2',topId=v.dis.at(-1),pileSize=Math.max(40,Math.min(party?146:128,(root.clientWidth||360)*(party?.32:orbit?.225:.24),(root.clientHeight||600)*(party?.18:.145)));
  piles.style.setProperty('--uf-pile-w',pileSize+'px');
  const zones=[
   {id:'deck',role:'deck',layout:'stack',count:v.deck.length,backKey:'common',preferredCardPx:pileSize,minCardPx:44},
   {id:'discard',role:'discard',layout:party?'scatter-stack':'stack',count:v.dis.length,cards:party?v.dis.slice(-5).map(id=>front(id)):topId!=null?[front(topId)]:[],inspect:'front',preferredCardPx:pileSize,minCardPx:Math.min(44,pileSize),...(party?{padding:0,lift:0}:{})}
  ];
  if(kind==='golf'){
   zones.push(gridZone(v,localSeat,'hand',ms,Math.max(44,Math.min(82,(root.clientWidth||360)/5))));
   const other=selectedOpp!=null&&selectedOpp!==localSeat?selectedOpp:(v.turn!==localSeat?v.turn:(localSeat+1)%v.n);
   shownOpponent=other;zones.push(gridZone(v,other,'opponent',[],Math.max(30,Math.min(52,(root.clientWidth||360)/8))));
   if(v.held!=null)zones.push({id:'held',role:'custom',label:'뽑은 카드',layout:'stack',cards:[front(v.held)],inspect:'front',preferredCardPx:pileSize,minCardPx:44});
   else if(v.phase==='replace')zones.push({id:'held',role:'deck',label:'뽑은 카드',layout:'stack',count:1,preferredCardPx:pileSize,minCardPx:44});
  }else{
   const h=v.hands[localSeat]||[],can=new Set(ms.filter(m=>m.id!=null).map(m=>m.id));
   zones.push({id:'hand',role:'hand',label:'내 손패',layout:h.length<=7?'fan':'overlap',fanAngle:9,order:'display',selection:'single',inspect:'front',cards:h.map(id=>front(id,inspect||can.has(id))),minCardPx:56,preferredCardPx:Math.max(74,Math.min(142,(root.clientWidth||360)*.27)),minHitPx:44,overlap:.52,gap:4,padding:3});
   if(v.revealUntil!=null||v.phase==='show'){
    const target=selectedOpp!=null&&selectedOpp!==localSeat?selectedOpp:(v.turn!==localSeat?v.turn:(localSeat+1)%v.n),reveal=v.hands[target];
    const explicit=v.phase==='show'&&target===v.turn?(v.ev||[]).find(e=>e.k==='showHand')?.ids:null;
    const ids=explicit||reveal.filter(x=>x!=null);
    if(ids.length)zones.push({id:'opponent',role:'tableau',label:name(target)+' 공개 손패',layout:'overlap',cards:ids.map(id=>front(id)),selection:'none',inspect:'front',minCardPx:35,preferredCardPx:49,gap:3});
   }
  }
  return zones;
 }
 // Only public view data may enter presentation. Opponent hand/deck IDs
 // remain hidden even when a transfer or draw event contains a count.
 const motionBack=()=>({id:'__motion__',face:'back',backKey:'common'});
 const motionFace=id=>id!=null&&byId.has(id)?{id:'__motion__',face:'front',definitionId:type(byId.get(id)),selectable:false}:motionBack();
 const zoneFor=p=>p===localSeat?'hand':'seat:'+p;
 function rect(el){
  const q=el?.getBoundingClientRect?.();if(!q||!el.isConnected||q.width<2||q.height<2)return null;
  const x=Math.max(0,q.left),y=Math.max(0,q.top),right=Math.min(win?.innerWidth??q.right,q.right),bottom=Math.min(win?.innerHeight??q.bottom,q.bottom);if(right-x<2||bottom-y<2)return null;
  return {x,y,w:right-x,h:bottom-y};
 }
 function captureMoves(v,previous,zones,changed){
  if(!changed||!previous||v.rev===lastMotionRev)return [];
  if(Number.isInteger(v.rev)&&Number.isInteger(previous.rev)&&v.rev!==previous.rev+1)return [];
  const plans=[],publicDiscard=new Set(v.dis.filter(x=>x!=null));
  const publicGrid=(p,i,j)=>v.grids?.[p]?.[i]?.[j];
  const gridZoneFor=p=>p===localSeat?'hand':(previous?.shownOpponent===p&&zones.some(z=>z.id==='opponent')?'opponent':zoneFor(p));
  const gridId=(p,i,j,view)=>{const c=view.grids?.[p]?.[i]?.[j];return c?.up?key(c.id):hid(p,i,j);};
  const add=(eventId,type,fromZone,toZone,{sourceId=null,targetId=null,visual=motionBack(),power=1,from=null}={})=>{
   if(plans.length>=12)return;
   const source=from||rect(anchor(fromZone,sourceId));
   if(!source)return;
   plans.push({eventId:eventId+':'+plans.length,type,id:targetId,fromZone,toZone,from:source,visual,power});
  };
  const deal=(eid)=>{for(let p=0;p<v.n;p++)if(v.active?.[p]!==false){const count=kind==='golf'?(v.grids[p]?.length||0)*2:v.hands[p]?.length||0;if(count)add(eid,'deal','deck',zoneFor(p));}};
  for(const [i,e] of (v.ev||[]).entries()){
   const eid='uno:'+String(v.rev??revision)+':'+i,p=e.seat,z=Number.isInteger(p)?zoneFor(p):null;
   const moveDiscard=(id,which='play')=>add(eid,which,z,'discard',{sourceId:p===localSeat&&id!=null?key(id):null,targetId:id!=null&&v.dis.at(-1)===id?key(id):null,visual:publicDiscard.has(id)?motionFace(id):motionBack()});
   switch(e.k){
    case 'play':case 'react':if(z)moveDiscard(e.id);break;
    case 'discard':case 'discardAll':if(z)for(const id of [...(e.ids||[])].sort((a,b)=>(a===e.top)-(b===e.top)).slice(-4))moveDiscard(id,e.k==='discard'&&e.ids.length===1?'play':'discard');break;
    case 'draw':if(z){const ids=e.ids||[];for(const id of ids.slice(0,4))add(eid,'draw','deck',z,{targetId:p===localSeat&&id!=null?key(id):null,power:ids.length>3?2:1});}break;
    case 'recycle':add(eid,'shuffle','deck','deck');break;
    case 'swapOne':if(z&&Number.isInteger(e.target)){add(eid,'transfer',z,zoneFor(e.target));add(eid,'transfer',zoneFor(e.target),z);}break;
    case 'swap':{const a=e.a??p,b=e.b??e.target;if(Number.isInteger(a)&&Number.isInteger(b)){add(eid,'transfer',zoneFor(a),zoneFor(b));add(eid,'transfer',zoneFor(b),zoneFor(a));}break;}
    case 'passHands':case 'rotateHands':case 'passColor':for(let q=0;q<v.n;q++){if(v.active?.[q]===false||e.k==='passColor'&&!e.counts?.[q])continue;let target=(q+(e.dir??v.dir??1)+v.n)%v.n;for(let j=0;j<v.n&&v.active?.[target]===false;j++)target=(target+(e.dir??v.dir??1)+v.n)%v.n;add(eid,'transfer',zoneFor(q),zoneFor(target));}break;
    case 'tradeHands':for(let q=0;q<v.n;q++)add(eid,'transfer',zoneFor(q),zoneFor((q+(v.dir??1)+v.n)%v.n));break;
    case 'refresh':if(z)add(eid,'discard',z,'discard');break;
    case 'roulette':if(z)for(const id of (e.ids||[]).slice(0,4))add(eid,'draw','deck',z,{targetId:p===localSeat&&id!=null?key(id):null});break;
    case 'stackNumber':for(const id of (e.ids||[]).slice(0,3))add(eid,'draw','deck','discard',{visual:publicDiscard.has(id)?motionFace(id):motionBack()});break;
    case 'eliminate':if(z)add(eid,'remove',z,null);break;
    case 'roundStart':deal(eid);break;
    case 'take':if(z)add(eid,'draw',e.source==='discard'?'discard':'deck',p===localSeat?'held':z,{visual:e.source==='discard'?motionFace(e.id):motionBack()});break;
    case 'replace':if(z){const dest=gridZoneFor(p),oldId=gridId(p,e.index,e.row,previous),c=publicGrid(p,e.index,e.row);add(eid,'discard',dest,'discard',{sourceId:oldId,visual:publicDiscard.has(e.old)?motionFace(e.old):motionBack()});add(eid,'transfer',p===localSeat?'held':z,dest,{targetId:c?.up?key(c.id):null,visual:c?.up?motionFace(c.id):motionBack()});}break;
    case 'clear':if(z)for(const id of (e.ids||[]).slice(0,2))add(eid,'discard',gridZoneFor(p),'discard',{sourceId:key(id),visual:publicDiscard.has(id)?motionFace(id):motionBack()});break;
    case 'extraColumns':if(z)for(const id of (e.ids||[]).slice(0,4))add(eid,'draw','deck',gridZoneFor(p));break;
    case 'reveal':if(z&&kind==='golf'){const c=publicGrid(p,e.index,e.row);if(c?.up)add(eid,'reveal',gridZoneFor(p),gridZoneFor(p),{sourceId:gridId(p,e.index,e.row,previous),targetId:key(c.id),visual:motionFace(c.id)});}break;
    case 'allReveal':if(z&&kind==='golf'){for(const [i,col] of (v.grids[p]||[]).entries())for(const [j,c] of col.entries())if(c.up&&!previous.grids?.[p]?.[i]?.[j]?.up)add(eid,'reveal',gridZoneFor(p),gridZoneFor(p),{sourceId:gridId(p,i,j,previous),targetId:key(c.id),visual:motionFace(c.id)});}break;
    case 'warReveal':for(const c of (e.cards||[]).slice(0,8))if(Number.isInteger(c.p))add(eid,'reveal',zoneFor(c.p),zoneFor(c.p),{visual:motionFace(c.id)});break;
   }
  }
  return plans;
 }
 function initialDeal(v){
  const from=rect(anchor('deck',null));if(!from)return;
  const plans=[];
  for(let p=0;p<v.n;p++)if(v.active?.[p]!==false&&(kind==='golf'?v.grids[p]?.length:v.hands[p]?.length))plans.push({eventId:'uno:initial:deal:'+p,type:'deal',id:null,fromZone:'deck',toZone:zoneFor(p),from,visual:motionBack(),power:1});
  motion.play(plans);
 }
 function mountCoins(v){
  if(kind!=='mercy'||!v.expanded||!ctx.tokens)return;
  if(!coinKit){
   const defs=['mercy','noMercy','spent','unknown'].filter(k=>k!=='unknown').map(k=>({type:k,kind:'chip',material:'metal',size:28,label:k==='mercy'?'생존 코인':k==='noMercy'?'공격 코인':'사용 완료',artKey:'coin-'+k,fallback:{shape:'circle',color:k==='mercy'?'#bd994b':k==='noMercy'?'#d95e58':'#777777',glyph:k==='mercy'?'7':k==='noMercy'?'×2':'✓'}}));
   coinKit=ctx.tokens.mount(coins,{definitions:defs,fxOwner:'token',soundOwner:'game',resolveArt:group=>artwork.resolve(group)});
  }
  const side=['mercy','noMercy','spent'].includes(v.coins[localSeat])?v.coins[localSeat]:null;
  const coinId=side=>'coin:'+localSeat+(side==='spent'?':spent':'');
  const events=[];
  if(coinRevision>0&&side!==lastCoinSide){
   if(lastCoinSide&&lastCoinSide!=='spent'&&side==='spent')events.push({id:'uno:coin:'+v.rev,kind:'consume',type:lastCoinSide,quantity:1,from:coinId(lastCoinSide)});
   else if(!lastCoinSide&&side&&side!=='spent')events.push({id:'uno:coin:'+v.rev,kind:'gain',type:side,quantity:1,to:coinId(side)});
  }
  coinKit.setView({revision:++coinRevision,zones:[{id:'coin',layout:'single'}],tokens:side?[{id:coinId(side),type:side,quantity:1,location:{zoneId:'coin'},visibility:'public',owner:localSeat,interactive:false}]:[]},{events});lastCoinSide=side;
 }
 let lastStandingTurn=null;
 const positions={
  1:[[50,17]],2:[[22,17],[78,17]],3:[[14,48],[50,17],[86,48]],
  4:[[14,66],[22,17],[78,17],[86,66]],
  5:[[13,65],[13,34],[50,16],[87,34],[87,65]],
  6:[[13,72],[13,40],[29,16],[71,16],[87,40],[87,72]],
  7:[[13,72],[13,40],[20,15],[50,15],[80,15],[87,40],[87,72]],
  8:[[13,74],[13,50],[13,27],[34,15],[66,15],[87,27],[87,50],[87,74]],
  9:[[13,74],[13,50],[13,27],[23,14],[50,14],[77,14],[87,27],[87,50],[87,74]]
 };
 function renderSeats(v){
  const turn=v.phase==='over'?null:v.turn;
  if(turn!==lastStandingTurn){if(lastStandingTurn!==null)ctx.standingAvatars?.set?.(lastStandingTurn,0);if(turn!==null)ctx.standingAvatars?.set?.(turn,2);lastStandingTurn=turn;}
  seats.replaceChildren();
  seats.style.setProperty('--uf-seat-cols',String(Math.min(v.n,v.n<=4?v.n:v.n<=6?3:5)));root.dataset.ufOpponents=String(v.n-1);
  const order=Array.from({length:v.n},(_,i)=>(localSeat+1+i)%v.n);
  const coords=positions[v.n-1]||[];
  for(const [i,p] of order.entries()){
   const me=p===localSeat,active=v.phase!=='over'&&p===v.turn,count=kind==='golf'?0:(v.hands[p]?.length??0);
   const el=append(seats,'button','uf-seat'+(active?' on':'')+(v.active&&!v.active[p]?' out':'')+(me?' me':''));
   el.type='button';el.dataset.seat=String(p);el.dataset.one=String(count===1);
   if(!orbit)el.dataset.uiRole='panel-player';
   if(orbit){const [x,y]=me?[50,86]:(coords[i]||[50,12]);const down=me?0:y<=20?5:y<=55?3:2;el.style.setProperty('--seat-x',x+'%');el.style.setProperty('--seat-y',(y+down)+'%');}
   const av=append(el,'span','uf-av');try{const a=ctx.avatar?.(p,orbit?56:26);if(a?.nodeType){av.append(a);{const mark=append(el,'span','uf-party-watermark');mark.setAttribute('aria-hidden','true');mark.style.backgroundImage=a.style.backgroundImage||'';mark.classList.toggle('standing',a.matches('.ba-profile-standing,[data-ba-standing]'));}}}catch{}
   const copy=append(el,'div','uf-seat-copy');append(copy,'div','uf-seat-name',name(p));
   const value=kind==='golf'?v.totals[p]+'점 · '+v.grids[p].length+'열':v.active&&!v.active[p]?'탈락':count+'장'+(v.scores?' · '+v.scores[p]+'점':'');
   append(copy,'div','uf-seat-value',value);el.setAttribute('aria-label',name(p)+' '+value+(active?' · 차례':''));
   if(orbit&&!me&&count>0){const fan=append(el,'span','uf-seat-fan');fan.setAttribute('aria-hidden','true');for(let j=0;j<Math.min(count,3);j++){const card=append(fan,'i','');card.style.setProperty('--fan-i',String(j));}}
   if(!me)el.addEventListener('click',()=>{selectedOpp=p;render(false);});
  }
 }
 function renderControls(){
  actions.replaceChildren();
  const ms=legal();
  const uno=button(actions,'UNO!',()=>{armed=!armed;renderControls();});uno.classList.add('uf-uno');uno.classList.toggle('active',armed);
  uno.disabled=!canAct()||kind==='golf'&&!ms.some(m=>m.t==='end')||kind==='mercy'&&s?.phase==='coinSetup';
  if(s?.phase==='race'&&!waiting&&!finished){button(actions,'UNO SPIN!',()=>claimRace(),true);return;}
  const groups=new Map();
  for(const m of ms){
   if(['play','reaction','pick','unpick','showColor'].includes(m.t))continue;
   if(kind==='golf'&&['reveal','replace','reject','clear'].includes(m.t))continue;
   if(!groups.has(m.t))groups.set(m.t,[]);groups.get(m.t).push(m);
  }
  for(const [t,moves] of groups){
   if(t==='declare'&&armed){button(actions,'UNO 선언',()=>perform(moves[0]),true);continue;}
   const opts=preferUno(moves);const b=button(actions,ACTION[t]||t,()=>selectMoves(opts),['draw','spin','accept','nextRound','end'].includes(t));if(t==='draw')b.classList.add('uf-draw');if(t==='accept')b.classList.add('uf-accept');
  }
 }
 function render(changed=true){
  if(dead||!s)return;
  config.hidden=true;
  const v=guest?s:game.viewFor(s,localSeat),ms=legal();shownOpponent=null;const zones=cardZones(v,ms),plans=captureMoves(v,lastPublic,zones,changed);
  info.textContent=(v.phase==='over'?'게임 종료':name(v.turn)+' 차례')+(orbit?'':(v.color?' · '+CN[v.color]:'')+(v.dir===-1?' · ↶':' · ↷'));
  root.dataset.myTurn=String(v.turn===localSeat&&v.phase!=='over');
  route.classList.toggle('ccw',v.dir===-1);colorInfo.hidden=!orbit||!v.color;colorDot.style.setProperty('--uf-current',PAL[v.color]||'#888');colorText.textContent=(CN[v.color]||'색 선택')+(v.dir===-1?' · ↺':' · ↻');
  status.textContent=v.phase==='over'?'게임 종료':(LABEL[v.phase]||v.phase)+(v.pending?' · '+(v.pending.total??v.pending.amount??0)+'장':'')+(v.speed>1||v.played>0?' · 속도 '+v.speed+' / '+v.played+'장':'')+(v.round?' · '+v.round+'/9':'');
  const limited=Number.isSafeInteger(v.stackActions)&&Number.isSafeInteger(v.stackLimit);
  const remaining=limited?Math.max(0,v.stackLimit-v.stackActions):0;countdown.hidden=!limited;countdown.dataset.warning=String(limited&&remaining<=30);countdown.textContent=v.limitEnd?'행동 제한 종료':v.phase==='over'?'남은 행동 '+remaining:remaining===0?'0 · 공격 정산 중':'남은 행동 '+remaining;
  wheel.hidden=!v.wheel&&v.phase!=='spin';if(!wheel.hidden){const label=v.wheel?WHEEL[v.wheel.kind]||v.wheel.kind:'스핀 카드! 룰렛을 돌려요';const url=artwork.wheel(v.wheel?.kind);const img=doc.createElement('img');img.alt='룰렛';if(url)img.src=url;const caption=doc.createElement('span');caption.textContent=label;wheel.replaceChildren(...(url?[img,caption]:[caption]));}else wheel.replaceChildren();
  ownInfo.textContent=kind==='golf'?'내 누적 점수 '+v.totals[localSeat]+'점':'내 카드 '+v.hands[localSeat].length+'장';
  heldHost.hidden=!zones.some(z=>z.id==='held');piles.classList.toggle('held',!heldHost.hidden);opponentGrid.hidden=!zones.some(z=>z.id==='opponent');
  root.classList.toggle('uf-compact',orbit&&(!wheel.hidden||!opponentGrid.hidden||v.n>10));
  renderSeats(v);mountCoins(v);
  const snapshot={revision:++revision,zones,events:[],fullSync:firstSnapshot||!changed};
  if(!kit.setView(snapshot)){status.textContent='카드 화면 동기화 오류';return;}
  if(changed){motion.play(plans);lastMotionRev=v.rev;}if(pendingDeal){pendingDeal=false;initialDeal(v);}
  lastPublic={rev:v.rev,grids:v.grids,shownOpponent};firstSnapshot=false;
  deckHost.onclick=()=>{const m=legal().find(m=>m.t==='draw');if(m)perform(m);};
  discardHost.onclick=()=>{const m=legal().find(m=>m.t==='discard');if(m)perform(m);else if(v.dis.length)kit.inspect('discard',key(v.dis.at(-1)));};
  renderControls();
 }
 function preferUno(ms){const chosen=ms.filter(m=>!Object.hasOwn(m,'uno')||m.uno===armed);return chosen.length?chosen:ms;}
 function activate(zone,id){
  if(dead||!s)return;
  if(inspect&&zone==='hand'){kit.inspect(zone,id);return;}
  if(zone!=='hand'||!canAct())return;
  const ms=legal();
  let list;
  if(kind==='golf'){const at=golfSlots.get(id);if(!at)return;list=ms.filter(m=>m.index===at.index&&(m.row===at.row||m.t==='clear'));}
  else{const c=byKey.get(id);if(!c)return;list=ms.filter(m=>m.id===c.id&&['play','reaction','pick','unpick','showColor'].includes(m.t));}
  if(list.length){kit.setSelection('hand',[id]);selectMoves(preferUno(list));}
  else kit.inspect('hand',id);
 }
 const fields=['t','color','target','a','b','discardColor','gift','double','top','group','side','uno'];
 function fieldLabel(field,value){
  if(kind==='golf'&&field==='top')return value===0?'위 카드':'아래 카드';
  if(field==='t')return ACTION[value]||NAMES[value]||value;
  if(field==='color'||field==='discardColor')return CN[value]||String(value);
  if(['target','a','b'].includes(field))return name(value);
  if(['gift','top'].includes(field))return value==null?'없음':cname(value);
  if(field==='double')return value?'코인으로 두 배':'그대로';
  if(field==='side')return value==='mercy'?'생존 코인 · 손패 새로 7장':'공격 코인 · 벌칙 두 배';
  if(field==='uno')return value?'UNO 선언':'선언 안 함';
  return CN[value]||String(value);
 }
 function closeSheet(){sheet.hidden=true;sheet.replaceChildren();sheetState=null;kit.setSelection('hand',[]);}
 function selectMoves(list){
  if(!list.length||dead||!canAct())return;
  if(list.length===1){closeSheet();perform(list[0]);return;}
  const field=fields.find(k=>new Set(list.map(m=>m[k])).size>1)||Object.keys(list[0]).find(k=>new Set(list.map(m=>m[k])).size>1);
  sheet.replaceChildren();sheet.hidden=false;sheetState=list;
  append(sheet,'h3','',({t:'행동 선택',color:'색상 선택',target:'상대 선택',a:'첫 번째 상대',b:'두 번째 상대',gift:'줄 카드',discardColor:'버릴 색상',double:'코인 사용',top:'버림 더미 맨 위 카드',side:'코인 선택',group:'버릴 종류',uno:'UNO 선언'})[field]||'선택');
  const box=append(sheet,'div','uf-actions');
  if(field){
   for(const value of new Set(list.map(m=>m[field])))button(box,fieldLabel(field,value),()=>selectMoves(list.filter(m=>m[field]===value)));
  }else for(const m of list)button(box,m.id!=null?cname(m.id):ACTION[m.t]||'선택',()=>perform(m));
  button(sheet,'취소',closeSheet);
 }
 let lastPresentedRev=null,lastPresentedTurn=null;
 function present(ev){
  const v=guest?s:game.viewFor(s,localSeat),rev=v.rev??revision;
  if(lastPresentedRev===rev)return;lastPresentedRev=rev;
  const seat=p=>seats.querySelector('[data-seat="'+p+'"]'),scene=(kind,el,options={})=>{if(el)void fx?.play?.(kind,{el,...options});};
  if(lastPresentedTurn!==v.turn&&v.phase!=='over'){fx?.sfx?.(v.turn===localSeat?'turn.mine':'turn.other',{eventId:'uno:turn:'+rev,subject:'turn'});lastPresentedTurn=v.turn;}
  for(const [i,e] of (ev||[]).entries()){
   const who=e.seat==null?'':name(e.seat),el=seat(e.seat),eventId='uno:effect:'+rev+':'+i,amount=e.ids?.length??0;
   const text=e.k==='draw'?who+' '+amount+'장 뽑기':e.k==='play'||e.k==='react'?who+' · '+cname(e.id):e.k==='discard'||e.k==='discardAll'?who+' '+amount+'장 버리기':e.k==='uno'?who+' UNO!':e.k==='spin'?'룰렛 · '+WHEEL[e.kind]:e.k==='eliminate'?who+' 탈락':e.k==='roundScore'||e.k==='score'?'라운드 정산':e.k==='reverse'?'방향 전환':e.k==='catch'?name(e.target)+' UNO 적발':e.k==='win'?who+' 승리':e.k==='coin'?who+' 코인 사용':e.k==='swap'||e.k==='swapOne'?'손패 교환':e.k==='rotateHands'||e.k==='passHands'||e.k==='tradeHands'?'손패 돌리기':e.k==='clear'?who+' 열 제거':null;
   if(text){log.push(text);if(log.length>100)log.shift();}
   if((e.k==='draw'||e.k==='roulette'||e.k==='extraColumns')&&amount>1){ctx.numberMotion?.popup?.(el,amount,{art:true,suffix:'장'});scene('penalty',el,{power:2,eventId});}
   else if(e.k==='stackLimit'){log.push('300행동 제한 · 손패 수 및 점수 정산');}
   else if(e.k==='reverse')scene('reverse',info,{direction:e.dir,text:'방향 전환',eventId});
   else if(e.k==='uno')scene('reward',el,{text:'UNO!',power:2,eventId});
   else if(e.k==='win')scene('win',status,{text:who+' 승리',eventId});
   else if(e.k==='roundScore'||e.k==='score'){scene('roundEnd',status,{text:'라운드 종료',eventId});if(e.k==='roundScore'&&e.gain)ctx.numberMotion?.popup?.(el,e.gain,{art:true,suffix:'점'});else if(Array.isArray(e.scores))e.scores.forEach((score,p)=>{if(score)ctx.numberMotion?.popup?.(seat(p),score,{art:true,suffix:'점'});});}
   else if(e.k==='spin')scene('powerUp',wheel,{text:WHEEL[e.kind],eventId});
   else if(e.k==='skip')scene('skip',el,{text:'건너뛰기',eventId});
   else if(e.k==='eliminate')scene('eliminate',el,{eventId});
   else if(e.k==='coin')scene(e.side==='mercy'?'shield':'powerUp',el,{text:e.side==='mercy'?'생존':'공격 강화',eventId});
   else if(e.k==='challenge')scene(e.guilty?'shield':'penalty',el,{text:e.guilty?'이의 제기 성공':'이의 제기 실패',eventId});
   else if(e.k==='catch')scene('charge',seat(e.target),{text:'UNO 적발',eventId});
   else if(e.k==='crash')scene('penalty',el,{text:'스피드 실패',eventId});
   else if(e.k==='discardAll'||e.k==='clear')scene('reward',el,{text:e.k==='clear'?'열 제거':'카드 버리기',eventId});
   else if(e.k==='react'&&byId.get(e.id)?.kind?.startsWith('wildBlock'))scene('shield',el,{eventId});
   if(Number.isInteger(e.seat)&&e.seat!==localSeat&&!ctx.players[e.seat]?.remote){
    const mood=e.k==='eliminate'?'lose':e.k==='win'?'win':e.k==='uno'||e.k==='clear'?'good':(e.k==='draw'&&amount>1)||e.k==='crash'?'bad':null;
    if(mood){const line=ctx.say?.(e.seat,mood);if(line&&el){append(el,'span','uf-bubble',line);log.push(who+' · '+line);if(log.length>100)log.shift();}}
   }
  }
 }
 function syncFinish(){
  if(dead||finished||!s||s.phase!=='over'||guest&&!endRes)return;
  finished=true;closeSheet();actions.replaceChildren();const result=guest?endRes:game.result(s);
  button(actions,'결과 보기',()=>ctx.finish(result),true);
  if(host)net.end(result);
 }
 const remote=p=>host&&net.isRemote(p);
 function clearRace(){for(const t of raceTimers)clearTimeout(t);raceTimers=[];lastRaceRev=null;}
 function schedule(){
  clearTimeout(botTimer);if(dead||guest||!s||finished||s.phase==='over')return;
  if(s.phase==='race'){
   if(lastRaceRev===s.rev)return;clearRace();lastRaceRev=s.rev;
   for(let p=0;p<s.n;p++)if(p!==localSeat&&!remote(p))raceTimers.push(setTimeout(()=>{if(!dead&&s.phase==='race')resolveRace(p);},ctx.delay?.(450+Math.floor(ctx.rng.next()*850))??650));
   return;
  }
  clearRace();if(s.turn===localSeat||remote(s.turn))return;
  const p=s.turn,rev=s.rev;
  botTimer=setTimeout(()=>{if(dead||s.turn!==p||s.rev!==rev||s.phase==='over'||remote(p))return;
   const choice=game.botChoose(s,ctx.players[p]?.traits,ctx.rng,{seat:p});
   if(choice?.move)performAuthority(choice.move);else status.textContent='AI 합법 행동 없음';
  },ctx.delay?.(420)??420);
 }
 function publish(){if(host)net.publish(s);else ctx.autosave?.(JSON.parse(JSON.stringify(s)));}
 function after(){const gap=guest&&lastPublic&&Number.isInteger(lastPublic.rev)&&Number.isInteger(s.rev)&&s.rev!==lastPublic.rev+1;render(!gap);if(!gap)present((guest?s:game.viewFor(s,localSeat)).ev);syncFinish();schedule();}
 function performAuthority(m){
  if(dead||!s||finished||!game.legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)))return false;
  closeSheet();armed=false;game.applyMove(s,m,ctx.rng);s.rev=(s.rev||0)+1;publish();after();return true;
 }
 function perform(m){
  if(!canAct()||!legal().some(x=>JSON.stringify(x)===JSON.stringify(m)))return false;
  closeSheet();armed=false;
  if(guest){if(net.move({t:'familyMove',rev:s.rev,move:m})){waiting=true;renderControls();return true;}return false;}
  return performAuthority(m);
 }
 function resolveRace(p){
  if(dead||guest||s?.phase!=='race')return false;
  clearRace();game.resolveRace(s,p);s.rev=(s.rev||0)+1;publish();after();return true;
 }
 function claimRace(){
  if(s?.phase!=='race'||waiting)return false;
  if(guest){if(net.move({t:'raceClaim',rev:s.rev})){waiting=true;renderControls();return true;}return false;}
  return resolveRace(localSeat);
 }
 if(host){
  offs.push(net.onMove((seat,m)=>{
   if(dead||!remote(seat)||!s||m?.rev!==s.rev)return false;
   if(m.t==='raceClaim'&&s.phase==='race')return resolveRace(seat);
   return m.t==='familyMove'&&s.phase!=='race'&&s.turn===seat&&performAuthority(m.move);
  }),net.on('lost',()=>{clearRace();schedule();}));
 }
 if(guest){
  offs.push(net.on('view',v=>{
   if(dead||!v||v.rev<(s?.rev??-1))return;const changed=v.rev!==(s?.rev??-1);
   s=v;waiting=false;closeSheet();if(changed)after();else render(false);
  }),net.on('reject',()=>{waiting=false;renderControls();}),net.on('end',r=>{endRes=r;syncFinish();}),net.on('lost',()=>{waiting=true;status.textContent='방장과 연결이 끊겼어요';renderControls();}));
 }
 function start(opts){
  if(guest||s)return;
  s=game.newGame({players:ctx.players,rng:ctx.rng,options:opts});s.rev=0;pendingDeal=true;config.hidden=true;publish();after();
 }
 function configure(){
  config.replaceChildren();config.hidden=false;const box=append(config,'div','uf-config-box');
  append(box,'strong','',game.meta.name+' 설정');
  if(kind==='classic'){
   const chosen=new Set(options.packs||['stack']);
   const stackAllowed=ctx.players.length<=6;
   if(!stackAllowed){chosen.delete('stack');append(box,'small','uf-note','스택 포함 게임은 최대 6인까지 가능합니다.');}
   for(const [id,label] of Object.entries(PACKS)){
    const line=append(box,'label','uf-config-row'),c=append(line,'input','');c.type='checkbox';c.checked=chosen.has(id);c.disabled=id==='stack'&&!stackAllowed;line.append(doc.createTextNode(label));c.onchange=()=>c.checked?chosen.add(id):chosen.delete(id);
   }
   button(box,'게임 시작',()=>{if(!chosen.size){if(!box.querySelector('.uf-pack-error'))append(box,'small','uf-pack-error','확장팩을 하나 이상 선택하세요.');return;}start({packs:[...chosen]});},true);
  }else if(kind==='mercy'){
   button(box,'기본판',()=>start({expanded:false}),true);button(box,'전용 확장 포함',()=>start({expanded:true}),true);
  }else if(kind==='spin'){
   button(box,'500점 정식 게임',()=>start({singleRound:false}),true);button(box,'한 라운드',()=>start({singleRound:true}));
  }else start(options);
 }
 button(tools,'기록',()=>{sheet.replaceChildren();sheet.hidden=false;append(sheet,'h3','','게임 기록');const list=append(sheet,'div','uf-log');for(const line of log.slice(-25).reverse())append(list,'div','',line);button(sheet,'닫기',closeSheet);});
 button(tools,'확대',()=>{inspect=!inspect;render(false);}).classList.add('uf-inspect');
 button(tools,'규칙',()=>{sheet.replaceChildren();sheet.hidden=false;append(sheet,'h3','',game.meta.name+' 규칙');append(sheet,'p','',game.rulesText||'카드를 선택하고 가능한 행동을 진행하세요.');button(sheet,'닫기',closeSheet);});
 drag=BoardDrag.mount(root,{
  selector:kind==='golf'?'.uf-piles .ba-card-hand-item':'.uf-own .ba-card-hand-item',
  enabled:()=>canAct()&&!inspect&&sheet.hidden,revision:()=>revision,anchor:'center',
  source:el=>{if(kind==='golf'){if(s.phase!=='replace'||!el.closest('.uf-piles')||!el.closest('.uf-pile')?.isSameNode(heldHost))return null;return {id:'held',label:'뽑은 카드'};}const id=el.dataset.handId,c=byKey.get(id);return c&&legal().some(m=>m.id===c.id&&['play','reaction'].includes(m.t))?{id,label:cname(c.id)}:null;},
  ghost:(t,el)=>BoardDrag.visualClone(el.querySelector('.ba-card')||el),
  target:p=>{if(kind==='golf'){const el=BoardDrag.hitDOM(root,p,'.uf-own .ba-card-hand-item');return el?{id:el.dataset.handId}:null;}return BoardDrag.hitDOM(root,p,'.uf-piles')?{id:'discard'}:null;},
  validate:(t,a)=>{if(kind==='golf'){const at=golfSlots.get(a?.id);return !!at&&legal().some(m=>m.t==='replace'&&m.index===at.index&&m.row===at.row);}return a?.id==='discard'&&!!byKey.get(t.id);},
  key:t=>t.id,targets:()=>kind==='golf'?[...golfSlots.keys()].map(id=>({id})):[{id:'discard'}],
  preview:(t,a,v)=>piles.classList.toggle('uf-drag-over',!!a&&v.ok),
  ...BoardDrag.recoveryOptions(net),
  commit:(t,a)=>{if(kind==='golf'){const at=golfSlots.get(a.id),m=legal().find(m=>m.t==='replace'&&m.index===at?.index&&m.row===at?.row);return m?perform(m):false;}activate('hand',t.id);return true;}
 });
 if(guest)offs.push(BoardDrag.watchRecovery(net,drag));
 if(s){render(false);syncFinish();if(!guest)schedule();}
 else if(!guest&&ctx.resumeState?.family===kind&&ctx.resumeState.n===ctx.players.length){s=ctx.resumeState;render(false);schedule();}
 else if(!guest&&ctx.unoFamilyOptions)start(ctx.unoFamilyOptions);
 else if(!guest)configure();
 else status.textContent='방장 설정 중';
 const cardUi=attachCardUiPreset(root,game.meta.id,{defaultPreset:kind==='golf'?2:1,onChange:()=>{if(!dead&&s)render(false);kit.refreshLayout();}});if(cardUi?.current===2&&s)render(false);kit.refreshLayout();
 return {destroy(){dead=true;cardUi?.dispose();clearTimeout(botTimer);clearRace();for(const off of offs)try{off?.();}catch{}drag?.destroy();coinKit?.destroy();motion.dispose();motionRenderer.dispose();motionArt.dispose();kit.dispose();for(const link of cardStyles)link.remove();artwork.dispose();fx?.releaseScope?.();root.remove();st.remove();}};
}

const FAMILY_PARTY_CSS=`
.uf-party-watermark{display:none}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-seat:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){isolation:isolate;background:linear-gradient(155deg,#ffffff18,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important;border:0!important;border-radius:9px!important}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-seat.on:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:linear-gradient(155deg,#ffdb8f26,#142b3029 54%,#09171c50)!important;box-shadow:inset 0 1px 1px #ffe7aa55,0 2px 0 #071b2230,0 3px 5px #0003!important}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-party-watermark{display:block;position:absolute;inset:1px 1px 1px auto;width:70%;background-size:contain;background-position:center;background-repeat:no-repeat;mask-image:linear-gradient(90deg,transparent,#000 35%);opacity:.20;pointer-events:none;z-index:-1}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-party-watermark.standing{background-size:auto 145%;background-position:center top}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-seat-name,.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-seat-value{background:transparent!important;border:0!important;box-shadow:none!important;color:#fff0d2;text-shadow:0 1px 3px #000}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-seat.on .uf-seat-name{color:#ffe08d!important}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-route{opacity:.2}
.uf-root.uf-orbit[data-card-ui-preset="2"] .uf-stage::before{background:radial-gradient(ellipse,#ffffff08,#12292618);box-shadow:none}
@media(orientation:portrait){
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-stage{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,auto) minmax(0,1fr);gap:5px;overflow:visible}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seats{position:relative;inset:auto;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:clamp(48px,10dvh,80px);gap:4px;max-height:none;overflow:visible;pointer-events:auto}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat{position:relative;left:auto;top:auto;transform:none;width:100%;height:100%;grid-column:span 2;display:grid;grid-template-columns:minmax(23px,39%) minmax(0,1fr);grid-template-rows:1fr auto;align-items:center;justify-items:stretch;gap:1px 2px;padding:3px!important}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact)[data-uf-opponents="1"] .uf-seat:not(.me){grid-column:2/6}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact):is([data-uf-opponents="2"],[data-uf-opponents="4"]) .uf-seat:not(.me){grid-column:span 3}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact)[data-uf-opponents="5"] .uf-seat:not(.me):nth-child(n+4){grid-column:span 3}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat.me{grid-column:1/-1;height:40px;grid-template-columns:38px minmax(0,1fr);grid-template-rows:1fr;align-self:center}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seats:has(.uf-seat.me){grid-template-rows:auto}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat .uf-av{grid-column:1;grid-row:1/3;width:100%;height:100%;min-height:0;max-height:75px}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat.me .uf-av{grid-row:1;max-height:38px}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat-copy{grid-column:2;grid-row:1;justify-items:center;min-width:0}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat-value{position:static;font-size:11px;padding:0;line-height:1.1}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat-fan{grid-column:2;grid-row:2;justify-self:center;height:16px;width:34px;margin:0}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-seat-fan i{width:11px;height:16px}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-center{width:100%;height:100%;align-self:stretch;align-content:center;gap:3px;min-height:0;overflow:visible}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact) .uf-center .uf-piles{grid-template-columns:repeat(2,minmax(0,var(--uf-pile-w,84px)));gap:clamp(8px,5vw,30px);max-width:100%}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact):is([data-uf-opponents="6"],[data-uf-opponents="7"],[data-uf-opponents="8"],[data-uf-opponents="9"]) .uf-seats{grid-template-columns:repeat(12,minmax(0,1fr));grid-auto-rows:clamp(36px,6.5dvh,56px)}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact):is([data-uf-opponents="6"],[data-uf-opponents="7"],[data-uf-opponents="8"],[data-uf-opponents="9"]) .uf-seat:not(.me){grid-column:span 3}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact):is([data-uf-opponents="6"],[data-uf-opponents="7"],[data-uf-opponents="8"],[data-uf-opponents="9"]) .uf-seat-fan{display:none}
 .uf-root.uf-orbit[data-card-ui-preset="2"]:not(.uf-compact):is([data-uf-opponents="6"],[data-uf-opponents="7"],[data-uf-opponents="8"],[data-uf-opponents="9"]) .uf-seat{grid-template-rows:1fr}
}
`;

const GOLF_PARTY_CSS=`

.uf-root.g-uno-golf[data-card-ui-preset="2"] :is(.uf-seat,.uf-own):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not([data-v3-paint="image"]):not([data-te-paint="image"]){background:linear-gradient(155deg,#ffffff18,#142b3040 54%,#09171c60),var(--ba-card-ui-portrait,none) right center / var(--ba-card-ui-portrait-size,auto 95%) no-repeat!important;border:0!important;border-image:none!important;border-radius:9px!important;box-shadow:inset 0 1px 1px #ffffff29,0 2px 0 #071b222f,0 3px 5px #0003!important}
.uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat.on:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){outline:2px solid #ffd989;outline-offset:-2px}
.uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-center:not(#_):not(#_):not(#_):not(#_):not(#_):not(#_):not(#_){background:transparent!important;border-color:transparent!important;box-shadow:none!important}

.uf-root.g-uno-golf .uf-party-watermark{display:none}
.uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-party-watermark{display:block;position:absolute;inset:0 0 0 auto;width:68%;background-size:contain;background-position:center;background-repeat:no-repeat;opacity:.20;pointer-events:none;mask-image:linear-gradient(90deg,transparent,#000 35%);z-index:0}
.uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat>.uf-av,.uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat>.uf-seat-copy{position:relative;z-index:1}
@media(max-width:700px) and (orientation:portrait){
 .uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seats{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}
 .uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat{grid-column:span 2;min-width:0}
 .uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat.me{grid-column:1/-1;order:1}
 .uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-seat .uf-av{width:28px;height:32px}
 .uf-root.g-uno-golf[data-card-ui-preset="2"] .uf-own{padding:4px}
}

`;
