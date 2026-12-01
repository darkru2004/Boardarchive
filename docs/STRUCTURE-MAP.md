# 구조 지도 — 무엇이 어디 있고, 무엇이 무엇에 기대는가 (2026-12-01)

> **2026-12-01 밤: 리본 분리** — 리본은 보드게임을 하지 않는다(손님도 아카이브). 이 문서의 리본 관련 행(리본 파일 대응표, 리본 테스트, 위험 ①·④ 등)은 기록용이다.

> 조사 기준: Boardarchive `main` (`d11125c` 이후) + Ribbon `main` (`7709746`). 줄 수·횟수는 그때 실제로 센 값이다.
> 이 문서의 목적은 인계 노트 3장의 다음 일(자산 JSON 통합 → 리본 연결 → 우노·폭발 고양이 이식)을 **어디를 건드리고 무엇이 깨질 수 있는지** 먼저 아는 것이다.

## 0. 한 장 요약
- 저장소는 둘: **Boardarchive**(앱 본체, PWA, 공개) · **Ribbon**(옷장·일정·영어 앱 + 보드게임 손님 탭, 단일 HTML → APK, 공개).
- Boardarchive 안은 `core/`(화면 없는 규칙·저장) → `src/`(화면·연출·소리) → `games/`(게임 1개 = 파일 1개) 순서로 쌓여 있고, **게임은 `ctx`로만 앱과 말한다**(앱 파일을 직접 import하지 않음).
- 꼬여 있는 곳은 세 군데: ① 우노·폭발 고양이(옛 통짜 HTML 방식)가 정식 게임 목록 밖에서 따로 돈다 ② 리본이 Boardarchive 코드를 **옛 커밋에서 복사**해 들고 있어 이미 어긋났다 ③ 이미지·소리 가져오기 형식이 따로따로다.
- 연출은 엔진(`fx.play`)이 끝났지만 **게임 11개 모두 아직 `fx.play`를 부르지 않는다**(옛 부품 호출 그대로).

## 1. 층 구조
```
┌─ Ribbon (darkru2004/Ribbon) ── 단일 HTML(build.py가 인라인) → APK
│    옷장·코디·일정·상점·영어 받아쓰기  +  보드게임 "손님" 탭(board-loader · board-guest 화면)
│    └─ 고정 커밋의 Boardarchive 파일을 ba/로 받아 그대로 import (boardarchive.lock.json, 2026-12-01~)
│
└─ Boardarchive (darkru2004/Boardarchive) ── GitHub Pages PWA, 프레임워크 없음, ES 모듈
     index.html · sw.js · manifest · precache.json(오프라인 목록, tools/build.mjs가 생성)
     │
     ├─ games/    게임 1개 = 파일 1개 + index.json 한 줄        ← 게임 코드(규칙·봇·화면)
     │             불러오기: src/host.js · src/recviews.js 의 import(`../games/${file}`)
     ├─ src/      화면·연출·소리 (브라우저 전용)
     ├─ core/     규칙 밖 공용 로직 (화면 없음 → Node 테스트 가능)
     ├─ data/     characters.json · achievements.json  (캐릭터·업적 규격)
     ├─ tools/    build.mjs(precache) · build-fxlab/fxkit(연출 시험장·이식 묶음) · sim-*
     ├─ tests/    Node 테스트 + Playwright(브라우저) 테스트
     ├─ docs/     AI-GAME-RULES · FX-GUIDE · HANDOFF · STRUCTURE-MAP(이 문서) · FX-ANNOUNCE
     └─ multiplayer-lab/   Wi-Fi 연결 실험실(정식 게임은 아직 안 씀)
```

## 2. Boardarchive 파일 지도

### 2-1. `core/` — 화면 없는 공용 로직 (Node에서 테스트)
| 파일 | 하는 일 |
|---|---|
| `schema.js` | 앱 버전(`APP_VERSION`=0.4.0)·저장 스키마·특성 키 |
| `rng.js` | 시드 난수(`makeRng`). **게임은 넘겨받은 rng만 쓴다** |
| `seating.js` · `runner.js` · `characters.js` | 좌석 뽑기·난이도·봇 구성(`buildPlayers`)·캐릭터 대사/특성 |
| `records.js` · `stats.js` | 판 기록 저장·통계·업적 계산 |
| `storage.js` · `backup.js` | IndexedDB 저장, 전체 백업·이미지 백업(`boardarchive-backup` / `boardarchive-images` / `boardarchive-bgm` 형식) |
| `sounds.js` · `sounds.json` · `bgm.js` | 소리 칸 정의(칸 id)·소리 팩(`boardarchive-sound-pack`)·BGM |
| `fonts.js` | 글꼴 저장 |
| `multiplayer.js` | Wi-Fi 연결(WebRTC `LanLink`) v1 + 첫 인사(`hello`) 호환 검사. 실험실·리본 손님 탭·**정식 게임 Wi-Fi(`netplay.js` 아래 연결)**가 씀 |
| `netplay.js` | **정식 게임 Wi-Fi 대전 공통 엔진**(2026-12-01): 방장 `makeNetHost`(손님 자리마다 `viewFor` 화면만 보냄, 손님 수 받기, 결과·끊김) · 손님 `makeNetGuest` · 시험용 `memoryLinkPair`. 메시지 hello/start/view/move/reject/note/end/bye |
| `compat.js` | 버전 4종 규칙·`checkCompat`·`canResume`·목록 검사. 화면 없음 |

