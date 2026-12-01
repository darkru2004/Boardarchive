# 최신 인계 노트 — 2026-12-01 (다음 방: 우노·폭발 고양이 Wi-Fi 대전을 정식 게임으로)

> 새 방에서는 이 문서 → `docs/STRUCTURE-MAP.md`(어디에 뭐가 있나) → `docs/AI-GAME-RULES.md` 순서로 읽는다. 연출을 다른 곳에서 쓰려면 `docs/FX-ANNOUNCE.md`. 이 문서가 **유일한 최신 인계 노트**다(프로젝트 문서 `claude/handoff-2026-12-01-final.md`와 같은 내용).

## 1. 지금 상태 (main 기준, 모두 푸시됨)
- **⚠ 2026-12-01 밤 바뀐 것 — 리본 분리**: 리본(아이 앱)은 이제 보드게임을 하지 않는다(옷장·일정·영어만). 손님 기기에도 보드 아카이브를 링크로 설치(홈 화면에 추가)하고 **아카이브끼리** Wi-Fi(홈 "Wi-Fi 참가")로 한다. 리본 저장소에서 보드게임 탭·`board-loader.js`·`board-guest.js`·`boardarchive.lock.json`·`ba/` 복사·관련 테스트 삭제(`63fc5f0`, 시험은 `tests/smoke.browser.py`). → **아카이브 코드를 고칠 때 리본 lock·`files`·리본 테스트는 더 신경 쓸 필요 없음.** 아래 8·9장과 11장의 리본 내용은 기록용. 폭발 고양이 구형 패키지에는 손님용 "Wi-Fi 방 참가" 버튼을 붙였지만, 정식 폭발 고양이 Wi-Fi(1.1.0)가 들어와 패키지 버튼은 모두 숨겨짐.
- **정식 게임**: 스플렌더 · 레지사이드 인페르노 · 에이전트 데커 · 마키(완성) / **폭발 고양이 · 우노(2026-12-01 정식 이식, 혼자 + 봇)** / 프라이데이(UI 손질) / 킹도미노 · 스프롤로폴리스(아트 준비). 노땡스 v2.1.0 부활(아트 준비, 신규 모듈 `games/nothanks-revival.js`, 구 v1.9는 비교용 `games/nothanks.js` 보존). 개발 중단 3종(레지사이드·러브레터·QoC)은 숨김.
- **개인용 패키지 게임(Wi-Fi 대전 전용으로 남김)**: 폭발 고양이 v0.8 · 우노 v1.0. 홈 카드 이름은 "폭발 고양이 Wi-Fi"·"우노 Wi-Fi"(data-id `<id>-wifi`) — 정식 게임이 Wi-Fi 대전을 갖추면 지운다(아래 10장). 통짜 HTML을 sandbox iframe에서 실행. 방 번호(6자리) 연결은 무료 중계 ntfy.sh에 암호화한 연결 정보만 잠깐 맡기고, 실제 연결은 폰끼리 WebRTC. 폰에서 연결 확인됨.
- **패키지 UI 통일**: `src/pkg-ui.js`(카드·설치 패널·실행 막대 공유).
- **리본(게스트 앱, 저장소 `darkru2004/Ribbon`)**: 복사본을 버리고 **고정 커밋의 Boardarchive 코드(`ba/`)를 그대로 불러 씀**(2026-12-01, 아래 9장). 중계·연결 코드는 `src/pkg-link.js` 하나. APK 1.6(카메라 권한)은 아직 빌드 안 됨 → GitHub Actions "Build signed Ribbon APK" 실행 필요(웹 껍데기라 보드게임 변경에는 APK 재빌드 불필요).
- **연출 v2 4단계 완료**(2026-12-01): 컷씬 `fx.cutscene` · **장면 묶음 `fx.play`(25종)** · **카드 재질 `fx.material`** · **WebGL 빛 효과**(충격파·기운·빛살). 규격 `docs/FX-GUIDE.md`. 아래 5장.
- **소리 체계**: 완료(칸·JSON 소리 팩·목소리·BGM).
- **자산 JSON 통합 완료**(2026-12-01): `boardarchive-assets` 형식 + 어떤 자산 파일이든 한 입구로 가져오기(옛 형식 3종 포함). 아래 6장.
- **대전 호환 버전 완료**(2026-12-01): `compatVersion`·첫 인사(`hello`)·이어하기 보호. 아래 7장. 방 번호 연결(우노·폭발 고양이)에도 첫 인사 붙음(9장).
- 테스트: 코어 74/74 · 자산 23/23 · 호환 18/18 · **pkg-link 10/10** · 브라우저 102/102 · 소리 브라우저 12/12 · ek-package 8/8 · ek-patch · ek-relay 통과. 리본 쪽 `tests/board.browser.py` 8/8(신규).

