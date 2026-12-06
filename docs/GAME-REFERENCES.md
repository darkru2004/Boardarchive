# 게임별 규칙 근거·아트·검수 자료

현행 버전/지원 여부는 [GAME-STATUS](GAME-STATUS.md), `games/index.json`, 실제 코드 및 테스트로 확인한다. 아래 고정 원문은 조사 당시의 자료이며 현재 개발 범위나 미병합 상태를 지시하지 않는다. 규칙 근거, 확장 제한, 아트 ID 및 디지털 해석을 확인할 때 사용한다. 캐스캐디아는 최신 원문의 base scope correction 이후 기록을 우선; 드래프토사우루스는 물리 확장 보드 완전 일치 미확인; 퀵스 변형은 재구성 자료 제한 확인. 기존 게임 아트 주문서의 일반 배경 항목은 신규 게임에 복제하지 않는다.

- [CANT-STOP-ART](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CANT-STOP-ART.md)
- [CASCADIA-PLUS-DEVELOPMENT](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CASCADIA-PLUS-DEVELOPMENT.md)
- [DRAFTOSAURUS-ALL-BOARDS](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/DRAFTOSAURUS-ALL-BOARDS.md)
- [DRAFTOSAURUS-ART-ORDER-V2](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/DRAFTOSAURUS-ART-ORDER-V2.md)
- [DRAFTOSAURUS-PRECISION-AUDIT](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/DRAFTOSAURUS-PRECISION-AUDIT.md)
- [LAS-VEGAS-DEVELOPMENT](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/LAS-VEGAS-DEVELOPMENT.md)
- [QWIXX-VARIANTS](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/QWIXX-VARIANTS.md)
- [SUZUME-JONG-DEVELOPMENT](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/SUZUME-JONG-DEVELOPMENT.md)
- [duel/README](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/duel/README.md)
- [duel/CROSSCHECK](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/duel/CROSSCHECK.md)
- [duel/OFFICIAL-SOLO](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/duel/OFFICIAL-SOLO.md)
- [duel/CONNECTION](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/duel/CONNECTION.md)
- [duel/PRESENTATION-SDK](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/duel/PRESENTATION-SDK.md)
- [duel/RELEASE-AUDIT](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/duel/RELEASE-AUDIT.md)


## 드래프토사우루스 현행 계약

### DRAFTOSAURUS — 통합 게임 규격 및 검수 기록

2026-12-06 기준 main b09d85e239 등록부: v0.1.6, 2–5석, 방번호 연결 최대 인간 4명, dialoguePack 활성. 등록/구현 확인과 실기 합격은 별개다. 현재 소스와 공용 SDK 표준이 과거 단계별 미병합 기록보다 우선한다. 아트 주문서는 [DRAFTOSAURUS-ART-ORDER-V2.md](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/DRAFTOSAURUS-ART-ORDER-V2.md), 고정 슬롯은 draftosaurus-art-manifest.json을 유지한다. 설치된 아트와 영구 ID를 변경하지 않는다.

