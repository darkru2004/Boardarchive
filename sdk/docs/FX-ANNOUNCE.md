# 공지 — 완성된 연출(fx)을 GitHub에서 가져다 쓰는 법 (2026-12-01)

> 대상: 아카이브 게임을 만드는 AI(GPT 등)·다른 프로젝트(궨트 등)·리본.
> 한 줄 요약: **`fx.play('hit', { from, to, amount })` 한 줄이면 움직임·빛·소리·진동이 자동으로 붙는다.** 연출 엔진 v2(1~4단계)는 완성됐고, 규격은 `sdk/docs/FX-GUIDE.md`다.

## 1. 지금 쓸 수 있는 것 (모두 `main`에 올라가 있음)
| 무엇 | 내용 |
|---|---|
| **장면 25종** `fx.play(이름, 옵션)` | deal draw play place move discard shuffle reveal gain loss score heal powerUp combo hit crit block eliminate alert impact turnStart roundEnd win lose cutscene |
| **카드 재질** `fx.material(카드들, {kind})` | 손가락을 따라 3D 기울기 + 광택 / 무지개 홀로그램 / 금박 |
| **WebGL 빛** `fx.shockwave` · `fx.aura` · `fx.rays` | 충격파·기운·빛살. 안 되는 기기는 자동으로 캔버스 효과로 대신 |
| **컷씬** `fx.cutscene` | 스킬 연출(모으기 → 발사 → 착탄) |
| **소리** | 모두 **공용 소리 칸 id**로 부름. 사용자가 소리 팩을 넣으면 코드 수정 없이 그 소리가 남. 안 넣으면 합성음 |
| **설정** | 사용자가 설정 > Effects에서 세기(0~3)·속도·흔들림·진동·효과음 음량을 조절. 게임은 설정을 읽지 않는다 |

## 2. 눈으로 확인 — 연출 시험장
- 앱: https://darkru2004.github.io/Boardarchive/ → 설정 > Effects > **연출 시험장**
- 묶음 "장면 묶음 fx.play"(29) · "카드 재질"(4) · "WebGL 빛"(3)을 눌러 보면 된다. 카드 재질은 손패 카드를 **누른 채 끌어야** 보인다.

## 3. 쓰는 세 가지 길

### A. 아카이브 게임 안에서 (가장 흔함)
- `games/<id>/<id>.js`에서 `fx.js`를 **import하지 않는다.** `mount(container, ctx)`에서 `ctx.fx`를 받아 `ctx.fx.scope(root)`로 쓴다.
- `ctx.fx`가 없을 때(제작방·자동 대전) 죽지 않게 하는 대역(Proxy) 코드와 핵심 패턴(`fx.rect`로 위치 → 그리기 → `fx.play`)은 **`sdk/docs/FX-GUIDE.md` 1~2장을 그대로 복사**한다.
- 규칙·봇은 즉시 처리하고 연출은 얹기만 한다(봇 속도를 연출 때문에 늦추지 않는다).

### B. 다른 프로젝트에서 (궨트 등) — 파일 2개 복사
의존성이 0이다. `sdk/src/fx.js`와 `sdk/src/fxscenes.js`를 **같은 폴더에** 두면 끝.
```
https://raw.githubusercontent.com/darkru2004/Boardarchive/73c1dd9b0aba805312c2c10e8e5258e57daba1a1/src/fx.js
https://raw.githubusercontent.com/darkru2004/Boardarchive/73c1dd9b0aba805312c2c10e8e5258e57daba1a1/src/fxscenes.js
```
- 위 주소는 **4단계 완료 커밋에 고정**한 것이다. `main`으로 바꾸면 바뀐 엔진이 자동으로 따라오지만 예고 없이 달라질 수 있으니, 필요할 때 커밋 번호를 올려서 쓴다(고정 → 확인 → 올리기).
- 사용: `import { makeFx } from './fx.js'; const fx = makeFx().scope(보드요소); fx.play('hit', { from, to, amount: 3 });`
- 소리는 브라우저 정책상 **첫 터치 뒤에** 난다. 자동 테스트에서는 `makeFx({ fast: true })`로 연출을 끈다.
- 시험장·예제까지 한 번에 받으려면 저장소에서 `node tools/build-fxkit.mjs` → `fx-kit/`(fx.js · fxscenes.js · demo.html · example.html · README.md)와 `fx-kit.zip`이 만들어진다. (`fx-kit/`은 git에 올리지 않는 생성 폴더다.) 사용법은 `tools/fxkit/README.md`.
- 자체 연출 이벤트가 있는 프로젝트는 **어댑터 한 파일**(이벤트 → `fx.play` 장면 이름 표)만 만든다. 예시는 `tools/fxkit/README.md`.

### C. 리본 (아직 아님 — 구조 개편 4단계에서)
- 리본은 단일 HTML 인라인 빌드라 `import` 구조를 그대로 못 쓴다(`docs/STRUCTURE-MAP.md` 6장 위험 ①). 리본에 연출을 넣는 일은 **"리본이 Boardarchive 고정 커밋을 가져오는 빌드"가 생긴 뒤**에 한다. 그 전에 리본에 `fx.js`를 복사해 넣지 않는다(또 하나의 어긋난 복사본이 된다).

## 4. 다른 AI(GPT 등)에게 줄 때 — 그대로 붙여 넣기
```
너는 보드 아카이브 게임을 만든다. 아래 문서를 먼저 읽고 그대로 따른다.
1) docs/AI-GAME-RULES.md  — 게임 모듈 규격·봇·캐릭터·UI·공개 저장소 금지 규칙
2) sdk/docs/FX-GUIDE.md       — 연출은 fx.play('장면', 옵션)만 쓴다. fx.js를 import하지 않고 ctx.fx를 받는다
3) docs/STRUCTURE-MAP.md  — 파일이 어디 있는지
소리·그림 파일은 게임에 넣지 않는다(칸 id로만 부르고, 파일은 사용자가 가져온다).
공개 저장소에 원작 이미지·음원·카드 문구를 올리지 않는다.
```

## 5. 아직 안 된 것 / 주의
- **기존 게임 11개는 아직 `fx.play`를 쓰지 않는다**(옛 부품 호출). 각 게임 방에서 하나씩 바꾼다(A묶음: deal·draw·play·hit·score부터). 새로 만드는 게임은 처음부터 `fx.play`로 쓴다.
- 폰에서의 최종 체감 확인(특히 카드 재질·WebGL 빛 세기)은 사용자가 시험장에서 "약함"으로 표시 → 튜닝 대기.
- 화면 전환 연출(6단계)은 없다.
- 저장소는 **공개**다. 연출 예제·테스트에 원작 그림·소리를 넣지 않는다.