## 2. 사용자 결정 (2026-12-01 확정) — 상세 규칙은 `AI-GAME-RULES.md` 2장
1. **게임 코드는 Boardarchive GitHub에 직접 저장.** 패키지 JSON에 게임 코드를 넣는 방식은 쓰지 않는다.
2. **JSON은 이미지·음원 등 순수 자산만**(원작 카드 문구·번역 포함). 게임별 자산 JSON 1개 + 공용 소리 팩 1개.
3. **자산 JSON이 없어도** 모든 게임이 기본 그래픽으로 정상 실행.
4. 캐릭터·기록·업적·공용 UI·FX·SFX 규격 그대로 유지. 다른 AI(GPT 등)도 이 규격으로 만든다(다른 AI가 만들고 → Claude 방에서 200판 검사·삽입).
5. **리본은 빌드 시 Boardarchive의 공통 실행부 + 게임 코드를 가져와 사용**(특정 커밋 고정). 오프라인 실행, 대전 전 호환 검사: 게임 ID가 같고 **대전 호환 버전(`compatVersion`)·통신 규격 버전(`protocolVersion`)**이 같을 때만 허용(UI·소리·연출만 바뀐 `version` 차이는 허용). 자산 규격 버전(`schemaVersion`)은 따로. 상세는 `AI-GAME-RULES.md` 2장 6.
6. **게임 코드를 고쳐도 자산 JSON 재설치 불필요** → 게임 ID·캐릭터 ID·자산 ID(그림 그룹·소리 칸·원작 문구 키)는 영구(추가만, 변경·재사용 금지).
7. **`fx.play` 공용 장면 묶음을 먼저 완성하고 사용 규격 문서화.**
8. 기존 우노·폭발 고양이는 **공통 구조 완성 후** 이식.
- 공개 저장소에 원작 이미지·음원·보호되는 원작 데이터를 올리지 않는다(원작 문구·번역은 자산 JSON으로).
- 아카이브에 넣는 게임은 우리 형식(UI) 유지(`AI-GAME-RULES.md` 7-1장). 통째로 새로 만들지 않고 단계별로, 단계마다 테스트 + 폰 확인.

## 3. 다음 할 일 (순서대로)
1. ~~연출 4단계 마무리~~ ✅ 완료(아래 5장). 남은 연출 일: 폰에서 사용자 확인 → 튜닝, 기존 게임 7종을 `fx.play`로 바꿔 끼우기(A묶음부터, 게임 방에서), 화면 전환 연출(6단계).
2. ~~구조 지도~~ ✅ 완료 → `docs/STRUCTURE-MAP.md`. 조사로 새로 안 것: **리본은 옷장·일정·영어 앱이고 보드게임은 손님 탭**, 단일 HTML 인라인 빌드(모듈 아님)라 4번의 첫 걸림돌, 리본이 가진 Boardarchive 복사본은 `ek-patch.js`만 동일하고 `ek-package.js`·`uno-package.js`·`board-guest.js`(옛 커밋 368d5cb)는 이미 어긋남, 중계 코드 4벌, `views.js` 72~81줄 우노·폭발 고양이 직접 삽입.
3. ~~**자산 JSON 통합 형식**~~ ✅ 완료(아래 6장). 남은 것: 폰에서 옛 이미지 JSON·소리 팩을 새 "④ 자산 JSON"으로 가져와 보기. (원래 메모: 순서: 옛 형식 3종 가져오기 테스트·칸 id/캐릭터 id/업적 id 영구 검사 테스트 먼저 → 통합 형식): 지금 따로 있는 이미지 JSON·소리 팩 가져오기를 `boardarchive-assets` 하나로(옛 형식도 계속 읽기). 칸 id 영구 규칙을 테스트로 검사(이전 버전 목록에 있던 칸이 사라지면 실패).)
4. ~~**리본이 Boardarchive를 가져다 쓰게**~~ ✅ 완료(연결 시험 8장 + 본 연결·오프라인 9장). 남은 것: 폰 확인(9장).
5. ~~**우노·폭발 고양이 이식**~~ ✅ 1단계 완료(아래 10장: 혼자 + 봇 정식 게임). **2단계 공통 기반 ✅(아래 11장, 우노 Wi-Fi 됨) · 남은 일 ← 다음**: 정식 게임에 Wi-Fi 대전(방 번호 연결 + 첫 인사) 붙이기 → 리본이 정식 게임 파일을 불러 손님으로 참가 → 패키지 카드·`ek-/uno-package.js` 정리. 이때 리본 lock의 `files`에 그 게임 파일과 `ctx`가 쓰는 실행부를 추가(빠지면 리본 빌드가 멈춤).
6. 그다음부터 다른 AI에게 새 게임을 맡긴다.

## 4. 주의
- 저장소는 **공개**. 패키지 JSON·그림·소리 커밋 금지.
- 여러 방·여러 AI가 같은 저장소에 push → push 전 최신 받아 rebase, `precache.json`은 `node tools/build.mjs`로 다시 생성.
- APK WebView에서 QR 스캔(BarcodeDetector) 지원은 미확인 → 안 되면 방 번호/코드 붙여넣기.
- 남은 후보(급하지 않음): 끊김 후 재연결, 예비 중계 서버, 3~4인 방. (리본 패널 UI는 9장에서 `pkg-ui.js` 모양 + 리본 색으로 통일됨)
- **Boardarchive의 `core/compat.js`·`core/multiplayer.js`·`src/pkg-*.js`·`src/ek-*.js`·`src/uno-package.js`를 고치면 리본은 lock 커밋을 올릴 때까지 옛 코드를 쓴다.** 연결 규칙이 바뀌면 리본 `boardarchive.lock.json`의 `commit`도 같이 올리고 리본 `tests/board.browser.py`를 돌린다.
- 공지 문서 `docs/FX-ANNOUNCE.md`(연출 가져다 쓰는 세 가지 길)와 `docs/STRUCTURE-MAP.md`(구조 지도, 테스트 지도 포함)가 추가됨. 다른 AI에게 줄 때는 `FX-ANNOUNCE.md` 4장 붙여넣기 문구를 쓴다.
- 프로젝트 문서 정리 대기: `claude/fx-cutscene-e729ba2.patch`(이미 반영돼 불필요), `claude/fx-v2-plan.md` 0장의 "푸시 대기" 표기는 오래됨.

