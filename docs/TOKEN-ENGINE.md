# TOKEN ENGINE — 현행 진입점 및 호환 규격

2026-12-06 문서 통합. main 53ce6d6d74에서 core/token-model.js, src/token-engine.js, token-host.js, token-adapters.js, token-art.js 및 createTokenHost/mount 존재를 확인했다. 실제 사용은 SDK 표준의 ctx.tokens.mount와 [TOKEN-ENGINE.md](TOKEN-ENGINE.md)를 참고한다. 아래 Stage 02 설계의 구현 전·병합 금지·제안 경로 표기는 역사적 기록이며 현재 승인/실행 상태가 아니다.

## 현재 사용 계약
- 공개 상태만 투영. 게임의 자원 수량/합법수/배치/저장/AI/연결은 게임 소유. HTML/SVG keyed 렌더, 안전한 anchor 및 입력 intent; 키보드/클릭 보존. 위치·수량을 엔진이 직접 확정하지 않는다. 외부 입력 adapter와 포인터 중복 처리 금지, revision 검증, cancel/dispose. 전용 anchor/좌표와 SVG viewBox 보존.
- single/vertical/fan/grid/slots/compact/masked, 실제 수량과 표현 수량 구분; 가려진 그룹의 수량 유추 금지. 슬롯 충돌/overflow 진단과 실제 수량을 표시 압축과 분리. 수평 슬롯은 게임 소유 local scroll. 세부 렌더 예산과 스택 제한은 최신 코드 우선.
- 승인된 연속 revision만 move/transfer/gain/consume FX. 초기/오래된/gap·masked transition 재생 금지. 기존 fx.scope/fly/sfx와 numberMotion만 사용, 게임과 FX 중복 금지, 중립 ghost는 비공개 DOM 복사 금지. 소유한 동작·자원만 정리, reduced motion/hidden tab 존중. 정적 HUD는 폰트. optional art 우선순위 게임별 > 공용 > CSS/SVG fallback, 기존 ID/아트/저장 보존. Shadow/SVG/트레이 등의 실제 지원 여부는 코드 확인.
- 스플렌더 pilot: 공개 supply/플레이어 토큰, 기존 버튼·금색 예약·반납·카드·선택 미리보기 유지. 전용 아트 재착색 금지, 구형 호스트 fallback, 승인된 delta에서만 transfer, 중복 gem flight 금지. 이전 pilot/LAB 검사는 현재 실기 합격을 의미하지 않는다. tests/token-*.test.mjs 및 token-lab.browser.py 실제 결과 확인.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
[TOKEN-ENGINE-STAGE03](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE03.md) · [TOKEN-ENGINE-STAGE04](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE04.md) · [TOKEN-ENGINE-STAGE05](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE05.md) · [TOKEN-ENGINE-STAGE06](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE06.md) · [TOKEN-SPLENDOR-PILOT](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-SPLENDOR-PILOT.md)

---

## 역사적 설계 — TOKEN ENGINE v1 — 설계 및 개발 지침 (Stage 02)
작성: 2026-12-04 | 상태: 설계 확정 / 구현·이식·병합 전
기준 main: 4222f324ab2bd9745e355874415aa5add8247f31
지도 참고: feature/board-map-engine-v1 @ 073b458384d9b201984b848f4bf67c0b4a8dc852

## 1. 목적과 격리
35개 등록 게임, 36개 게임 모듈(노땡스 구버전 포함)의 1단계 정적 조사 결과에 기반한다. 우선 후보 11개, 후속 10개, 부분 검토 3개, 낮은 실익 11개. 실제 브라우저 검증은 아직 없다.
토큰 엔진은 플레이어에게 공개 가능한 게임 상태를 구성물로 표현하는 presentation SDK다. 규칙, AI, RNG, 저장, 온라인 프로토콜, 턴 진행을 소유하지 않는다.
사용자가 명시적으로 승인하기 전 main 병합 금지. 개발 브랜치 feature/token-engine-v1. Stage 03–07은 기존 게임, host, index.html, 공용 엔진, precache, service worker 수정 금지. 실게임 이식은 Stage 08 별도 변경으로 한다. 다른 작업방의 브랜치를 통째로 가져오지 않는다.
기존 이미지 ID 변경, JSON 필수 의존성, 새로운 외부 패키지, 이미지 중복 저장 금지.

