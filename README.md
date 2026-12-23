# BOARD ARCHIVE

[운영 사이트](https://darkru2004.github.io/Boardarchive/)

## 신규 게임 개발자 필독 — 코드 작성 전 (2026-12-24)
1. [SDK 신규 개발 표준](sdk/docs/SDK-1.0-DEVELOPMENT.md)과 [착수·최종 체크리스트](sdk/docs/SDK-NEW-GAME-CHECKLIST.md)를 읽는다.
2. 게임 선정 및 100% 구현 가능성 검토 → 게임별 모바일 목표 시안 제작 → 규칙·AI·UI 및 공용 기능 엔진 연결 → 독립 HTML 시험판 제작·수정 → 목표 UI 대조 후 전용 아트 적용 → 전수 검수 및 사용자 승인 → 아트 제외 코드/HTML과 별도 자산 JSON으로 최종 병합.
3. 공용 카드·토큰·드래그·FX/SFX·기록·연결 등 기능 엔진은 최대 활용한다. 공용 테마·공용 배경·공용 시각 UI 강제는 폐기한다. 기준작은 티켓 투 라이드 북유럽판의 UI 품질이다.
4. 카드 전면/뒷면은 완성 이미지, 버튼은 고정 문구까지 그림, 팝업도 전용 이미지. 카드 누르면 동일 카드 확대. 실시간 변동 글·숫자 및 기능 로직만 코드로 표현한다.
5. [릴리스 게이트](docs/SDK-RELEASE-GATE.md): 선완성·후병합. 사용자 최종 승인 전에 main 병합/운영 배포하지 않는다. 기존 게임·저장·프로토콜·영구 ID 보호 및 기존 CI 유지.

## 현행 문서

- [전체 문서 인덱스](docs/INDEX.md) · [개발 상세 규칙](docs/AI-GAME-RULES.md) · [현황](docs/GAME-STATUS.md) · [인수인계](docs/HANDOFF.md)
- [구조 지도](docs/STRUCTURE-MAP.md) · [멀티플레이 2.0](sdk/docs/MULTIPLAYER-STANDARD.md) · [FX/SFX](sdk/docs/FX-GUIDE.md)
- 기존 MD 수정 우선, 승인 없이 새 MD 생성 금지. 과거 v0.2·Wi-Fi·독립 패키지 안내는 [이전 README 원문](https://github.com/darkru2004/Boardarchive/blob/dd399cf065dbb8e60a446576bfcdf0943fe53cc7/README.md)에 보존하며 신규 개발 기준이 아니다.

## 로컬 실행
- 저장소 루트에서 `python3 -m http.server 8000` → http://localhost:8000
- 배포 입력 변경 시 `node tools/build.mjs`로 오프라인 manifest 갱신. 검사 및 배포 순서는 현행 릴리스 게이트를 따른다.