## 5. 연출 4단계 결과 (2026-12-01)
- **`fx.play(이름, 옵션)`** — `src/fxscenes.js`(장면 25종: deal draw play place move discard shuffle reveal gain loss score heal powerUp combo hit crit block eliminate alert impact turnStart roundEnd win lose cutscene)를 엔진이 직접 부른다. 옵션은 `from/to/el/els/node/amount/value/power/text/color/mine`. 소리는 모두 **공용 소리 칸 id**(사용자 파일이 자동으로 붙음). 대상이 없거나 화면 밖이어도 예외 없이 끝남, 모르는 이름은 `false`. 옛 이름(chips/out/turn/round)과 옛 호출 `playScene(fx, 이름, {hand,deck,…})`도 동작.
- **`fx.material(카드들, {kind:'glare'|'holo'|'foil', tilt, gyro})`** — 손가락·마우스를 따라 3D 기울기 + 광택/무지개 홀로그램/금박. 게임 레이아웃·클릭 그대로(composite add 애니메이션 + 덮개 `.fx-mat`). 세기 '보통' 이상에서만. 떼기 함수 반환.
- **WebGL 빛 효과** `fx.shockwave` · `fx.aura` · `fx.rays` — 페이지에 WebGL 문맥 1개만 공유(문맥 수 제한 대비), 효과 최대 8개를 셰이더 하나로. 세기 '화려'에서만, 안 되면 캔버스 효과로 대신. 히트스톱 동안 멈춤. 컷씬: 모으기에 기운, 발사·착탄에 충격파(캔버스를 컷씬 막 안으로 옮겨 그림).
- **새 합성음** clang(막기)·chime(회복)·power(강화) → `core/sounds.json`의 block·heal·power.up 칸 기본 합성음으로. `fx.js`의 `SYNTH_ALIAS`(칸 → 합성음 표, fx-kit 단독용)는 sounds.json과 같아야 함(테스트가 검사).
- 시험장: 묶음 "장면 묶음 fx.play"(29) · "카드 재질"(4) · "WebGL 빛"(3) 추가. fx-kit 예제도 `fx.play`로.
- 배포 목록에서 `docs/` 제외(`tools/build.mjs`).
- 테스트: 장면 규격 `tests/fxscenes.test.mjs` 6/6(신규) · 시험장 브라우저 23/23(신규 6: 25장면 무대상·화면 밖, 소리 칸 id, 숫자 굴림, 재질 붙이기·떼기, 재질 낮은 세기, WebGL 켜짐·꺼짐·캔버스 1장) · 코어 73/73 · 브라우저 100/100 · 소리 10 + 소리 브라우저 · BGM · 인페르노 25 + 브라우저 · 스플렌더 16 · 킹도미노 18 · 프라이데이 28 + 브라우저 · 에이전트 데커·마키 브라우저 · 폭발 고양이 패키지 8/8 · fx-kit 단독 예제 26개 버튼 전부 통과.
- 시험장 홈 목록 테스트가 패키지 카드(폭발 고양이·우노) 때문에 깨져 있던 것을 함께 고침.
- 다음: 사용자가 폰(설정 > Effects > 연출 시험장)에서 새 묶음 3개를 보고 "약함" 표시 → 튜닝. 게임에 적용은 각 게임 방에서 `fx.play`로 교체.

## 6. 자산 JSON 통합 결과 (2026-12-01)
- **순서대로 함**: 옛 형식 고정 표본(`tests/fixtures/legacy-images.json`·`legacy-sound-pack.json`·`legacy-sound-pack.zip`·`legacy-bgm.json`) + 영구 ID 목록(`tests/fixtures/permanent-ids.json`, 259개)과 그 테스트를 먼저 → 통합 형식.
- **`core/assets.js`**: 형식 `boardarchive-assets` v1(머리 주석에 규격). `importAssets`(모르는 게임은 거절, 모르는 그룹·칸·문구 키·장수 초과·이미지/소리가 아닌 데이터는 경고만 하고 건너뜀 → 일부 설치 가능, 같은 칸은 새 것으로 교체, 파일에 없는 칸은 그대로), `exportGameAssets`(게임 그림·타이틀·게임 전용 소리·문구), `exportCommonAssets`(공용 소리·캐릭터 초상화·UI 틀·폰트), **`importAssetFiles` = 하나의 입구**(자산 JSON·옛 이미지 JSON·소리 팩 JSON/zip·예전 BGM JSON·소리 파일을 형식 보고 나눔. 전체 백업 파일은 "백업 가져오기를 쓰세요"로 안내).
- **원작 문구**: 게임이 `index.json`에 `text.keys`를 선언 → 저장 `settings['txt:<게임>']` → 게임은 `ctx.text('키', '우리 요약')`(`src/host.js`). 아직 선언한 게임은 없음.
- **화면**: 설정 > 데이터 > **④ 자산 JSON**(`src/assets.js`): 게임/공용 고르고 내보내기, 가져오기(여러 파일 가능). 기존 "이미지만 가져오기"·"소리 팩 가져오기"·"예전 BGM 가져오기" 버튼도 같은 입구(`runAssetImport`, `src/sounds.js`)를 쓴다 → 어느 버튼에 어느 파일을 넣어도 됨. 못 넣은 것·건너뛴 것은 창(`#soundFailed`)으로 알려 줌.
- **영구 ID 도구**: `node tools/permanent-ids.mjs`(비교) / `--add`(새 id 추가, 지우지 않음). 새 게임·칸을 만들면 `--add` 후 커밋.
- 테스트: `tests/assets.test.mjs` 23/23(신규: 옛 형식 9 · 영구 ID 5 · 통합 형식 9) · 브라우저 101/101(신규 "자산 JSON" 1, 이미지 가져오기 오류 문구 갱신) · 소리 브라우저 12/12 · 코어 73/73 · fxscenes·게임별 테스트 통과.
- 알아 둘 것: 우노·폭발 고양이 게임 id는 아직 `index.json`에 없어 영구 목록에 없음(5번 이식 때 `--add`). 자산 JSON 안 소리는 base64라 원본보다 약 1.33배 커짐.
- **폰 확인 1번**(사용자): 설정 > 데이터 > ④ 자산 JSON > "자산 가져오기"에 예전 이미지 JSON과 소리 팩 zip을 넣어 그림·소리가 그대로 나오는지.