## 2. 파일 구조 (제안 경로, 아직 미생성)
- core/token-model.js: 순수 함수, 정규화·검증·스택 레이아웃·공개 view 비교·렌더 예산.
- src/token-engine.js: mountTokenEngine, DOM/SVG 렌더러, keyed reconciliation, intent 전달, lifecycle.
- src/token-engine.css: .ba-token-* scoped CSS, 기본 fallback, CSS custom properties.
- src/token-adapters.js: 선택적 FX/숫자/지도/입력 adapter. 독립 실행 가능한 no-op 기본.
- token-lab/index.html + token-lab/lab.js: 가상 구성물 테스트, 독립 실행. Stage 06.
- tests/token-model.test.mjs, tests/token-engine.test.mjs: 순수 함수 및 DOM/브라우저 계약. 기존 test runner에 맞춰 조정.
- docs/TOKEN-ENGINE.md: 이 문서.
게임에는 안정화 이후 mount()에서 SDK 인스턴스 1개 생성, destroy()에서 해제. 초기 단계는 직접 import만 허용하며 ctx.token 전역 주입은 후속 승인.

## 3. 데이터 계약
모든 id는 인스턴스 범위의 고유하고 안정적인 문자열. seat는 0 기반 정수 또는 null. 종류(kind)와 실제 자원 종류(type)는 분리. 타입별 그림과 크기는 재사용 가능한 definitions로 관리.
```js
const definitions = [
 {type:'ruby', kind:'chip', label:'루비', artKey:'token-r',
  fallback:{shape:'circle', color:'#b54248', glyph:'R'},
  size:40, material:'plastic', stack:'vertical'},
 {type:'firefighter', kind:'miniature', label:'소방관',
  artKey:'crew', fallback:{shape:'pawn',color:'#b8a076',glyph:'F'},
  size:48, material:'plastic', stack:'single'}
];
const snapshot = {
 revision:0,
 zones:[
  {id:'bank', layout:'vertical', anchor:'bank'},
  {id:'truck-0', layout:'slots', capacity:4, anchor:'cargo-0'}
 ],
 tokens:[
  {id:'bank-ruby',type:'ruby',quantity:7,owner:null,
   location:{zoneId:'bank',slot:0},visibility:'public',
   states:[],interactive:true,rotation:0},
  {id:'crew-0',type:'firefighter',quantity:1,owner:0,
   location:{boardId:'city',anchorId:'cell-12',x:250,y:150},
   visibility:'public',states:['active'],interactive:true,rotation:0}
 ]
};
```
- kind: miniature/chip/resource/pawn/marker/vehicle. 커스텀 type 허용, kind는 알려진 값만.
- quantity: 공개일 때 0 이상 safe integer. 비공개는 null, 추정 수량을 넣지 않는다. 0이면 기본 숨김, showEmpty zone은 placeholder 유지. 단일 piece는 1. stack은 하나의 논리 id이며 개별 렌더 조각은 파생 key.
- location: zoneId+slot 또는 boardId+anchorId/월드 x,y 중 한 가지. 슬롯 index는 0 이상 정수. 좌표 및 angle은 유한수. 여러 개의 동일 칸 토큰은 별도 id, 안정된 layer/order. z-layer는 background < marker < resource < pawn/vehicle < overlay, 게임별 override 허용.
- states: active/selected/disabled/locked/exhausted/injured/target 등. selected/hover/preview는 기본 로컬 UI 상태; 게임의 상태와 합쳐 렌더하되 네트워크/저장 금지. disabled/locked는 intent 차단; 규칙의 최종 승인은 게임만.
- visibility: public/masked. 소유자 전용/hidden은 게임 adapter에서 먼저 필터링하여 public 또는 masked만 전달. hidden은 레코드 자체가 없어야 한다. masked 레코드에는 정확한 수량, 원래 type, artKey, 라벨, 위치 등 비공개 식별 정보가 없어야 함; 공개 허용된 anchor와 중립 id만 사용. generic unknown silhouette 고정. DOM, aria, data attr, 로그, FX, 이벤트, 캐시에서 비공개 정보 유출 금지.
- 게임은 자신에게 공개된 view만 전달하며 renderer는 권한 경계가 아니다. 전체 authoritative state 전달 금지.
- rotation 단위 degree; 이미지 기본 방향은 정의에서 명시. 선택 링·그림자·상태 배지는 고정 footprint 바깥 absolute overlay이며 hitbox를 변경하지 않는다.
- 입력 객체 수정 금지. 중복 ID/잘못된 revision/유효하지 않은 quantity·좌표·capacity는 validation 실패. snapshot은 원자적으로 검증 후 적용, 실패 시 이전 정상 화면 유지 및 값 없는 진단.

