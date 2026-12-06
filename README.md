# 보드게임 아카이브 v0.2

**개발자 필독:** [현행 문서 인덱스](docs/INDEX.md) → [SDK 신규 개발 표준](docs/SDK-1.0-DEVELOPMENT.md) → [신규 게임 체크리스트](docs/SDK-NEW-GAME-CHECKLIST.md). 단계별 과거 보고서는 현행 지침이 아니다. 연결 개발은 [멀티플레이 2.0 공용 개발 표준](docs/MULTIPLAYER-STANDARD.md)을 따른다.
- 실행(개발): 이 폴더에서 `python3 -m http.server 8000` → 브라우저에서 http://localhost:8000
- 배포: 이 폴더 전체를 정적 웹 호스팅에 올린다. (tests/, tools/ 는 올리지 않아도 됨)
- 배포 전: `node tools/build.mjs` (오프라인 파일 목록 갱신)
- 테스트: `node tests/core.test.mjs` / `node tests/assets.test.mjs` / `python3 tests/browser.test.py`
- 규격서: [현행 문서 인덱스](docs/INDEX.md)

## 폭발 고양이 v0.8 개인용 패키지

공개 저장소에 카드·음원을 넣지 않고, 제공된 `Exploding-Kittens-v0.8-package.json`을 각 기기에 처음 한 번 가져온다. 고정 SHA-256 검증 후 별도 IndexedDB에 저장하며 기존 저장소에는 접근하지 않는다. 게임은 sandbox iframe에서 실행한다. 아카이브는 방장, 리본은 참가자 역할이며 두 기기는 동일 Wi-Fi에서 초대/응답 코드를 교환한다. 기존 아카이브 캐릭터·전적·업적 API와 코인 보상은 연결하지 않은 독립 실행 어댑터다. 실제 Android WebView 직접 연결 및 전체 빌드 회귀 테스트는 필요하다. PWA 배포 시 기존 `node tools/build.mjs`를 실행해 precache 목록을 갱신한다(아카이브만 해당).

- 문서: AI로 게임 만들 때 지켜야 할 점 → [docs/AI-GAME-RULES.md](docs/AI-GAME-RULES.md)
- 과거 인계 기록 (현행 상태는 main에서 검증) → [docs/HANDOFF.md](docs/HANDOFF.md)
- 구조 지도(파일 위치·의존·테스트) → [docs/STRUCTURE-MAP.md](docs/STRUCTURE-MAP.md)
- 연출 사용 규격 → [docs/FX-GUIDE.md](docs/FX-GUIDE.md) · 연출 가져다 쓰는 법(공지) → [docs/FX-ANNOUNCE.md](docs/FX-ANNOUNCE.md)