## 7. 대전 호환 버전 결과 (2026-12-01, 구조 지도 ③)
- **`core/compat.js`**(신규, 화면 없음): 버전 4종 규칙(머리 주석), `PROTOCOL_VERSION`=1(앱 전체 하나), `compatInfo(게임)` → `{app, gameId, version, compatVersion, protocolVersion}`, `checkCompat(나, 상대)` → `{ok, code(game|protocol|compat|bad-hello), update(me|them|both), message, note}`(통신 규격을 먼저 봄, `version`만 다르면 허용 + 안내), `canResume(저장, 게임)`, `validateCompatFields(목록)`.
- **`games/index.json`**: 11개 게임 모두 `compatVersion: 1`. 영구 목록(`permanent-ids.json`)에 `compat`으로 기록 → **내리면 테스트 실패, 올리기만**. 올릴 때 `node tools/permanent-ids.mjs --add`.
- **첫 인사**: `core/multiplayer.js` 세션에 `compat`을 주면 연결 직후 `hello` 교환 → 맞을 때만 스냅샷·행동을 주고받음. 방장은 손님 `hello`마다 답장(손님이 늦게 붙어도 됨). `LanLink`는 `hello`만은 `v`가 달라도 받음(모양 영구) → 통신 규격이 다른 상대에게도 "업데이트하세요". `compat`을 안 주면 예전과 같음(옛 리본 손님).
- **이어하기**: 자동 저장에 `compatVersion` 기록(`core/storage.js saveCampaign`). 다르면 홈 "이어서 하기" 줄은 "규칙이 바뀌어 이어할 수 없어요" + 지우기, 게임 시작 화면도 지우기만, `launchGame`도 거절. 값 없는 옛 저장은 1로 봄 → 지금 저장은 모두 그대로 열림.
- **`ctx.compat`**: 게임이 Wi-Fi 대전 세션에 그대로 넘길 정보.
- 테스트: `tests/compat.test.mjs` 18/18(신규: 목록 3 · 판정 6 · 이어하기 1 · 첫 인사 8 — 실제 `LanLink` 걸러 내기 포함) · 브라우저 102/102(신규 "홈 화면" 이어하기 막힘 1) · 코어 73 · 자산 23 · multiplayer · 게임별 규칙·브라우저 테스트 전부 통과.
- 화면에 보이는 변화는 없음(규칙이 바뀐 저장이 생길 때만). 폰 확인 불필요.

## 8. 리본 연결 시험 결과 (2026-12-01, 인계 4번의 첫 작업)
- **새로 안 것(중요)**: 리본 APK는 파일을 안에 담지 않는다. `MainActivity`가 `https://darkru2004.github.io/Ribbon/`을 여는 웹 껍데기다(`setAllowFileAccess(false)`). → `file://` 모듈 제약은 해당 없음, **ES 모듈 그대로 동작**. 리본 웹을 고치면 APK를 다시 빌드하지 않아도 폰에 반영된다. 대신 지금 APK는 오프라인 실행이 안 된다(규칙 2장 6 "오프라인 실행"은 나중에 서비스 워커로 따로 해결할 일).
- 리본 `cc663fd`: `boardarchive.lock.json`(고정 커밋 `caae5a2` + 받을 파일 목록) → Pages 배포가 그 커밋의 Boardarchive를 받아 `build.py --boardarchive`가 `_site/ba/`에 복사(커밋이 다르면 빌드 실패) → 페이지의 `<script type="module">`이 `./ba/core/compat.js`를 불러와 제목 아래 버전 줄에 **"아카이브 연결 ✓ caae5a2 · 통신 v1"**(실패 시 "아카이브 코드 없음"), `window.RibbonBoardarchive`에 결과.
- 확인: 로컬 Chrome에서 성공/없음 두 경우 모두 확인, 다른 커밋을 주면 빌드 거절 확인, GitHub Pages 배포 성공.
- **폰 확인**(사용자): 리본 앱을 완전히 닫았다 열고 제목 아래 버전 줄에 "아카이브 연결 ✓ caae5a2"가 보이는지.
- 다음(4번 본 연결): lock의 `files`를 `core/`·`src/`·`games/` 필요한 만큼 늘리기(같은 출처라 그대로 import 가능) · 리본 손님 탭의 `board-guest.js`·`ek-/uno-package.js` 복사본을 `ba/`에서 불러오도록 바꾸기 · 중계 코드 하나로 · 세션에 `compat` 넘기기 · 오프라인(서비스 워커) 여부 결정.