### 2-2. `src/` — 화면·연출·소리
| 영역 | 파일 | 비고 |
|---|---|---|
| 앱 뼈대 | `app.js`(109줄) · `views.js`(378) · `host.js`(136) · `ui.js` · `recviews.js` | `host.launchGame`이 게임을 불러 `ctx`를 만들어 준다 |
| 연출 | `fx.js`(1002) · `fxscenes.js`(288) · `fx1.js` · `fxlab.js` | `fx.js`는 `fxscenes.js`만 import(의존 0) → **복사 이식 가능** |
| 소리 | `sounds.js` · `bgm.js` | 소리 파일 재생·가져오기, `fx.js`의 `SoundHook`으로 연결 |
| 그림·꾸미기 | `art.js` · `skin.js` · `fontkit.js` | 그림 칸 `art:<게임>:<그룹>:<번호>`, UI 틀(`data-skin`), 글꼴 |
| Wi-Fi 대전(정식) | `netroom.js`(방 번호 중계 + WebRTC 방 만들기·참가, 화면 없음) · `netui.js`(자리 뽑기 'Wi-Fi 방 만들기', 홈 'Wi-Fi 참가') · `netguest.js`(손님 ctx — 앱 없이도 돎, 리본도 쓸 것) · `host.js` `launchGame(…, net)`·`launchGuestGame` | 중계 이름표 `LINKS.ba`(`pkg-link.js`, 모든 정식 게임 공용) |
| 패키지 게임 | `ek-package.js` · `ek-patch.js` · `uno-package.js` · `pkg-ui.js` · **`pkg-link.js`(중계·QR·iframe 대행 원본 1개)** · `ek-bridge.js`/`ek-relay.js`(옛 이름 껍데기) | 옛 통짜 HTML 방식(5장). 리본도 같은 파일을 씀 |

### 2-3. `games/` — 정식 게임 (index.json 기준)
| id | 상태 | 버전 | 인원 | 줄 수 | `fx.play` | 옛 `fx.` 호출 |
|---|---|---|---|---|---|---|
| splendor 스플렌더 | 정식 | 1.0.0 | 2–4 | 1034 | 0 | 11 |
| regicide-inferno 인페르노 | 정식 | 1.0.0 | 1 | 980 | 0 | 45 |
| agentdecker 에이전트 데커 | 정식 | 1.0.0 | 1 | 1171 | 0 | 15 |
| maquis 마키 | 정식(완성) | 1.0.0 | 1 | 1179 | 0 | 16 |
| friday 프라이데이 | 정식(UI 손질) | 1.0.0 | 1 | 804 | 0 | 16 |
| kingdomino 킹도미노 | 정식(아트 준비) | 1.1.0 | 2–4 | 1023 | 0 | 13 |
| sprawlopolis 스프롤로폴리스 | 정식(아트 준비) | 2.0.0 | 1–4 | 936 | 0 | 21 |
| nothanks | **부활 v2.1.0** (`nothanks-revival.js`, 구 `nothanks.js` 비교용) | 최신 `fx.play` | 카드·칩·턴·승패 | 선택적 진단 | 14 | 공용 |
| loveletter · regicide · qoc | **개발 중단(숨김, `retired:true`)** | — | — | — | 0 | 19·31·17 |

- 게임 모듈 약속(`meta`·`newGame`·`legalMoves`·`applyMove`·`botChoose`·`result`·`mount`)은 `AI-GAME-RULES.md` 4장.
- 게임이 `ctx`에서 쓰는 것(많은 순): `players` · `fx` · `delay` · `resumeState`/`autosave`/`clearAutosave` · `art` · `rng` · `finish` · `theme` · `avatar` · `say` · `readMs` · `immersive` · `bgm`.
- **`compatVersion`**(대전 호환 버전)은 `index.json` 모든 게임에 있다(2026-12-01, 전부 1). `protocolVersion`은 게임별이 아니라 `core/compat.js`의 `PROTOCOL_VERSION`(=1). 판정·첫 인사·이어하기 보호는 `core/compat.js`.

