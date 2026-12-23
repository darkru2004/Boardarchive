# BOARD ARCHIVE

**현행 2026-12-24:** [신규 게임 개발 표준 V2.0](sdk/docs/SDK-1.0-DEVELOPMENT.md) 적용. 목표 시안 → 독립 HTML → 전용 아트 및 최종 검수 → 사용자 승인 → 병합·등록·JSON 설치 확인. 공용 디자인 폐기, 기능 엔진 및 기존 게임 보호.


[운영 사이트](https://darkru2004.github.io/Boardarchive/)

## 신규 게임 개발자 필독 — 코드 작성 전

1. [SDK 신규 개발 표준](sdk/docs/SDK-1.0-DEVELOPMENT.md)과 [착수·PR 체크리스트](sdk/docs/SDK-NEW-GAME-CHECKLIST.md)를 읽는다.
2. 최신 main SHA, 원작 규칙, 대상 인원·모드 및 모바일 UI 계획을 확인하고 **공용 엔진 선정표를 실제 코드 작성 전에 작성**한다.
3. 적용 가능한 공용 엔진을 기반으로 UI·조작·연출까지 구현한다. 같은 기능을 자체 개발하지 않는다. 미사용은 기술 사유, 지원 부족은 담당 마스터에 개선 요청. 단순 import는 완료가 아니다.
4. Galaxy S25 Ultra 세로 전체화면 우선, 게임별 독립 레이아웃, 아트 없이 정상 플레이, 기존 게임·저장·프로토콜·영구 ID 보존.
5. [릴리스 게이트](docs/SDK-RELEASE-GATE.md): 최종 검수 및 사용자 승인 후 병합·등록.

## 현행 문서

- [전체 문서 인덱스](docs/INDEX.md) · [개발 상세 규칙](docs/AI-GAME-RULES.md) · [현황](docs/GAME-STATUS.md) · [인수인계](docs/HANDOFF.md)
- [구조 지도](docs/STRUCTURE-MAP.md) · [멀티플레이 2.0](sdk/docs/MULTIPLAYER-STANDARD.md) · [FX/SFX](sdk/docs/FX-GUIDE.md)
- 기존 MD 수정 우선, 승인 없이 새 MD 생성 금지. 과거 v0.2·Wi-Fi·독립 패키지 안내는 [이전 README 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/README.md)에 보존하며 신규 개발 기준이 아니다.

## 로컬 실행
- 저장소 루트에서 `python3 -m http.server 8000` → http://localhost:8000
- 배포 입력 변경 시 `node tools/build.mjs`로 오프라인 manifest 갱신. 검사 및 배포 순서는 현행 릴리스 게이트를 따른다.