## 9. 리본 본 연결 결과 (2026-12-01, 인계 4번)
- **중계·연결 코드 하나로**: `src/pkg-link.js`(신규) = 방 번호 중계(`createRelay`) + QR 읽기(`scanQr`) + iframe 대행(`attachBridge`). 게임별 이름표 `LINKS.ek`/`LINKS.uno`(접두 `EK1:`/`UNO1:`, 중계 주제·열쇠·메시지 이름 — 배포된 앱과 맞물려 **바꾸지 않음**, 새 게임은 줄 추가). 중계 메시지 모양은 그대로라 옛 앱과도 연결됨. `src/ek-relay.js`·`src/ek-bridge.js`는 옛 이름 유지용 껍데기, `uno-package.js` 안의 복사본은 삭제. 우노에만 있던 "10분 지난 방 무시"를 폭발 고양이에도 적용, 게임 나가기 때 QR 카메라도 확실히 끔.
- **방 번호 연결 전 호환 검사**: 중계에 첫 인사 종류 2개 추가 — 방장 `h`(코드 `o` 앞), 참가자 `g`(응답 `a` 앞). 내용은 `compatInfo(META, app)`(패키지 META에 `compatVersion:1`). 참가자는 방장 인사가 안 맞으면 코드를 받지 않고 이유를 보이며 자기 인사만 남김 → 방장도 바로 "상대 앱을 업데이트해 주세요". 인사가 없는 옛 앱은 예전처럼 허용. QR·코드 붙여넣기 길은 검사 없음(같은 해시 패키지만 실행되므로 게임 본체는 같음). **패키지 규칙이 바뀌는 새 패키지를 받으면 META `compatVersion`을 올린다.**
- **카드 뽑기 실험실**(`multiplayer-lab/`)도 `compat`(`lab-draw`)을 넘김 → 리본 손님과 `hello` 검사. 리본 손님은 6초 안에 인사가 안 오면 "아빠 앱을 새로고침해 줘".
- **리본** `boardarchive.lock.json` → 고정 커밋 `9c6002d`, files 7개(`core/compat.js`·`core/multiplayer.js`·`src/pkg-link.js`·`src/pkg-ui.js`·`src/ek-package.js`·`src/ek-patch.js`·`src/uno-package.js`). `build.py`가 받은 파일의 상대 import를 훑어 **목록에 빠진 파일이 있으면 빌드를 멈춤**. 리본의 `ek-package.js`·`uno-package.js`·`ek-patch.js` 복사본 삭제, `board-guest.js`는 화면만 남기고 연결 코드는 `ba/core/multiplayer.js`에서 받음, 새 `board-loader.js`(인라인 모듈)가 `ba/`를 불러 패널을 붙임(실패 시 탭에 "보드게임 코드를 불러오지 못했어" + 버전 줄 "아카이브 코드 없음"). 패널 모양은 `pkg-ui.js` 그대로 + 리본 색 CSS(`style.css` 끝). 설치된 패키지 저장소 이름은 예전과 같아 **다시 가져올 필요 없음**.
- 시험: Boardarchive `tests/pkg-link.test.mjs` 10/10(신규: 같은 버전 연결·규칙 버전 다름 양쪽 안내·옛 앱 허용 × 우노/폭발 고양이, 두 게임 방 분리) · 리본 `tests/board.browser.py <Boardarchive 폴더>` 7/7(신규: 실제 두 앱 페이지 + 가짜 중계로 폭발 고양이·우노 연결, 규칙 버전 다르면 막힘, 다른 탭 정상, 실험실 손님). 실제 WebRTC 주소 수집은 이 시험 환경에서 안 돼서 폰에서 본다. `tests/fixtures/fake-ntfy.mjs`에 `time`·`nosniff` 추가(진짜 ntfy와 같게).
- **폰 확인**(사용자): ① 리본 앱을 완전히 닫았다 열고 버전 줄 "아카이브 연결 ✓ 9c6002d" ② 보드게임 탭 패널 두 개가 "설치됨"으로 보이는지(예전에 가져온 패키지 그대로) ③ 아카이브(방장)에서 우노·폭발 고양이 방 번호 만들고 리본에서 번호로 참가 → 예전처럼 연결되는지. 아카이브가 옛 화면이면 새로고침 먼저.
- **오프라인 실행**(사용자 결정 → 완료): 리본 `sw.js`(서비스 워커). 항상 인터넷 먼저(새 배포 바로 반영) → 4초 안에 답이 없거나 실패하면 저장본. `build.py`가 배포 번호와 미리 저장할 파일(index.html + `ba/` 전부)을 채우고, 배포마다 옛 저장소를 지운다. 다른 주소(영어 손글씨 모델)·방 번호 중계·APK 파일은 건드리지 않음 → 그 기능들은 원래대로 인터넷 필요. APK 코드 변경 없음(안드로이드 WebView가 서비스 워커를 지원). 시험 8/8에 "한 번 연 뒤 끊고 다시 열기" 포함.
- **폰 확인 ④**: 리본을 인터넷 켠 채로 한 번 열었다 닫고 → 비행기 모드 → 다시 열어 옷장·보드게임 탭이 나오는지(처음 한 번은 인터넷 필요).

