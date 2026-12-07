# CARD ENGINE — 현행 진입점 및 호환 규격

2026-12-06 문서 통합. main 53ce6d6d74의 core/card-engine.js, card-layout.js, card-zones.js, card-interaction.js 및 src/card-kit.js, renderer/hand/inspector/adapters 존재와 createCardKit 공개 API를 확인했다. 아래 Stage 02 설계는 역사적 계약이며, 제안 경로·미구현·병합 보류 상태는 현행 증거가 아니다. 실제 구현과 최신 SDK/사용자 규칙을 우선한다.

## 현재 사용 계약
- createCardKit({root,definitions,backs,resolveArt,numbers,numberMotion,fx,fxOwner,allowDrop,factories,onIntent,onError}); mountZone, setView, inspect, connectInput, openPublicList, closeInspector, setSelection, setSort, getAnchor, getView, refreshLayout, cancel, stats, dispose. 게임의 실제 합법수/상태/AI/네트워크·숨은 정보는 게임 소유. FX 기본 소유자는 game; card opt-in과 중복 금지. allowDrop 기본 거부, 승인된 의도만 처리.
- 공개 스냅샷 전체 사전 검증; 중복 ID/비공개 정보/잘못된 geometry 거부. 오래된 revision 무시, 최초/fullSync/gap은 FX 재생 금지. count-only는 공개 뒷면과 공개 수량만, unknown은 ?; top/list는 제공된 공개 데이터만. 정렬 잠금/선택/확대 권한 및 가려진 카드 접근성 유지. 원본 비율, 영구 자산 ID, 사용자 설치 그림 보존. 카드 자체를 공용 버튼 프레임으로 덮지 않는다.
- renderer/hand/layout/zones/inspector/adapters와 해당 scoped CSS를 owning document/ShadowRoot에서 사용. 입력 adapter는 실제 권한과 revision 검사, pointer/click 충돌 방지, 해제 계약 준수. 공용 drag API를 확인해 연결하고 별도 제스처 엔진을 중복 제작하지 않는다. FX/숫자/자산 lease는 소유한 범위만 정리, 애니메이션이 게임 규칙 진행을 막지 않는다. 정적 HUD 숫자는 폰트, FX 숫자만 공용 이미지 후보(원본 카드 아트 보존). 실제 구현의 세부 파라미터/예산은 소스 우선.
- UNO pilot은 규칙/AI/네트워크 view 원본 보존, native FX 소유, transform/clip 외부 flight 및 실제 motion-enabled 검증이 핵심이다. 과거 검증의 미실행 브라우저·실기·온라인·FPS를 현행 합격으로 간주하지 않는다. 실게임 적용 상태는 GAME-STATUS.md와 현재 소스에서 확인. tests/card-*.test.mjs 및 card-*.browser.py의 실제 존재·결과를 확인한다.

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
