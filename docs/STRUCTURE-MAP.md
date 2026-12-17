# 현행 저장소 구조

최신 main의 실제 경로 및 공개 API는 작업 전 확인한다. 모든 호출·실기 품질을 보증하는 목록은 아니다.

| 경로 | 역할 |
|---|---|
| games/index.json, games/ | 등록·게임별 규칙/AI/화면·자산 슬롯 |
| core/runner.js, core/schema.js, core/compat.js, core/storage.js | 실행·저장 계약 |
| core/records.js, core/career.js, core/career-projection.js, core/backup.js | 일반·프리시즌·공식 커리어 집계/백업 |
| core/super-league.js, core/super-league-worker.js, src/super-leagueview.js, src/careerview.js, src/recviews.js | 슈퍼리그·공식 랭킹·명예·상대 전적 (V2 배포 후보, [현행 계약](PLAYER-SYSTEMS.md)) |
| src/app.js, src/host.js, src/netguest.js | 아카이브/호스트/게스트 |
| core/netplay.js, core/online-link.js, src/netroom.js | 연결 계층 |
| src/card-kit.js, src/token-host.js, src/board-drag.js, src/dice-presenter.js | 공용 표현·입력 |
| core/theme-master.js, src/theme-host.js, src/number-kit.js, src/layout-host.js | 테마·숫자·선택형 레이아웃 |
| src/fx.js, src/fxscenes.js, core/sounds.json, core/dialogue.js, data/dialogue/ | 연출·음향·대사 |
| assets/, src/art.js, core/assets.js | 공용 및 개인 자산 |
| tests/, .github/workflows/, tools/build.mjs, precache.json, sw.js | 검사·배포·캐시 |
| tools/docs-policy.json, tools/docs-policy.mjs | MD 수·허용 목록·링크 자동 검사 |
| docs/ | [현행 인덱스](INDEX.md), [이력](HISTORY.md) |

[상세 구형 구조 지도](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/STRUCTURE-MAP.md)는 역사 기록이다. 실제 코드 및 현재 SDK 표준을 우선한다.