## 10. 우노·폭발 고양이 정식 이식 1단계 결과 (2026-12-01)
- **새 게임 2개**: `games/exploding-kittens.js`(폭발 고양이 1.0.0, 2~4인) · `games/uno.js`(우노 1.0.0, 2~4인). 둘 다 `wide`·`immersive`, `compatVersion: 1`, 자동 저장(이어하기), 캐릭터 대사(start·block·good·bad·win·lose), `fx.play` 장면(draw·play·block·hit·crit·gain·loss·heal·alert·eliminate·shuffle·reveal·turnStart·win/lose), 결과는 `ctx.finish` → 기록·업적.
- **규칙·봇은 옛 패키지 코드 그대로 옮김**(사용자가 준 패키지 JSON의 html에서 꺼냄 — 저장소에는 코드만, 그림·소리 없음). 봇 성향: 폭발 고양이는 traits(risk·aggression·patience·skill) → v0.8 프로필 값, 우노는 skill → 쉬움(≤3)/보통/어려움(≥8) + aggression.
- **바꾼 규칙 1개(폭발 고양이)**: v0.8은 남는 해체 2장을 나눠 주기 전에 섞어서 시작 손패에 해체가 2장 갈 수 있었음 → 원작대로 나눠 준 뒤 덱에 넣음.
- **우노는 한 판(라운드) = 한 게임**. v1.0의 "500점 승부"는 아직 없음(필요하면 다음에 게임 안 옵션으로).
- **그림**: 폭발 고양이 그림 그룹 `card-<종류>`(13종, 하이픈 id: card-exploding-kitten … card-beard-cat) · `back` · `bg`. **옛 폭발 고양이 패키지 JSON을 설정 > 데이터 > ④ 자산 JSON에 그대로 넣으면 카드 그림 44장이 자동으로 들어감**(`core/assets.js ekPackageToAssets` — 패키지 코드는 실행하지 않고 그림 표 두 개만 읽음). 우노는 코드로 그린 카드(뒷면은 상표 글자 없이 무늬만) + `bg`. 우노 패키지 JSON을 넣으면 "넣을 것 없음" 안내.
- **소리**: 패키지 안 효과음(공용 이펙트 31종)은 옮기지 않음 → 장면이 공용 소리 칸을 씀(사용자 공용 소리 팩 그대로).
- **홈**: 정식 카드(`data-id` = 게임 id)와 Wi-Fi 패키지 카드(`<id>-wifi`, 이름 끝 "Wi-Fi")가 함께 보임. 패키지 META(id·compatVersion)는 그대로라 리본과의 방 번호 연결·첫 인사는 예전과 같음.
- 테스트: `tests/exploding-kittens.test.mjs` 13/13 · `tests/uno.test.mjs` 12/12(각각 2~4인 200판 규격 + 규칙·무효화 사슬·+4 이의 제기·UNO 적발·숨은 정보·봇 장면) · `tests/exploding-kittens.browser.py` 10/10 · `tests/uno.browser.py` 10/10(폰·PC: 시작·설명·넘침 없음·이어하기·끝까지·기록) · 자산 24/24(옛 패키지 → 그림 칸 1 추가) · 영구 ID 20개 추가.
- **폰 확인**(사용자): ① 설정 > 데이터 > ④ 자산 JSON > "자산 가져오기"에 옛 폭발 고양이 패키지 JSON → 폭발 고양이 카드에 그림 ② 폭발 고양이·우노 4인으로 한 판씩(무효화 창이 너무 자주 뜨는지, 진행 속도) ③ Wi-Fi 카드로 리본과 예전처럼 연결되는지.
- **다음(2단계)**: 정식 게임 Wi-Fi 대전 — 좌석 시스템이 사람 1명 기준이라 아카이브 쪽 "손님 좌석" 개념이 먼저 필요(방장 = 아카이브, 손님 = 리본). 방장이 상태·rng 소유, 손님에게는 그 좌석이 보는 화면 정보만(`AI-GAME-RULES.md` 12장).
## 11. 정식 게임 Wi-Fi 대전 공통 기반 (2026-12-01)
- **새 파일**: `core/netplay.js`(방장/손님 세션, 게임 무관) · `src/netroom.js`(방 번호 6자리 중계 + WebRTC 방 만들기·참가, 중계 이름표 `LINKS.ba` 하나를 모든 정식 게임이 공용) · `src/netui.js`(화면) · `src/netguest.js`(손님 실행 도우미 — 아카이브 app 없이도 돌아서 **리본이 그대로 쓸 수 있게** 만듦).
- **흐름**: 방장 자리 뽑기 > "Wi-Fi 방 만들기"(손님 1명 + 나머지 봇, 손님 자리 무작위) → 6자리 번호 → 손님 홈 > "Wi-Fi 참가" → 번호 → 중계에서 첫 인사로 게임·규칙 버전 확인(없는 게임·규칙 버전 다르면 양쪽에 이유) → WebRTC 연결 → 방장 게임이 상태를 갖고 손님에게는 그 자리 화면(`viewFor`)만 → 손님 수는 방장 게임이 검증 → 끝나면 양쪽 결과, 기록은 방장에만(`net:true`, 손님 자리 `remote:true`). 손님이 나가거나 끊기면 그 자리는 봇이 이어 둠. Wi-Fi 판은 이어하기 저장 안 함.
- **게임에 붙이는 법**: `AI-GAME-RULES.md` 12장(meta.net + index.json net + `viewFor` + mount의 `ctx.net`). **우노 1.1.0이 첫 적용**(규칙 그대로라 compatVersion 1 유지).
- **고친 것**: `core/multiplayer.js` 연결 정보 수집이 끝 신호를 못 받으면 15초 기다리다 실패하던 것 → 후보가 모이고 1.5초 조용하면 진행(폰 망에서도 도움). 손님 첫 인사가 방장 게임 화면이 열리기 전에 도착해 사라지던 경합 → 손님이 방장 인사를 처음 들으면 한 번 더 인사.
- **다른 방이 올린 것 정리**: 스시고·플립 7·노땡스(compat 2)의 영구 ID가 목록에 안 올라 자산·호환 테스트가 깨져 있었음 → `permanent-ids.mjs --add`(64개 추가만).
- **알려진 깨짐(내 변경 아님)**: `tests/browser.test.py`가 노땡스 부활(1.9.0 → 2.1) 이후 73줄에서 멈춤(옛 노땡스 화면·버전 기준). 노땡스 방에서 고칠 일.
- 테스트: `tests/netplay.test.mjs` 11/11(신규) · `tests/netplay.browser.py` 7/7(신규: 아카이브 두 개 + 가짜 중계 + 실제 WebRTC, 크롬 옵션 `--allow-loopback-in-peer-connection --disable-features=WebRtcHideLocalIpsWithMdns`) · 우노 12/12 + 브라우저 10/10 · 폭발 고양이 13/13 + 브라우저 10/10 · 코어 · 호환 18/18 · 자산 24/24 · pkg-link 10/10 · multiplayer 통과.
- **폰 확인**(사용자): 아카이브가 깔린 기기 두 대(같은 Wi-Fi) → 한 대에서 우노 > 3인 > "Wi-Fi 방 만들기" → 다른 기기 홈 > "Wi-Fi 참가"에 번호 → 한 판 끝까지.
- **리본 참가 ✅**(리본 `55b967b`): lock → `4dc7dd3`, files에 `core/rng.js`·`core/netplay.js`·`src/netroom.js`·`src/netguest.js`·`games/index.json`·`games/uno.js` 추가. 보드게임 탭 맨 위 "아빠 방에 들어가기 (Wi-Fi)"(6자리 → 같은 우노 화면을 전체 화면으로, 방장은 "아빠"로 보임, 끝나면 순위 창). 리본에 파일이 없는 게임의 방이면 양쪽에 업데이트 안내(`joinRoom`의 `has`). 리본 시험 `tests/board.browser.py` 9/9(신규: 아카이브 방장 ↔ 리본 손님 실제 WebRTC로 우노 끝까지, 패키지 카드 id `-wifi` 반영). **새 게임에 Wi-Fi를 붙이면 리본 lock의 commit을 올리고 `files`에 `games/<파일>`을 추가해야 리본에서 할 수 있음.**
- **폰 확인 2**(사용자): 리본 앱을 완전히 닫았다 열기 → 보드게임 탭 "아빠 방에 들어가기" → 아빠 아카이브 우노 Wi-Fi 방 번호.
- **다음**: ① ~~리본에서 참가~~ ✅ ② 폭발 고양이에 `viewFor`·`ctx.net`(무효화 창이 남의 차례에도 뜨므로 우노보다 할 일 많음) ③ 그다음 패키지 카드·`ek-/uno-package.js` 정리 ④ 손님 2~3명 방, 끊김 후 다시 붙기.