## 4. 스택 / 렌더 정책
single, vertical, fan, grid, slots, compact, masked. vertical/fan 기본 최대 5개, 설정 최대 7개. grid/slots 기본 최대 24개, 초과는 요약/페이지 또는 game-owned 용량 안내. 실제 수량과 시각 수량 별개. 0/1/5/7/32/1000 검증. 복수 type은 별 그룹으로 유지. masked는 수량과 무관하게 동일 markup/크기. slots는 capacity에 맞춰 빈 슬롯 유지; 과용량은 규칙을 수정하지 않고 명시적 overflow 요약 및 개발 진단. 토큰의 상태나 수량 변화로 주변 레이아웃이 튀지 않도록 고정 footprint를 사용한다.
HTML은 단일 button 또는 span과 aria-label. SVG는 g + image/shape + title, 상위 지도 선택 계약과 겹치지 않도록 하나의 이벤트 소유자 지정. image 실패 시 기본 도형/문자 fallback, 이미지 없음도 플레이 가능. 사용자 제공 문자열은 textContent/DOM API 사용. HTML 삽입, inline event string, eval 금지. art resolver는 신뢰된 archive 자산 경로만 사용; script URI, 원격 불명 URL 거부.
토큰마다 독립 애니메이션 루프를 만들지 않는다. 정적 상태에서 RAF 없음. keyed update, 변경된 그룹만 변경. animation transform/opacity, 정적인 그림자, 장식은 pointer-events:none. 인터랙티브 토큰은 44px hit target을 목표로 하되 조밀한 보드에서는 지도 후보 선택 UI 및 키보드 대체 사용. 색+문자/심볼로 소유자 구별.

## 5. 공개 API (v1 계약, 구현은 다음 단계)
```js
import {mountTokenEngine} from '../src/token-engine.js';
const token = mountTokenEngine(root, {
 definitions, resolveArt: (key)=>ctx.art?.(key)?.[0]||null,
 adapters:{fx, numbers, map, input, theme},
 onIntent(intent){ /* 게임의 legalMoves/commit 호출 여부는 게임이 결정 */ }
});
token.setView(snapshot,{animate:false});
token.setSelection(['crew-0']); // local only, 공개/interactive id만
token.setView(nextSnapshot,{animate:true, events:[{
 id:'rev-1:take-0',kind:'transfer',type:'ruby',quantity:1,
 from:{zoneId:'bank',slot:0},to:{zoneId:'truck-0',slot:0}
}]});
token.getAnchorRect('bank-ruby'); // DOMRect-like or null
token.setPreferences({motion:true,speed:1,quality:'normal'});
token.cancel(); // 연출/미리보기/drag 취소, 확정 view는 보존
token.destroy(); // listeners, observers, jobs, owned nodes 모두 해제, idempotent
```
setView: 첫 진입 및 reconnect/revision gap은 최종 상태만 적용. 같은/낮은 revision은 무시; 새 세션은 새 인스턴스. 연속 revision일 때만 events 연출 허용. 로컬 게임도 adapter가 monotonically increasing revision을 만든다. event id는 revision 범위에서 중복 금지; 동일 이벤트 재생 방지, gap 시 과거 효과 생략. events는 presentation-only, 없어도 최종 화면은 같아야 한다. 이전 anchor 측정 → 새 view 반영 → 새 anchor 측정 → 선택적 연출. 다음 갱신/skip/destroy 시 이전 ghost 취소. 이벤트는 공개 view에서 파생한 데이터만.
intent = {kind:'select'|'activate'|'drop'|'cancel', tokenId, target?, source:'pointer'|'keyboard'|'external'}; drop은 규칙 명령이 아니라 요청. engine은 quantity나 위치를 직접 변경하지 않으며 selection과 preview만 변경 가능. rejected move는 selection/preview 취소 및 원상 표현. 승인된 view와 애니메이션 완료 여부는 독립.
HTML/SVG 두 백엔드 동일 모델; 다른 DOM root/iframe에 같은 instance 공유 금지.

