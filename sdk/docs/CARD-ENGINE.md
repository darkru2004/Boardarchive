# CARD ENGINE — 현행 진입점 및 호환 규격

2026-12-06 문서 통합. main 53ce6d6d74의 sdk/core/card-engine.js, card-layout.js, card-zones.js, card-interaction.js 및 sdk/src/card-kit.js, renderer/hand/inspector/adapters 존재와 createCardKit 공개 API를 확인했다. 아래 Stage 02 설계는 역사적 계약이며, 제안 경로·미구현·병합 보류 상태는 현행 증거가 아니다. 실제 구현과 최신 SDK/사용자 규칙을 우선한다.

## 현재 사용 계약
- **2026-12-24 신규 카드 표현:** 앞뒤 각 면을 고정 문구/수치/기호/테두리를 포함한 완성 이미지로 렌더한다. 런타임 텍스트/숫자/프레임 합성 금지; 카드 클릭 시 해당 이미지 전체 확대가 기본. 선택 표시·상태 입력·접근성은 카드 외부 기능/연출로 유지. 무자산 fallback 및 기존 게임 렌더러와 ID는 보호. 공용 엔진은 레이아웃 기능·입력·선택·확대·이동 FX를 제공하며 시각 테마를 강제하지 않는다.
- createCardKit({root,definitions,backs,resolveArt,numbers,numberMotion,fx,fxOwner,allowDrop,factories,onIntent,onError}); mountZone, setView, inspect, connectInput, openPublicList, closeInspector, setSelection, setSort, getAnchor, getView, refreshLayout, cancel, stats, dispose. 게임의 실제 합법수/상태/AI/네트워크·숨은 정보는 게임 소유. FX 기본 소유자는 game; card opt-in과 중복 금지. allowDrop 기본 거부, 승인된 의도만 처리.
- 공개 스냅샷 전체 사전 검증; 중복 ID/비공개 정보/잘못된 geometry 거부. 오래된 revision 무시, 최초/fullSync/gap은 FX 재생 금지. count-only는 공개 뒷면과 공개 수량만, unknown은 ?; top/list는 제공된 공개 데이터만. 정렬 잠금/선택/확대 권한 및 가려진 카드 접근성 유지. 원본 비율, 영구 자산 ID, 사용자 설치 그림 보존. 카드 자체를 공용 버튼 프레임으로 덮지 않는다.
- renderer/hand/layout/zones/inspector/adapters와 해당 scoped CSS를 owning document/ShadowRoot에서 사용. 입력 adapter는 실제 권한과 revision 검사, pointer/click 충돌 방지, 해제 계약 준수. 공용 drag API를 확인해 연결하고 별도 제스처 엔진을 중복 제작하지 않는다. FX/숫자/자산 lease는 소유한 범위만 정리, 애니메이션이 게임 규칙 진행을 막지 않는다. 정적 HUD 숫자는 폰트, FX 숫자만 공용 이미지 후보(원본 카드 아트 보존). 실제 구현의 세부 파라미터/예산은 소스 우선.
- UNO pilot은 규칙/AI/네트워크 view 원본 보존, native FX 소유, transform/clip 외부 flight 및 실제 motion-enabled 검증이 핵심이다. 과거 검증의 미실행 브라우저·실기·온라인·FPS를 현행 합격으로 간주하지 않는다. 실게임 적용 상태는 GAME-STATUS.md와 현재 소스에서 확인. tests/card-*.test.mjs 및 card-*.browser.py의 실제 존재·결과를 확인한다.

## 카드 UI 프리셋 — 사용자 지정 (2026-12-11)

이 절은 기존 게임의 사용자 지정 프리셋 호환 기록이다. 신규 개발에 프리셋 선택/복제/시각 강제 적용 금지. 기준 품질은 티켓 투 라이드 북유럽판의 이미지 기반 모바일 완성도로 하되 각 게임은 독립적인 목표 시안을 제작한다. 기존 4개 기준 및 A·B그룹 16종의 설정/ID는 보존한다.

| 프리셋 | 기준 게임 | 설계 방향 |
|---|---|---|
| 카드 UI 프리셋 1 | 우노 (`uno`) | 기존 우노형 UI. 상대 패널·중앙 덱/버린 카드·하단 손패 및 조작 영역을 우노의 현행 구조에서 참고. |
| 카드 UI 프리셋 2 | 로보77 (`lobo-77`), 오노99 (`ono-99`), 플립7 (`flip7`) | 현재 파티게임형 UI. 반투명 입체 캐릭터 패널 및 옅은 초상화, 중앙 플레이 공간 강조, 인원별 배치, 카드 가독성·숫자/상태 연출을 해당 게임에 맞게 참고. |

- 프리셋 1 기준 소스: [우노](../../games/uno-family/uno.js). 프리셋 2 기준 소스: [로보77·오노99 공용 화면](../../games/_shared/compact-cards/presentation.js), [플립7](../../games/flip7/flip7.js), [플립7 뷰](../../games/flip7/flip7-v3-view.js).
- 프리셋은 기존 게임의 호환 및 기능 참고용이다. 신규 게임 착수표는 독자 목표 시안을 기록하며 기존 프리셋 선택을 요구하지 않는다.
- 숫자 숨김/페이드아웃, 생명칩, 빠른 종료, 컷씬 조건 등은 각 게임의 고유 규칙·사용자 승인에 따른다. 프리셋 2라는 이유만으로 다른 게임에 강제 적용하지 않는다.
- 모바일 세로 한 화면, 불필요한 테두리·빈 공간 최소화, PC/태블릿 대응은 공통 기준. 기존 게임 재분류·UI 교체 또는 프리셋 3 신설은 별도 사용자 지시로 진행한다.