## 12. 홈의 구형 Wi-Fi 카드 정리 (2026-12-01)
- 홈의 `uno-wifi` 및 `exploding-kittens-wifi` 중복 카드 제거. 우노 정식 Wi-Fi 사용.
- 폭발 고양이는 정식 `meta.net` 및 `viewFor`/`ctx.net` 미구현 상태이므로 정식 게임 준비 화면에 구형 패키지 실행 버튼을 임시 유지. 정식 net 등록 시 자동으로 숨김.
- 리본 호환 및 기존 자산/설치 데이터 보존을 위해 패키지 모듈과 저장소는 삭제하지 않음. 실제 기기 회귀 테스트는 미실행. 배포 지문은 커밋 기반으로 갱신, 파일 목록 변경 없음.

## 킹도미노 정식 Wi-Fi v1.2.0
- `games/kingdomino.js` + `games/index.json`: net guests 1, 공개 상태/남은 덱 마스킹, 방장 검증, 손님 규칙 선택 대기 화면, 손님 입력과 대사/연출/결과 동기화, 이탈 시 봇 인계. 기존 규칙·compatVersion 1 유지.
- 검증: 공용 memoryLinkPair 통신 800판(2인 5×5/7×7, 3인, 4인 각 200판), 62,400수, 잘못된 행동/좌석 요청 25,536건 거절. 실제 mount 함수 모의 DOM 6판(2~4인 정상/이탈) 통과. 테스트 파일 `tests/kingdomino.net.test.mjs`, `tests/kingdomino.net.browser.py` 추가. 실제 브라우저/WebRTC 및 기존 전체 회귀 테스트는 실행 환경 제약으로 미실행.
- 사용자 결정: 보드아카이브 main에 병합, 리본 연동은 중단. 실제 브라우저 시험 및 기존 전체 회귀 테스트는 미실행. 파일 목록 변경 없음으로 배포 지문은 커밋 기반으로 갱신.

## 스플렌더 정식 Wi-Fi v1.1.0
- 공용 방번호 대전(손님 1명, 나머지 AI), 덱/비공개 예약 ID 및 마지막 행동 마스킹, 손님 턴 검증, 보석 반납/귀족 선택, 결과·대사·연출 동기화 및 손님 이탈 시 봇 인계. 규칙·AI·compatVersion 1 및 싱글 자동저장 유지. 리본 연동 제외.
- 메모리 통신 600판(2~4인 각 200), 52,469수, 잘못된 요청 18,173건 거절, 비공개 예약 검사 28,764건, 보석 반환 1,028수, 귀족 선택 106수, 이탈 30판. 실제 mount 모의 DOM 6판(정상/이탈) 및 입력 273회, 숨은 예약 뒷면 183회 확인. 실제 브라우저·WebRTC·전체 회귀는 미실행. `tests/splendor.net.test.mjs` 추가.

