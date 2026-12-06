# DRAFTOSAURUS — 통합 게임 규격 및 검수 기록

2026-12-06 기준 main b09d85e239 등록부: v0.1.6, 2–5석, 방번호 연결 최대 인간 4명, dialoguePack 활성. 등록/구현 확인과 실기 합격은 별개다. 현재 소스와 공용 SDK 표준이 과거 단계별 미병합 기록보다 우선한다. 아트 주문서는 [DRAFTOSAURUS-ART-ORDER-V2.md](DRAFTOSAURUS-ART-ORDER-V2.md), 고정 슬롯은 draftosaurus-art-manifest.json을 유지한다. 설치된 아트와 영구 ID를 변경하지 않는다.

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

---

## 역사적 pre-art 인계 — Draftosaurus — pre-art handoff

## Scope
Implementation and pre-art freeze on `feature/draftosaurus-sdk`. No main merge, production registry entry or art generation. The art manifest is `docs/draftosaurus-art-manifest.json` (17 fixed IDs). The runtime supports missing art.

## Completed
- Summer and winter, 2–5 seats, base consecutive summer/winter match with aggregate scores and aggregate T-rex tie-break (digital interpretation).
- Marina and Aerial Show representative sides, including per-seat expansion profiles. The five exact printed board assignments are not independently verified; defaults remain representative, not a claim of original-board parity.
- Shared board, drag/drop, token and dice integration; season rebuild and optional asset lookup. All rule indicators, paths and species symbols are code overlays, separate from background imagery.
- 20 character traits integrated; 120 dialogue lines across 6 events. Host dialogue loading requires the future registry entry with `dialoguePack: true`.
- 480 two-player AI pilot games; 288 revised regression games in JS isolate; 32 seasonal matches and asset/profile/dialogue assertions passed. The earlier full SDK CI passed. Revised native precision/pre-art tests and browser job passed as of this checkpoint; full revised SDK regression was still running: https://github.com/darkru2004/Boardarchive/actions/runs/47518443435

## Art production
Eight transparent 512×512 wooden dinosaur meeples; two 1200×1200 season boards; two Marina backgrounds; two Aerial backgrounds; background, cover and logo. No UI marks, score numbers, printed species requirements or embedded slots on board art. Follow exact IDs and dimensions in the manifest. Cover/logo are archive-facing assets, not gameplay requirements.

## Remaining release gates
Check final revised regression result; verify physical expansion board assignments when reference material is available; after art import, perform device/visibility and actual dialogue-host checks. Online play, production registry integration and main merge are separate release work. Latest main SDK interfaces inspected, not merged into this branch.