### 2-4. 정식 게임이 한 판 도는 길
`views.js`(목록·좌석 설정) → `host.launchGame(app, entry, seats)` → `import games/<file>` → `mod.meta.id`와 목록 id 대조 → `core/runner.buildPlayers`(봇·캐릭터) → `ctx` 구성(`makeFx`·`artList`·소리·BGM·저장) → `mod.mount(container, ctx)` → 종료 시 `ctx.finish` → `core/records` 저장·`core/stats` 업적.

## 3. Ribbon 구성 (이번에 새로 확인)
- 정체: **옷장·코디·일정 보상(코인)·상점·영어 받아쓰기 앱**이고, 보드게임은 그 안의 손님 탭이다. 단일 HTML로 빌드(`build.py`가 `app.js`·`economy.js`·`board-guest.js`·`ek-package.js`·`uno-package.js` 등을 `/* INLINE_… */` 자리에 끼워 넣음) → `android/build-apk.sh`·Actions "Build signed Ribbon APK"(수동 실행)로 APK. 현재 `AndroidManifest` 버전 1.6(코드 7), 저장소의 APK 파일은 1.5까지.
- **ES 모듈이 아니다.** 인라인 스크립트라서 Boardarchive의 `import` 구조를 그대로 가져올 수 없다 → 4단계에서 "빌드 때 묶어서 인라인"하는 단계가 따로 필요하다(6장 위험 ①).
- Boardarchive 복사본 상태(실측):
  | 리본 파일 | Boardarchive 대응 | 상태 |
  |---|---|---|
  | `ek-patch.js` | `src/ek-patch.js` | **동일** |
  | `ek-package.js` | `src/ek-package.js` | 다름(223줄 차이) — 방 번호 연결 이전 버전 |
  | `uno-package.js` | `src/uno-package.js` | 다름(40줄 차이) |
  | `board-guest.js` | `core/multiplayer.js` | 커밋 368d5cb·통신 규격 v1 복사본(머리 주석에 명시) |
- 리본 저장 키는 따로다(`ribbon-atelier.economy.v1`, `…looks.v1` 등). Boardarchive의 `ba_*` 설정과 섞이지 않는다.

## 4. 공유·영구 규격이 사는 곳 (바꾸면 안 되는 것의 위치)
| 영구 대상 | 어디 있나 | 검사 |
|---|---|---|
| 게임 ID | `games/index.json`의 `id` + 파일의 `meta.id` | `host.launchGame`이 둘을 대조 |
| 대전 호환 버전 | `games/index.json`의 `compatVersion`(올리기만) | `tests/compat.test.mjs` + 영구 목록 `compat` |
| 캐릭터 ID | `data/characters.json` | `tests/assets.test.mjs` 영구 ID 검사(사라지면 실패) |
| 소리 칸 id | `core/sounds.json` (`fx.js`의 `SYNTH_ALIAS`와 같아야 함) | `tests/sounds.test.mjs`, `tests/fxscenes.test.mjs` |
| 그림 칸 id | 게임의 `art.groups` → 저장 키 `art:<게임>:<그룹>:<번호>` | `tests/assets.test.mjs`(그룹이 사라지거나 장수가 줄면 실패) |
| 원작 문구 키 | 게임의 `text.keys` → 저장 `settings['txt:<게임>']` | `tests/assets.test.mjs`(아직 선언한 게임 없음) |
| 영구 ID 목록 | `tests/fixtures/permanent-ids.json`(추가만, `node tools/permanent-ids.mjs --add`) | 소리 칸·게임 ID 포함 전체 |
| 업적 ID | `data/achievements.json` | `tests/assets.test.mjs` 영구 ID 검사 |
| 자산 JSON 형식 | `core/assets.js`의 `ASSETS_FORMAT`·`ASSETS_SCHEMA` | `tests/assets.test.mjs`(옛 형식 3종 고정 표본 `tests/fixtures/legacy-*`) |
| 백업 형식 | `core/backup.js`의 `format`·`schemaVersion` | `core.test.mjs`(백업 왕복) |