## 폭발 고양이 정식 Wi-Fi v1.1.0
- 공용 방번호(손님 1명, 나머지 AI), 손패·덱·미래 보기·폭탄 위치 기억·비공개 카드 이동 사건 마스킹, 무효화/재무효화 및 부탁/해체/미래 보기 응답, 방장 연출 중 손님 행동 큐, 이탈 시 봇 인계. 기존 규칙·AI·compatVersion 1·싱글 자동저장 유지. 기존 views.js의 구형 패키지 버튼은 net 등록으로 자동 숨김. 원래 개인용 패키지 자산 삭제 안 함. 리본 제외.
- 메모리 통신 600판(2~4인 각 200), 58,872수, 불법 요청 21,145건 차단, 숨은 손패 슬롯 724,885회 검사, 손님 자기 턴 외 행동 5,937회, 무효화 1,926회, 이탈 30판. 실제 mount 모의 DOM 6판, 사람 입력 234회, 연출 중 큐 48회, 오류 0. 실제 브라우저/WebRTC/전체 회귀 미실행. `tests/exploding-kittens.net.test.mjs` 추가.

## 스시고! Wi-Fi v0.4.0
- 공용 방번호 대전(손님 1명, 2~5인, 나머지 AI), 손패/덱/기억/미공개 선택 보호, 독립 선택 수집 후 동시 공개, 젓가락 2장 선택, 손패 전달/라운드/푸딩 정산, AI 대사 공유 및 손님 이탈 시 AI 인계. 기존 엔진/캐릭터 AI/아트/compatVersion 유지. 리본 제외.
- 메모리 통신 800판(2~5인 각 200), 20,400턴/68,400선택, 불법·중복 요청 39,520건 차단, 비공개 손패 슬롯 213,200회 확인, 젓가락 2장 선택 2,603회, 이탈 40판, 손님 먼저 9,958턴/방장 먼저 9,802턴. 실제 mount 모의 DOM 8판, 입력 344회, 정산 버튼 40회, 이탈 4판, 오류 0. 실제 브라우저/WebRTC/전체 회귀 미실행. `tests/sushigo.net.test.mjs` 추가.

## 젝스님트 Wi-Fi v1.1.0
- 기존 Wi-Fi 구현의 meta/index 등록 누락 수정, 공용 방번호 대전(손님 1명, 2~10인, 나머지 AI), 라운드/트릭/공개 카드 토큰으로 지연·중복 행동 방지, 첫 화면 지연 방어, 연결 끊김 입력 차단, 결과 명시적 전송. 비공개 선택/공개 순서/강제 줄 선택 및 기존 AI·아트·싱글 규칙 유지. 리본 제외.
- 메모리 통신 900판(2~10인 각 100), 378,940수, 불법·중복 요청 74,682건 차단(이전 트릭 32,790건 포함), 비공개 상대 슬롯 430,005회, 강제 줄 22,776회/여섯 번째 20,218회, 이탈 45판. 실제 mount 모의 DOM 10판(2·3·5·7·10인), 선택 525회, 강제 줄 91회, 이탈 5판. 동기 메모리 링크 검증; 비동기 초기 화면 모의 시험 중 null 오류 발견 후 방어 추가, 비동기 시험 미완료. 실제 브라우저/WebRTC/전체 회귀 미실행. `tests/six-nimmt.net.test.mjs` 추가.

## 노땡스! Wi-Fi v2.2.0
- 공용 방번호(손님 1명, 3~7인, 나머지 AI), 방장 권위/수 순번 검증, 손님 화면 덱/상대 칩/AI 진단 정보 마스킹, 공개 카드와 칩·연출·대사·결과 동기화, 손님 이탈 시 AI 인계. Wi-Fi 중 개발용 진단/기록 내보내기 비활성화(싱글 유지). 기존 3~7인별 AI 및 compatVersion 2/아트 유지. 기존 AI는 공개 행동에서 추적 가능한 실제 칩 수를 사용함. 리본 제외.
- 메모리 통신 800판(3~7인 각 160), 38,361수, 19,200카드 획득, 17,417건 거절, 이전 수 7,938건, 칩 마스킹 149,197회, 이탈 40판, 칩 총량 및 최종 점수 일치. 모의 DOM mount 6판(3·4·7인 정상/이탈), 전체 659수, 사람 입력 232회/강제 받기 30회, 기존 AI 직접 실행(worker 대체 경로). 실제 worker/브라우저/WebRTC/전체 회귀 미실행. `tests/nothanks.net.test.mjs` 추가.

## 라마 Wi-Fi v0.4.0
- 공용 방번호(손님 1명, 2~6인, 나머지 AI), 방장 권위/순번 검증, 비공개 손패·덱 마스킹 및 정산 시 손패 공개, 다음 라운드 방장 제어, 카드/감점 칩/대사/결과 동기화, 이탈 시 AI 인계. 기존 AI·아트·UI·compatVersion 1 및 싱글 자동저장 유지. Wi-Fi 자동저장 미사용, 리본 제외.
- 메모리 통신 800판(2~6인 각 160), 48,816수, 불법 요청 24,700건 거절, 비공개 손패 슬롯 706,414회, 라운드 정산 2,516회, 칩 반환 334회(10점 258회), 포기 8,795회, 이탈 39판. 실제 mount 모의 DOM 6판(2·4·6인 정상/이탈), 사람 행동 177회, 다음 라운드 17회, 기존 AI 실행. 연출 중 입력 큐 발생 0회(별도 검증 필요). 실제 브라우저/WebRTC/전체 회귀 미실행. `tests/lama.net.test.mjs` 추가.