## 6. 공용 엔진 연동 계약 및 소유권
- FX/SFX: 실제 src/fx.js의 ctx.fx.scope(root), fly/flyMany/pop/float/burst/sfx/skip/destroy를 adapter에서 사용. 토큰 전용 FX 엔진 신설 금지. 독립 LAB은 no-op 또는 간단한 무음 fallback. 기존 설정과 prefers-reduced-motion, fast 모드 존중. 엔진이 생성하지 않은 공유 FX scope는 destroy하지 않는다.
- NUMBER: src/number-motion.js의 bind/set/count/settle 등은 host 제공 ctx.numberMotion을 이용. slot/group별 안정적인 binding key, 필요 시 정적 text fallback. 새 숫자 엔진 금지. 공개 수량만 넘긴다.
- MAP: 별도 branch의 mountBoardMap(container,{width,height,items,onSelect}) / setData / getCamera / destroy 계약 확인. 월드 좌표, 줌, 카메라, hit candidate, 경로는 map 담당. 현재 map setData는 재생성 방식이며 외부 keyed token layer API가 확인되지 않음. v1은 map adapter가 token item으로 변환하거나 game-owned SVG g에 렌더하는 두 방식 중 하나만 사용. map의 기본 token glyph와 token overlay 동시 렌더 금지. 장기적으로 keyed layer/좌표 변환 계약을 지도 마스터와 합의한 뒤 도입. 해당 branch 직접 import 금지.
- DRAG: input adapter가 pointer capture, threshold, scroll, snap, rotation, cancel 처리. 토큰 renderer는 hit target 및 source id/anchor 제공. 외부 input adapter가 있으면 내부 drag listener 등록 금지. 단순 클릭/키보드는 기본 지원. 지도 pan/pinch와 token drag 우선순위는 adapter 협의. 아직 공용 drag API를 가정하지 않는다.
- THEME/LAYOUT/CARD: token CSS 변수와 container anchor를 소비; 공용 테마/레이아웃 파일 직접 수정 금지. card engine이 카드 모양 구성물을 소유하고 token engine은 독립 자원 표현만. 아줄/프로젝트L/킹도미노의 배치 규칙과 shape 충돌은 지도·타일/드래그 측 소유. 주사위는 dice 엔진 소유.
- iframe: 민트 딜리버리는 srcdoc + postMessage 구조. 직접 부모 DOM 접근/새 메시지 프로토콜 임의 추가 금지. 이식 단계에서 같은 module을 iframe 내부에 안전하게 번들/로드하는 방안 검토. source/origin/session 검증, 기존 규칙 및 저장 호환성 검증 전까지 legacy 유지.

## 7. 성능 예산 (초기 설계 목표, 측정 전)
동시 ghost 8개, 이동 이벤트당 시각 샘플 최대 6개, 기본 stack 5개, 최대 7개, 화면 전체 표시 조각 기본 240개. 조밀한 보드에서는 저우선순위 장식을 먼저 줄이고, 실제 논리 토큰/접근 가능한 합법 선택을 임의 삭제하지 않는다. 240개 초과 시 지도 culling/집계/간단 도형 및 페이지 정책을 적용하고 수량·상태는 유지. 비공개 수량은 예산 계산에도 사용 금지.
정지 시 RAF 0, 숨겨진 탭/저사양/모션 off는 즉시 최종 상태. 목표 60FPS (기기별 측정, 보장 아님), 390x844와 360x800, 태블릿 가로, FHD/UHD. 동일 snapshot 반복 시 DOM 변경 0 목표. mount/destroy 반복 후 orphan node/listener/RAF 0. 실제 성능 측정에서 예산 조정 가능.