## 5. 우노·폭발 고양이 (옛 방식) — 정식 게임과 다른 점
> **2026-12-01**: 혼자 + 봇 판은 정식 게임 `games/exploding-kittens.js`·`games/uno.js`로 옮겼다(인계 10장). 아래 옛 방식은 **Wi-Fi 대전 전용**으로 남아 있고(홈 카드 `<id>-wifi`), 정식 게임에 Wi-Fi가 붙으면 지운다.
- 통짜 HTML을 사용자가 JSON 패키지로 가져오고, 고정 SHA-256으로 검증해 **sandbox iframe**에서 실행. 정식 게임 규격(`ctx`·캐릭터·기록·업적·`fx`)과 **연결 안 됨**.
- `views.js` 72–81줄이 목록에 두 카드를 **직접 끼워 넣는다**(`index.json` 밖). 정식 이식 후 이 예외가 사라져야 한다.
- 연결: 방 번호(6자리) → ntfy.sh 중계에 암호화한 연결 정보(+ 첫 인사 h/g) → WebRTC. 중계 코드는 **`src/pkg-link.js` 1벌**(2026-12-01, 예전 4벌을 합침). 리본도 `ba/src/pkg-link.js`를 씀.
- 공용 부분: `pkg-ui.js`(카드·설치 패널·실행 막대)만 공유.

## 6. 앞으로의 일 × 건드리는 곳 × 위험
> 번호는 이 표 안에서만 쓴다(인계 노트 3장과 다름: 아래 ②=인계 3번, ③·④=인계 4번, ⑤=인계 5번). `compatVersion`은 리본 연결과 한 묶음이라 인계 노트에서는 4번에 들어 있다.

| 단계 | 건드리는 파일 | 무엇이 깨질 수 있나 | 먼저 할 안전장치 |
|---|---|---|---|
| ① **구조 지도**(이 문서) | `docs/` | 없음 | — |
| ② **자산 JSON 통합** `boardarchive-assets` ✅ 2026-12-01 | `core/backup.js`(이미지) · `core/sounds.js`(소리 팩) · `src/art.js` · `src/sounds.js` · `src/views.js`(가져오기 UI) · 원작 문구 키(신규) | 기존 사용자 데이터 가져오기 실패 | **옛 형식 3종을 계속 읽는 테스트**(`boardarchive-images`·`boardarchive-sound-pack`·`boardarchive-bgm`) + **칸 id가 사라지면 실패하는 테스트** |
| ③ ✅ **게임 `compatVersion` 도입**(2026-12-01) | `games/index.json`(7개에 필드 추가) · `host.js` · `core/multiplayer.js` | 기록·이어하기(autosave)와 버전 충돌 | `compatVersion`은 없으면 1로 간주(옛 저장·옛 게임이 그대로 열림) |
| ④ **리본이 Boardarchive를 가져다 쓰기** | 리본 `build.py`·Actions·`board-guest.js`·`ek-/uno-package.js` | **리본은 모듈이 아니라 단일 HTML**(위험 ①), 옷장·코인·영어 기능 회귀, APK 서명 흐름 | 고정 커밋만 받기 · 첫 빌드는 기능 추가 없이 "지금과 같은 동작"만 확인 · 코인/영어 회귀 체크리스트 |
| ⑤ **우노·폭발 고양이 이식** (1단계 혼자+봇 ✅ 2026-12-01, 2단계 Wi-Fi 남음) | `games/uno.js`·`games/exploding-kittens.js`(신규) · `index.json` · `views.js`(예외 두 줄 삭제 — 2단계에서) · 자산 JSON | 판 규칙 재현 오류, Wi-Fi 대전 회귀 | 옛 패키지 판과 **같은 규칙 시나리오 대조** · 대전은 ④의 호환 검사 위에서 |
| ⑥ 기존 7개 `fx.play` 교체 | 각 게임 파일 | 연출 타이밍·잠금(`fx.lock`) 어긋남 | 게임 방에서 하나씩, A묶음부터 · 게임 테스트 + 폰 확인 |

### 위험 ① — 리본이 모듈이 아니다 → 해소(2026-12-01): APK는 `https://darkru2004.github.io/Ribbon/`을 여는 웹 껍데기라 같은 출처 ES 모듈이 그대로 동작. 고정 커밋 파일을 `ba/`에 복사해 불러오는 시험 성공(`HANDOFF.md` 8장). 아래는 조사 당시 기록
- 지금 리본은 `build.py`가 파일 내용을 HTML에 문자열로 붙여 넣는 구조다. Boardarchive의 `fx.js`(`import './fxscenes.js'`)·`core/*.js`는 모듈이라 그대로 붙이면 안 된다.
- 선택지: (a) 빌드 때 `esbuild` 같은 번들러로 모듈 하나로 묶어 인라인 · (b) 리본 HTML에 `<script type="module">`을 쓰고 APK 안에 파일째 넣기. **(b)가 단순**하지만 APK WebView의 `file://`에서 모듈 로딩 제한을 폰에서 확인해야 한다. 4단계 첫 작업은 "작은 모듈 하나를 리본 APK에서 불러오기" 시험이다.

