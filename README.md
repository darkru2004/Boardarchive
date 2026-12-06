# 보드게임 아카이브

개발 시작: [현행 문서 인덱스](docs/INDEX.md) → [SDK 개발 표준](docs/SDK-1.0-DEVELOPMENT.md) → [체크리스트](docs/SDK-NEW-GAME-CHECKLIST.md) → [게임 개발 상세 규칙](docs/AI-GAME-RULES.md). 현재 연결은 [멀티플레이 표준](docs/MULTIPLAYER-STANDARD.md), 배포는 [릴리스 게이트](docs/SDK-RELEASE-GATE.md). 실제 게임 현황은 [GAME-STATUS](docs/GAME-STATUS.md)와 최신 registry 확인.

- 로컬 실행: `python3 -m http.server 8000`, http://localhost:8000
- 런타임 파일 변경 시 `node tools/build.mjs`, `node tools/build.mjs --check`.
- 문서: `node tools/docs-policy.mjs`, 기존 28개 MD에 추가·수정. 신규 생성은 사용자 명시 승인 필수.
- [구조 지도](docs/STRUCTURE-MAP.md), [연출 규격](docs/FX-GUIDE.md), [아트 규격](docs/ART-STANDARD.md), [인수인계](docs/HANDOFF.md).

기존 사용자 아트·소리·저장·영구 ID 및 게임 규칙 보호. 개인 자산 패키지를 공개 저장소에 커밋하지 않는다.

[구형 README 원본](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/README.md) — 역사 자료.
