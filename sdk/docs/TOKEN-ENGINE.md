# TOKEN ENGINE — 현행 진입점 및 호환 규격

2026-12-06 문서 통합. main 53ce6d6d74에서 sdk/core/token-model.js, sdk/src/token-engine.js, token-host.js, token-adapters.js, token-art.js 및 createTokenHost/mount 존재를 확인했다. 실제 사용은 SDK 표준의 ctx.tokens.mount와 [TOKEN-ENGINE.md](TOKEN-ENGINE.md)를 참고한다. 아래 Stage 02 설계의 구현 전·병합 금지·제안 경로 표기는 역사적 기록이며 현재 승인/실행 상태가 아니다.

## 현재 사용 계약
- 공개 상태만 투영. 게임의 자원 수량/합법수/배치/저장/AI/연결은 게임 소유. HTML/SVG keyed 렌더, 안전한 anchor 및 입력 intent; 키보드/클릭 보존. 위치·수량을 엔진이 직접 확정하지 않는다. 외부 입력 adapter와 포인터 중복 처리 금지, revision 검증, cancel/dispose. 전용 anchor/좌표와 SVG viewBox 보존.
- single/vertical/fan/grid/slots/compact/masked, 실제 수량과 표현 수량 구분; 가려진 그룹의 수량 유추 금지. 슬롯 충돌/overflow 진단과 실제 수량을 표시 압축과 분리. 수평 슬롯은 게임 소유 local scroll. 세부 렌더 예산과 스택 제한은 최신 코드 우선.
- 승인된 연속 revision만 move/transfer/gain/consume FX. 초기/오래된/gap·masked transition 재생 금지. 기존 fx.scope/fly/sfx와 numberMotion만 사용, 게임과 FX 중복 금지, 중립 ghost는 비공개 DOM 복사 금지. 소유한 동작·자원만 정리, reduced motion/hidden tab 존중. 정적 HUD는 폰트. optional art 우선순위 게임별 > 공용 > CSS/SVG fallback, 기존 ID/아트/저장 보존. Shadow/SVG/트레이 등의 실제 지원 여부는 코드 확인.
- 스플렌더 pilot: 공개 supply/플레이어 토큰, 기존 버튼·금색 예약·반납·카드·선택 미리보기 유지. 전용 아트 재착색 금지, 구형 호스트 fallback, 승인된 delta에서만 transfer, 중복 gem flight 금지. 이전 pilot/LAB 검사는 현재 실기 합격을 의미하지 않는다. tests/token-*.test.mjs 및 token-lab.browser.py 실제 결과 확인.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
[TOKEN-ENGINE-STAGE03](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE03.md) · [TOKEN-ENGINE-STAGE04](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE04.md) · [TOKEN-ENGINE-STAGE05](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE05.md) · [TOKEN-ENGINE-STAGE06](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-ENGINE-STAGE06.md) · [TOKEN-SPLENDOR-PILOT](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/TOKEN-SPLENDOR-PILOT.md)

---

## 역사적 설계·단계별 개발 기록
[통합 전 상세 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/docs/TOKEN-ENGINE.md)에 고정 보존. 과거 미구현/병합 보류/실험 브랜치 지침은 신규 개발에 적용하지 않는다. 현행 계약과 실제 main API를 우선한다.

## 호스트·아트 합성 계약
### Art composition update
Definitions opt in using tint:'resource' (fallback color), tint:'owner' (public owner color), or tint:'none'; base:'round'|'square'|'hex'. The original art stays unmodified by default. Portable CSS filter tint is approximate, not a pixel-exact color match. State icons (injured, locked, exhausted, active, target, protected) use optional master PNGs; disabled uses glyph. Up to three priority badges rendered, all states retained in accessibility label. HTML and SVG token bodies and bases share the same public definition. Public zone tray:'round'|'rect'|'slot' enables HTML free-layout tray wrappers; slots use tray:'slot' on HTML/SVG inventory. Non-slot SVG tray art is not implemented; no independent tray coordinate system. Tray master keeps native proportions with contain; no separate rim/felt tint yet. No JSON uses CSS/SVG shapes and glyphs. Flight remains neutral fallback. TOKEN LAB v0.7 demonstrates three bases, three trays, both tint modes and protected state, and provides installed-art/fallback toggle. Added 14 renderer checks (54 total) and four lab fixture checks (25 total). Browser smoke extended but not executed in this environment; actual display, device FPS and game integration pending. No game or main changes.

위 내용은 당시 호환·렌더 계약이며 현재 기능과 검수 여부는 소스·CI 확인. [기존 호스트 원문](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/TOKEN-ENGINE-HOST-INTAKE.md).


### S3 이동 연출 연결
- mount 옵션 `fxOwner:'token'|'game'`와 `soundOwner:'token'|'game'`로 동일 사건의 비행과 소리 주체를 각각 하나만 선택한다. 기존 artFlight는 게임 소리 소유 기본값을 유지한다. `setView(view,{events,presentedTokenIds,presentedEventIds})`는 확정된 이동만 처리한다. 드래그로 이미 보여 준 이동을 제외한다. 공용 이동/자원 정리와 소리 설정은 [FX-GUIDE.md](FX-GUIDE.md) 참조.
