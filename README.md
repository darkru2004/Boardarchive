# BOARD ARCHIVE

**신규 개발 V2.3:** 사용자 승인된 독립 HTML(아트·UI·게임 엔진 내장)을 직접 등록하고 공용 데이터 브리지 V1로 전적·업적·캐릭터를 연결한다. 2인 이상 게임은 온라인·로컬 멀티플레이 및 종료 기록까지 필수 검수한다. 기존 게임/저장/ID 보호. [개발 표준](sdk/docs/SDK-1.0-DEVELOPMENT.md) · [체크리스트](sdk/docs/SDK-NEW-GAME-CHECKLIST.md).

## 현행 문서

- [전체 문서 인덱스](docs/INDEX.md) · [개발 상세 규칙](docs/AI-GAME-RULES.md) · [현황](docs/GAME-STATUS.md) · [인수인계](docs/HANDOFF.md)
- [구조 지도](docs/STRUCTURE-MAP.md) · [멀티플레이 2.1](sdk/docs/MULTIPLAYER-STANDARD.md) · [FX/SFX](sdk/docs/FX-GUIDE.md)
- 기존 MD 수정 우선, 승인 없이 새 MD 생성 금지. 과거 v0.2·Wi-Fi·독립 패키지 안내는 [이전 README 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/README.md)에 보존하며 신규 개발 기준이 아니다.

## 로컬 실행
- 저장소 루트에서 `python3 -m http.server 8000` → http://localhost:8000
- 배포 입력 변경 시 `node tools/build.mjs`로 오프라인 manifest 갱신. 검사 및 배포 순서는 현행 릴리스 게이트를 따른다.
