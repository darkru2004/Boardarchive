# SDK 자동 검수·배포 — 8단계

**2026-12-24 현행 기준:** [신규 게임 개발 표준 V2.0](../sdk/docs/SDK-1.0-DEVELOPMENT.md). 선완성·후배포, 목표 시안 확정, 독립 HTML 검수 및 사용자 최종 승인 후 병합. 공용 디자인 폐기, 기능 엔진 유지. 기존 게임과 런타임 호환 계약 보호.

2026-12-05 · 기존 dynamic Pages 배포는 main 반영 즉시 실행되므로 새 CI만 추가해서 기존 배포를 차단할 수 없다.

## 사용자 확정: 수정·병합·이식의 완료 조건 (2026-12-06)
[공통 완료 기준](AI-GAME-RULES.md)이 모든 작업에 적용된다. 수정·적용·개선·반영·병합·이식 요청은 코드 변경부터 실제 운영 Pages 사이트 배포 성공 확인까지 포함한다. 중간 검사·병합 상태를 최종 완료로 보고하지 말고, 배포가 실패하면 허용된 범위에서 원인을 해결하여 재검사·재배포한다. 최종 성공 보고에는 병합 커밋 및 해당 배포 성공 기록을 남긴다. 실제 사이트 직접 검증 여부는 별도 구분한다. 권한 또는 실행 환경의 실제 한계는 사실대로 밝히고 보호 규칙은 우회하지 않는다.

일반 수정은 필수 최소 안전 확인 후 즉시 운영 사이트에 배포한다. 사용자 재확정(2026-12-06): UI/CSS/아트/연출 등 일반 수정의 변경 대상 집중 검사, 모바일/PC 브라우저 검사, AI 대전, 전체 회귀는 모두 배포 성공 이후 시행한다. 별도 품질 검사 완료를 기다리며 병합·배포를 중단하거나 사용자에게 재지시를 요구하지 않는다. 필수 빌드·보호 규칙과 고위험 안전 예외는 유지한다.

| 구분 | 검사 및 처리 |
|---|---|
| 배포 전 필수 | 변경 코드 문법·빌드, 등록/영구 ID, 저장 데이터·연결 호환 계약, precache 실제 지문, 보호 규칙(고위험만 기본 부팅 선행), 최신 main 충돌 확인만 |
| 배포 | 승인된 main 커밋의 정적 사이트만 배포. Pages 성공 기록 및 가능한 실제 사이트 확인. 배포 실패 시 원인 수정 후 재배포. |

치명적 결함(부팅 불가, 데이터 손상 위험, 주요 진행 중단, 연결 호환 파괴)은 추가 배포를 중단하고 마지막 정상 배포 SHA를 확인해 최신 변경을 보존하는 revert 또는 검증된 복구 배포를 수행한다. force-push, 사용자 저장 데이터 초기화, 검사 무력화 금지. 일반 결함은 해당 범위 수정·재검사·재배포. 실사용 합격과 CI/실기 검사 결과를 구별한다.

## 현재 워크플로와 전환 조건
- 일반 PR에서 전체 native/browser 반복 실행 제거. 고위험 PR은 예외. 각 main 실행은 후속 push로 취소하지 않는다. 운영 Pages 실패/취소를 성공으로 처리하지 않는다.
- 배포 아티팩트에는 기존대로 tests/tools/docs/.github를 제외한다. Worker 실서버 검사는 기존 연결 workflow 유지.
- 자동 회귀는 배포 성공이 확인된 동일 SHA에서 실행한다. 수동 비-main 실행은 배포 없는 정밀검수로 사용한다.

- 캐시 불일치 시 중앙 intake가 정확한 후보 precache.json을 로그와 exact-precache-repair 아티팩트로 제공하고 실패 상태를 유지한다. 최신 main과 동기화한 동일 후보의 지문만 반영한다. 별도 게임 검사 완료를 기다리지 않는다.
- Cascadia/Carcassonne 검사에서 precache.json 단독 변경 트리거 제거. 실제 관련 파일 변경과 수동 검사 및 전체 회귀는 유지한다.