- 런타임 전환: [카드 UI 선택기](../src/card-ui-presets.js). 기기·게임별 로컬 선호만 저장하며 게임 상태/연결/저장 데이터와 독립. 우노·우노 확장팩·DOS·올 와일드·데스매치·스핀·폭발 고양이 기본 1, 라마·노땡스·로보77·오노99·플립7 기본 2. 다른 게임에 자동 전파하지 않는다. 교차 프리셋은 각 게임의 고유 UI에 맞춘 레이아웃·패널 변형이며 원본을 강제로 복제하지 않는다. UI 2는 캐릭터 패널의 실제 스타일 우선순위, 화면 내 영역 배치, 덱·버린 카드 크기까지 맞춰야 하며 색상만 바꾸는 것은 완료가 아니다.

- A그룹 추가: DOS, 우노 올 와일드, 우노 데스매치, 우노 스핀, 라마, 폭발 고양이, 노땡스. 우노 확장팩은 기존 지원 유지. 각 게임의 공개 정보, 멀티선택, 룰렛, 공격 대응, 토큰/점수 및 원래 조작을 보존한다. UI 전환 실기 품질은 배포 후 검수한다.

- B그룹 추가: 스시고·참새작·스카이조·우노 골프·오하나미·포인트 샐러드 기본 2, 젝스님트·보난자 기본 1. 공개 배열/타일/거래/시장과 선택·비공개 정보 계약을 유지하며 패널과 배치를 게임별로 변형한다. 실제 20개 게임의 UI 1/2 전환 및 인원별 모바일 품질 검수는 별도 후속 작업으로 남긴다.

- 공용 라마 숫자체: `sdk/src/fontkit.js`의 `LAMA_NUMBER_FONT` (캐주얼 제목 폰트). 로보77·오노99는 라마의 실제 제목 폰트 선택(기기 등록 폰트 포함)을 `--ba-lama-number-font`로 참조한다. 카드 중앙 합계·미등록 아트의 중앙 숫자에 사용. 카드 모서리는 등록된 `digit`/`glyph` 또는 `symbol` 이미지로만 구성하며 누락 시 코드 숫자를 겹치지 않는다. 중앙의 최소 가독성 대체 표시는 유지한다. 기존 자산 ID와 사용자 폰트 파일은 변경하지 않는다.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
[CARD-ENGINE-STAGE03](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE03.md) · [CARD-ENGINE-STAGE04](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE04.md) · [CARD-ENGINE-STAGE05](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE05.md) · [CARD-ENGINE-STAGE06](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE06.md) · [CARD-ENGINE-STAGE07](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE07.md) · [CARD-ENGINE-UNO-FLIGHT](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-UNO-FLIGHT.md) · [CARD-ENGINE-UNO-INTAKE](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-UNO-INTAKE.md)

---

## 역사적 설계·단계별 개발 기록
[통합 전 상세 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/docs/CARD-ENGINE.md)에 고정 보존. 과거 미구현/병합 보류/실험 브랜치 지침은 신규 개발에 적용하지 않는다. 현행 계약과 실제 main API를 우선한다.

## 12. Exploding Kittens flight layout hotfix (2026-12-06)
- User reported whole UI distortion during card motion. Static cause: game root's direct-child position:relative overrides fixed FX layer, adding it to flex layout; generic draw/deal clones deck button and generic move targets whole seat panels. Card V2 is only the native visible-node reuse bridge here; do not replace rule or hand renderer.
- Game-local body flight portal, fresh card-only ghosts with explicit 2:3 size, viewport rect snapshots/clipped hand anchors, no auto-hide, live-panel clone or landing transform. Draw/deal use public back; transfer preserves existing visibility decision. Non-card scene layer explicitly fixed out of layout; destroy removes portal. Existing hand DOM and game rules/AI/network untouched. Card flip during flight intentionally removed to prevent live-node cloning; the real front remains visible at landing. Physical-device visual verification outstanding.

- Follow-up: horizontal hand swipe incorrectly started BoardDrag after its 7px movement threshold (ghost + rejected-drop return). Remove only EK's optional drag-to-select adapter; tap/keyboard selection and explicit use remain. Native touch pan, horizontal mouse scroll and moved/cancelled-pointer click suppression; no shared BoardDrag/FX or gameplay changes. Add touch/mouse gesture and click-selection checks to the existing post-deploy browser test. Physical touch-device verification outstanding.

- Six Nimmt card-flight hotfix: native percent-width detached ghosts and generic landing/flip/row collection risk oversize overlays. Use isolated viewport portal, explicit 5:7 dimensions capped 54px mobile/76px desktop, low arc, zero spin, no trail/auto-hide/live clone. Initial deal shows at most four representative flights in pairs; real cards remain mounted. Local/host/guest all use the same presentation adapter; public/private data, game rules, AI, network and static layout unchanged. Visual verification pending.


### S3 이동 연출 연결
- `setView(snapshot,{presentedCardIds,presentedEventIds})`: 확정 드래그/다른 표현 소유자가 이미 보여 준 이동만 생략한다. 정렬·초기 상태·복원은 정적. `fxOwner`는 게임 또는 카드 한 쪽만 선택한다. 공용 포털 및 개별 취소는 [FX-GUIDE.md](FX-GUIDE.md) 계약을 따른다.