### 위험 ② — 중계·연결 코드 4벌 → 해소(2026-12-01): `src/pkg-link.js` 하나, 시험 `tests/pkg-link.test.mjs`. 아래는 조사 당시 기록
- 한 곳(`core/`에 중계 모듈 1개)으로 모으고 우노·폭발 고양이·리본이 같은 걸 쓰게 한다. 모으기 전에 **중계 테스트**(`tests/ek-relay.test.mjs`, `tests/fixtures/fake-ntfy.mjs`)를 우노 쪽에도 붙여야 한다.

### 위험 ③ — 공개 저장소
- 이식·가져오기 과정에서 원작 그림·소리·카드 문구가 `games/`·`docs/`·테스트 픽스처로 새어 들어가지 않게 한다(`AI-GAME-RULES.md` 3장). 원작 문구는 자산 JSON으로만.

## 7. 테스트 지도 (무엇이 무엇을 지키나)
| 지키는 것 | 테스트 |
|---|---|
| 코어 로직·precache·형식 | `tests/core.test.mjs`(73) |
| 앱 화면 전체 | `tests/browser.test.py`(100, Playwright) |
| 연출 장면 규격 | `tests/fxscenes.test.mjs`(6) · `tests/fxlab.browser.py`(23) |
| 자산 JSON·옛 형식 3종·영구 ID | `tests/assets.test.mjs`(23) · `browser.test.py` "자산 JSON" |
| 소리 | `tests/sounds.test.mjs` · `tests/sounds.browser.py` · `tests/bgm.browser.py` |
| 게임 규칙 | `tests/{splendor,kingdomino,friday,loveletter,regicide,regicide-inferno,sprawlopolis}.test.mjs` · `agentdecker.rules.mjs` · `maquis.rules.mjs` · `qoc.rules.mjs` |
| 게임 화면 | `tests/{inferno,friday,agentdecker,maquis,qoc}.browser.py` |
| Wi-Fi 대전(정식) | `netplay.test.mjs`(손님 자리·기록·세션·우노 숨은 정보·화면만 보고 둔 수 합법 200판) · `netplay.browser.py`(아카이브 두 개 + 가짜 중계 + 실제 WebRTC: 방 만들기→참가→끝까지→기록, 손님 나가면 봇, 규칙 버전 다르면 막힘) |
| 옛 패키지·연결 | `tests/ek-package.browser.py` · `ek-patch.test.mjs` · `ek-relay.test.mjs` · `pkg-link.test.mjs`(우노·폭발 고양이 중계 + 첫 인사) · `multiplayer.test.mjs` |
| 리본 ↔ 아카이브 | 리본 저장소 `tests/board.browser.py <Boardarchive 폴더>`(두 앱 실제 페이지 + 가짜 중계) |
| 대전 호환·첫 인사·이어하기 보호 | `tests/compat.test.mjs`(18) · 브라우저 "홈 화면" 이어하기 막힘 1 |
- 브라우저 테스트는 한 번에 하나씩 돌린다(Playwright + `/usr/bin/google-chrome`).
- 리본 쪽 자동 테스트는 보드게임 탭만 있음(`tests/board.browser.py`). 옷장·코인·영어는 아직 없음. (그림 칸 영구 검사·옛 형식 3종·`compatVersion`은 ②·③에서 추가됨)

## 8. 찾기표 (뭔가 바꾸고 싶을 때)
| 하고 싶은 일 | 여기 |
|---|---|
| 새 게임 추가 | `games/<id>.js` + `games/index.json` 한 줄 + `tests/<id>.test.mjs` → `node tools/build.mjs` |
| 효과·장면 | `src/fxscenes.js`(장면) · `src/fx.js`(부품·재질·WebGL) → 사용법 `docs/FX-GUIDE.md` |
| 소리 칸 추가 | `core/sounds.json` + `src/fx.js`의 `SYNTH_ALIAS`(같이) — **추가만** |
| 캐릭터·업적 | `data/characters.json` · `data/achievements.json` |
| 설정 화면 | `src/views.js` 설정 탭, 연출 설정은 `src/fxlab.js`의 `fxControls` |
| 오프라인 목록 갱신 | `node tools/build.mjs` (`docs/`·`tests/`·`tools/`는 제외됨) |
| 연출 이식 묶음 | `node tools/build-fxkit.mjs` → `fx-kit/`(git 제외 폴더) |