- [통합 전체 회귀](../.github/workflows/sdk-periodic-regression.yml)는 6시간마다 및 수동 실행 시 실제 성공한 운영 Pages SHA를 확인하고 동일 SHA의 23개 native·11개 browser 그룹 전체를 실행한다. 검사 내용·판수·기준은 유지. 실패·취소된 배포는 성공으로 처리하지 않으며 조회 실패도 명시적 실패. main의 새 커밋이 배포 중이면 배포 성공이 확인된 운영 버전을 대상으로 한다. 6시간은 초기 운영 주기이며 GitHub 스케줄 실행 시각은 보장되지 않는다.

- 신규 연결 등록·삭제·인원/연결 계약 변경은 고위험으로 판정하고 기존 저장/연결 안전 검사와 관련 개별 게임 검사를 선행한다. 일반 오프라인 게임 등록이나 연결과 무관한 등록부 변경은 연결 전용 검사 전체를 실행하지 않는다. 연결된 기존 게임의 직접 경로 변경·실제 연결 규격 변경·수동 실행은 유지.
- 공용 테마 파일에서 실제 신규 게임 추천 테마 한 줄만 추가된 경우 라스베가스/주사위 정밀 검사 생략. 실제 테마 동작·주사위 코드·관련 테스트 변경 및 불명확한 차이는 기존 검사 유지. 의미 기반 분류는 비교 base와 실제 변경 내용을 이용한다.
- 배포 성공 SHA의 post_changed에서 신규 게임 full 계약 실행. 후속 병합으로 정확 SHA 배포가 취소되어 누락된 경우 6시간 통합 회귀에서 실제 배포 SHA 기준 마지막 성공 체크포인트 이후 신규 등록을 재검사한다. 체크포인트는 성공 후에만 보존하고 만료 시 V3 최초 기준 SHA부터 다시 검사한다. 실패를 합격 처리하지 않는다. 최초 기준은 fc136ebd.
- 이 절은 신규 게임 200판 선검사를 요구하는 모든 구형 문구보다 우선한다. CI/보호 규칙 우회 금지.

- 실제 중복 실행이 확인된 네트워크, 주사위/라스베가스, 듀얼 확장, 테마 V4, 지도/드래그, 오하나미, UI P0, 카드 V2의 별도 PR 및 개발 브랜치 자동 실행을 제거한다. 기존 테스트 명령과 수동 실행을 유지하고 중앙 SDK release에서 실제 변경 경로/의미를 확인해 호출한다.
- 연결 등록부의 이름/표시 정보만 변경하는 경우 연결 전용 검사 전체를 호출하지 않는다. 신규/삭제/인원/파일/연결·호환 계약 변화는 그대로 검사한다. 공용 호스트/연결 코드 변경은 고위험 검사 유지. 중앙 intake exact manifest 및 repair artifact가 유일한 일반 PR 캐시 검사 경로다.
- 기존 6시간 배포 SHA 전체 회귀, 판수, 통과 기준, 수동 검사, 배포 보호 규칙은 그대로 유지한다. 이미 실행 중인 과거 workflow와 오래된 브랜치는 자동 취소/갱신을 보장하지 않는다. 기존 이외 워크플로는 별도 감사 대상이다.

- 일반 runtime PR은 JS 변경을 포함해 Chromium 설치·부팅을 배포 전 실행하거나 기다리지 않는다. 기존 정적 intake와 SDK release gate만 선행한다. 일반 오프라인 신규 게임도 동일하며 최소 등록·규칙 smoke는 유지한다.
- 개발자가 자체 품질 검사나 구형 문서를 이유로 일반 수정의 배포를 보류하는 것은 금지한다. 강제 제한을 주장할 때 실제 설정/오류와 실행 링크를 제시한다. 기존 보호 규칙, 저장/연결 계약, 정확 manifest, 테스트 합격 기준은 유지한다. 관리자 설정 변경 권한은 별도 확인한다.
- 이미 실행 중인 구형 workflow·과거 브랜치에는 자동 소급하지 않는다. 최신 main의 배포 규칙이 우선한다.