## 현행 게임별 계약
- 여름/겨울, 두 계절 연속 합산 점수와 합산 T-rex 동점 처리(디지털 해석), 2인 버림 및 배치 주사위/격리소. Marina/Aerial은 대표 양면 및 좌석별 프로필을 구현했으나 5개 실물 보드의 정확한 배정·종별 심볼을 모두 입증하지 못했다. 물리 원작과의 완전 일치를 주장하지 않는다. 어린 선공은 configurable first seat/seeded RNG로 해석했다. 격리소에서 옮길 때 다리 발동 여부는 해석이며 공식 확인 필요.
- Aerial: 두 면 모두 5둥지; 기본 1 두 개, 2 두 개, 3 하나; 분기형 1, 2a 두 개, 2b, 3a, 2b는 3a 해금 금지. Marina 직선 4다리(2개는 대체 종 선택), 끝 점수 6; 분기형은 공식 그림 기준의 대표 배치. 기존 좌표/점수/이동 그래프를 임의 변경하지 않는다. 알 종류 공개, 상대 내부 ID/손패/미확정 선택 비공개.
- BoardSpace/BoardDrag/Token/Dice/FX 공용 엔진, 게임별 화면, 공개 스냅샷과 권한 검증. 확정 intent는 한 번, 좌석/phase/step 검증, 동시 선택은 같은 단계에서 유효, 모두 확정 후 원자적으로 해결 및 패 전달. 방장은 RNG/상태 소유, 손님은 자신의 손패와 공개 공원/준비/점수/확정 사건만 수신. refreshState와 공개 ready note로 동시 lock 처리, stale/duplicate/seat forgery 거부. 기존 대타·재접속/결과 계약 사용. 모의 relay와 실제 기기/Worker 검증을 구분한다.
- 모든 판정 슬롯·길·사랑의 다리·점수 조건은 코드. 승인된 겨울, 분기/직선 Marina, Aerial A/B 사용; 실패 시안을 재도입하지 않는다. 여름 portrait 1200×1800 그림은 board-summer slot 01 유지, 1:1/미설치 시 원래 grid fallback. 지도별 정규화 좌표와 Marina 가로 UI/회전 fallback/선택적 fullscreen orientation lock 유지, 지도 이탈 때 해제. 8종 미플 512×512 투명. 사용자 실제 설치 그림과 크기 fixture 검수는 구분한다.
- FX는 확정된 공개 이벤트만: 물결·착지·T-rex·알·쌍·최대 3개 해양 목적지·우리 완성·실제 양의 점수 delta·라운드·승리. 공용 SFX 재사용(실제 물/포효 녹음이라는 주장 금지). 같은 identity의 공개 토큰만 safe art ghost로 이동, 비공개 손패 및 숨은 지도 전환 flight 금지. layout 후 측정, destination 임시 conceal 및 cleanup, 재접속/초기/갭에 역사 FX 재생 금지. 게임/토큰 SDK의 중복 SFX 금지, reduced motion/fast 준수.
- 20 캐릭터 성향 및 120개 한국어 대사(6종 이벤트) 적용 기록. 테스트의 역사적 수치는 아래 원본에서 확인. 실물 5개 보드 매칭, 공식 edge case, 실제 설치 아트와 S25 Ultra, 물리 기기 간 연결을 최종 합격으로 표시하지 않는다.

## 원작 규칙 근거
- 본판: https://cdn.1j1ju.com/medias/e1/9f/12-draftosaurus-rulebook.pdf
- Marina: https://cdn.1j1ju.com/medias/48/c2/f5-draftosaurus-marina-rulebook.pdf
- Aerial: https://cdn.1j1ju.com/medias/30/38/db-draftosaurus-aerial-show-rulebook.pdf
- 상세 근거·이전 테스트 원문은 아래 고정 기록.

## 통합한 원본 보고서 (역사 기록)
[DRAFTOSAURUS-ALL-BOARDS.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-ALL-BOARDS.md) · [DRAFTOSAURUS-FX-V14.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-FX-V14.md) · [DRAFTOSAURUS-ONLINE-V16.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-ONLINE-V16.md) · [DRAFTOSAURUS-PORTRAIT.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-PORTRAIT.md) · [DRAFTOSAURUS-PRECISION-AUDIT.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-PRECISION-AUDIT.md) · [DRAFTOSAURUS-SDK-STAGE01.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-SDK-STAGE01.md) · [DRAFTOSAURUS-SDK-STAGES02-06.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-SDK-STAGES02-06.md) · [DRAFTOSAURUS-TOKEN-FLIGHT-V15.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DRAFTOSAURUS-TOKEN-FLIGHT-V15.md)

## 듀얼 현행 계약

### DUEL PROJECT — 통합 게임 규격 및 근거

2026-12-06 기준 main b09d85e239 등록부: 7-wonders-duel v0.13.1, duel-middle-earth v0.12.0, 각각 2인·연결 1명 손님·dialoguePack 활성. 기본판 이외 모드 및 화면 검수의 현재 상태는 상위 GAME-STATUS.md와 실제 소스를 확인한다. 과거 설계의 ready:false·미등록·미병합은 해당 시점 자료이며 현행 등록/실기 합격 증명이 아니다. 원작 데이터 불확실성은 [CROSSCHECK.md](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/duel/CROSSCHECK.md) 보존. 기존 ID·규칙/AI·저장/연결 계약 임의 변경 금지.

- 권위 엔진은 승인된 행동만 처리, 의사결정 preview는 순수하고 승인된 결정만 인간형 memory에 기록한다. 규칙과 성격 RNG 분리. 20 캐릭터의 게임별 선호와 120문장씩의 두 한국어 대사 팩, threshold 신규 초과 시 공개 pressure event, 과거 save의 프로필 유지. 공식 SOLO는 일반 캐릭터 대사 없음. 뒤집히지 않은 카드/미공개 목록은 AI와 상대에게 제공 금지.
- 과거 intake/캐릭터 준비 보고서: [DUEL-PROJECT-STAGE7.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DUEL-PROJECT-STAGE7.md) · [DUEL-PROJECT-STAGE8.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DUEL-PROJECT-STAGE8.md).
- 다음 네 계약은 당시 실제 구현 기록을 보존한 것이며 현행 소스의 추가 확장/수정을 덮어쓰지 않는다.