## 8. 시범 이식 및 회귀 검증
1. 스플렌더: drawBank, fly, 선택 수량·황금·구매 차감. 현재 공급 수량 preview와 확정 상태 분리. 카드/합법 행동/온라인 view 동일.
2. 노땡스: 현재 index의 nothanks-revival.js 기준. 구버전 nothanks.js의 fx.flyMany와 비공개 표현 참고만. 상대 칩 숨김, 1개 지급, pot 회수, 3~7인, 재접속.
3. 플래시 포인트: SVG 80칸, 차량 2칸 회전, 대원/화재/연기/POI/상태 레이어, 가족/숙련자, 다중 토큰. 좌표 및 기존 action unchanged.
4. 마퀴: pawnImg, 비율 위치 및 순찰/일꾼, 목표 큐브와 비활성 상태.
5. 민트 딜리버리: mints(a,cap), 적재함, 배송, 차량, iframe/저장.
6. 티켓 투 라이드: route 내 회전된 열차/기차역, 지도 zoom/pan, 대량 렌더.
후속 S급: 라마, 킹도미노, 보난자, 패치워크, 아줄. A급: 프라이데이, 러브레터, 13클루, 오차드/그로브/포리지, qoc, 프로젝트L, 레지사이드/인페르노. 이식은 범용화가 실익 있는 범위만 한다.
검증: pure model invalid cases, deterministic stack, DOM identity, zero/large quantity, missing image, duplicate ids, masked DOM/aria/FX leak, keyboard, overlap, skip/destroy, revision ordering, rejected/duplicate event, network reconnect, resize, rapid updates. 대표 게임의 규칙·AI·저장·온라인 기존 테스트를 동일 seed 및 fixture로 비교하고 브라우저 검수. 미실행 시험은 완료로 표시 금지.

## 9. 단계별 작업지시
03 핵심 렌더링: model validation, stable identity, HTML/SVG, fallback, owner/state, lifecycle. unit tests 필수.
04 스택/수량: 7 layout modes(single 포함), visibility, capacity, number adapter, large count tests.
05 상호작용: intent, transition/transfer adapter, cancel, revision tests. drag/map API 미확정 시 adapter stub만.
06 TOKEN LAB: synthetic fixtures, 6 kind, stacks, privacy, orientation, stress, FX off, mount/destroy 및 수치 표시. 기존 UI LAB 미수정.
07 아트: 기존 자산 재고 확인 후 부족분만. SVG fallback으로 검증; 54종 전량 선제 제작 금지.
08 대표 6게임 이식: 별도 커밋, 기존 경로 유지·복구 가능, 순서별 검증.
09 종합 테스트: unit + browser + real device + online + leak/perf. 측정값과 미검증 항목 기록.
10 SDK 편입: latest main rebase/merge 충돌 해결, 공용 엔진 담당자와 API 확인, regression 통과, 변경 목록 및 PR 제공. 사용자 승인 이후에만 병합/PWA 갱신.


## 호스트·아트 합성 계약
### Art composition update
Definitions opt in using tint:'resource' (fallback color), tint:'owner' (public owner color), or tint:'none'; base:'round'|'square'|'hex'. The original art stays unmodified by default. Portable CSS filter tint is approximate, not a pixel-exact color match. State icons (injured, locked, exhausted, active, target, protected) use optional master PNGs; disabled uses glyph. Up to three priority badges rendered, all states retained in accessibility label. HTML and SVG token bodies and bases share the same public definition. Public zone tray:'round'|'rect'|'slot' enables HTML free-layout tray wrappers; slots use tray:'slot' on HTML/SVG inventory. Non-slot SVG tray art is not implemented; no independent tray coordinate system. Tray master keeps native proportions with contain; no separate rim/felt tint yet. No JSON uses CSS/SVG shapes and glyphs. Flight remains neutral fallback. TOKEN LAB v0.7 demonstrates three bases, three trays, both tint modes and protected state, and provides installed-art/fallback toggle. Added 14 renderer checks (54 total) and four lab fixture checks (25 total). Browser smoke extended but not executed in this environment; actual display, device FPS and game integration pending. No game or main changes.

위 내용은 당시 호환·렌더 계약이며 현재 기능과 검수 여부는 소스·CI 확인. [기존 호스트 원문](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/TOKEN-ENGINE-HOST-INTAKE.md).