## 관리자 설정 및 확인
현재 실제 운영은 branch-source Pages 자동 배포가 동작하고 있다. 이 방식에서는 main 반영 직후 Pages가 자체 실행되므로 PR 안전 gate를 병합 전에 반드시 확인해야 한다. 워크플로가 이 관리자 설정을 변경하거나 보호 규칙을 우회하지 않는다.
완전한 배포 차단을 강제하려면 저장소 관리자 화면에서 Pages Source를 GitHub Actions로 변경하고 Actions 변수 BA_PAGES_GATED=true를 설정하며, main 보호 규칙에서 SDK release gate를 요구한다. 두 배포 방식이 동시에 활성화되지 않도록 설정을 함께 확인한다. 관리 권한·실행 결과 확인 전에는 관리자 설정까지 전환 완료로 보고하지 않는다.

## 전체 네이티브 검사 병렬화
기존 단일 네이티브 작업의 40분 제한 취소를 방지하기 위해 전체 파일을 8개 그룹으로 나누고, 무거운 core.test.mjs의 기본 검사·게임별 등록 규격·노땡스 검사를 15개 작업으로 분리한다. 각 테스트와 모든 등록 게임은 정확히 한 담당 그룹에서 실행하며 기존 판수, 시드, 합격 기준을 유지한다. 전체 그룹은 main 배포 성공 후 실행하며 전체 결과를 기록한다. 고위험 PR은 영향 범위 안전 검사를 선행한다. 오래 걸리는 작업은 개별 제한 120분을 적용하며 자동 합격·실패 무시는 금지한다.

## 사용

## 2026-12-05 통합 재검사
- Stage 9 archive navigation merged (#94); add its actual browser coverage. Concurrent Labyrinth registry entry was missing RECOMMENDED; assign fantasy (presentation recommendation only), preserving all game code and asset IDs.
- Legacy browser test fixes: exit by visible menu button text rather than last-child, visible noble choice or reopen action, verify own skin deletion while allowing inherited fallback. No scroll/geometry assertion weakened. Any remaining Splendor portrait overflow belongs to the per-game UI workstream and was a blocker under the historical full-release gate.

- Targeted Splendor portrait geometry repair: card width budget accounts for three market rows, nobles, bank, action dock and player row; no clipping, no rules/AI changes. Preserve 44px action controls and three original viewport assertions. Geometry diagnostics report actual scroll size and panel bounds. Physical device verification remains separate.

- Duplicate branch push/PR regression runs removed after initial bootstrap; the PR merge-ref workflow was authoritative before merge, main push after merge under the historical policy. This avoids double-running the full suite on each update.

- First measured fix: 390×844 fit, 412×780 exceeded by 19px, 360×740 exceeded by 11px. Add 35px to non-card budget for the second candidate; still require real Chromium results. No hidden overflow or test threshold changes.


## 문서 관리 자동 검사 (2026-12-06)

- 고위험 경로 분류는 실행 코드·실제 데이터/프로토콜 변경을 대상으로 하며 docs/ 내부의 Markdown만 제외한다. 문서 자동검사와 일반 필수 안전 검사는 유지한다. JSON 등 비-MD 규격 파일은 기존 고위험 분류에서 제외하지 않는다.


## 개별 CI 중복 실행 관리
- Las Vegas 개별 검사에서 precache.json 단독 변경을 실행 조건에서 제거한다. 실제 주사위·게임·테스트 변경 및 수동 검사는 유지하며 정확한 manifest는 중앙 intake에서 확인한다.
- Las Vegas, Board interaction, Duel expansion, Theme V4, Archive stage 9, Art slot manifest는 동일 워크플로/이벤트/PR 또는 개발 브랜치의 이전 실행만 최신 커밋으로 대체한다. main 및 수동 검사 실행은 run ID로 격리하며 취소하지 않는다. 서로 다른 PR과 검사 종류는 분리한다. 검수 종류·범위·판수·합격 기준은 유지한다.

## 현행 릴리스 게이트
- 신규 게임은 독립 HTML에서 전체 규칙·AI·UI·아트·연결·성능 검수 및 사용자 최종 승인 후에만 병합한다. 기존 인원별 200판 계약 및 브라우저 검사를 병합 전에 수행한다. 기존 안전 검사 및 보호 규칙 유지. 등록 후 설치·미설치 실행 및 Pages 확인. 실제 CI 설정 변경은 별도 작업이며 현재 자동화가 이 정책을 강제한다고 주장하지 않는다.