## 7 Wonders Duel official solo intake
Base 69e8ba1dec650b967de697796c022df139e22ed1. Official English P&P rules: https://tesera.ru/images/items/1684114/7_wonders_duel_solo_rules_en.pdf (folded sheet, bottom half rotated). New option in the existing game's initial screen. Leader decision cards are never supplied to the public view before draw; the current revealed card is public. Two rounds of three Wonders, human chooses two, remaining is leader prebuilt. Leader builds for free, resolves ordinary card effects, takes science progress tokens by decision direction, and chooses to start the next age when entitled. Leader's prebuilt Wonder effects are restricted to immediate military/coin/random unused progress; score counts all printed VP. No character dialogue during official solo. Base 2p mode remains unchanged. Initial Agriculture coin effect applied at setup; same-column ties in directional selection follow existing data helper row order. Archive result uses existing two-seat record contract, leader is identified in summary; separate solo statistics not implemented. No art or expansions.


원본: [OFFICIAL-SOLO.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/OFFICIAL-SOLO.md)

## Duel presentation SDK v0.11
Layered on official SOLO PR #139. Card renderer and inspector, token host, BoardSpace map, BoardDrag and major number slots are used directly. Card layout retains each slot's x/row; 5:7 card faces, 45% vertical row step, fixed empty positions. Hidden views use only opaque slot id, age back, face. Base/solo rules and AI untouched by this presentation change. Middle-earth map is a schematic topology, not a final geographic artwork. Region choices and military moves always validate against current legal actions. Card drag targets build/sell/wonder; ambiguous Wonder prompts preserve choice, and Middle-earth landmarks retain dedicated actions. Tokens render quantity and owner; movement FX for accepted card actions use scene SDK with captured rect; token movement animations not enabled while anchor DOM is recreated. Game-specific art groups and SFX are not defined in this stage. Full-height physical mobile check remains needed.

원본: [PRESENTATION-SDK.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/PRESENTATION-SDK.md)

## Duel connection v0.12
Base UI PR #140 (25ea1d52080b9702631af3da08f9cbd84fba3719). Existing room-code transport and common reconnect/takeover host. Authoritative game state stays at host; guest only gets engine view for its seat. Actions use the game revision and index into current seat legal moves in addition to transport revision. Host validates actor, ownership and action index. Guest blocks interaction until authoritative view; no optimistic rules or local guest RNG. SOLO offline only. Existing host rematch and record contracts remain; physical cross-network and production Worker end-to-end tests are still required. No art, game rules, server protocol or existing game changes.

원본: [CONNECTION.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/CONNECTION.md)

## Basic edition release audit
Art explicitly deferred. Verify both seat assignments across 120 deterministic varied-action games per title, private projections, rejected forged/stale/duplicate actions, exact replay after JSON restore, terminal results. Online terminal result is published immediately, without waiting for host result-screen click. One shared action validator for mount and native connection tests. Official solo is rejected by the connection action validator. No rules/data/AI or server changes. Production Worker cross-device and real physical screen fit remain unverified.


원본: [RELEASE-AUDIT.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/RELEASE-AUDIT.md)

상세 원작 대조 및 최신 주문서는 위 고정 원문 참조. 규칙/아트 변경 없음.

## 미니빌 2 (Machi Koro 2)
- 본판 40종 및 랜드마크 프로모 3종의 비용·효과 조사 원문: [고정 조사 기록](https://github.com/darkru2004/Boardarchive/blob/e2956dbd036bd5c2da3788f5a047c3b1892185e7/docs/TEMP-MACHI-KORO-2-CARDS.md). 실제 실행 데이터는 `games/machi-koro-2-engine.js`의 `cards` 및 처리 로직. 공식 규칙서와 실물 사진 출처는 조사 원문 참조. 임시 MD는 현행 문서 상한 및 자료 통합 규칙에 따라 엔진 데이터 전환 후 정리하고, 프로젝트 종료 시 이 임시 참조도 제거한다. 원작 이미지 파일 미포함.
