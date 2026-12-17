# SDK 자동 검수·배포 — 8단계
2026-12-05 · 기존 dynamic Pages 배포는 main 반영 즉시 실행되므로 새 CI만 추가해서 기존 배포를 차단할 수 없다.

## 사용자 확정: 수정·병합·이식의 완료 조건 (2026-12-06)
[공통 완료 기준](AI-GAME-RULES.md)이 모든 작업에 적용된다. 수정·적용·개선·반영·병합·이식 요청은 코드 변경부터 실제 운영 Pages 사이트 배포 성공 확인까지 포함한다. 중간 검사·병합 상태를 최종 완료로 보고하지 말고, 배포가 실패하면 허용된 범위에서 원인을 해결하여 재검사·재배포한다. 최종 성공 보고에는 병합 커밋 및 해당 배포 성공 기록을 남긴다. 실제 사이트 직접 검증 여부는 별도 구분한다. 권한 또는 실행 환경의 실제 한계는 사실대로 밝히고 보호 규칙은 우회하지 않는다.

## 사용자 확정: 선배포·후정밀검수 (2026-12-06, 최우선 운영 공지)
일반 수정은 필수 최소 안전 확인 후 즉시 운영 사이트에 배포한다. 사용자 재확정(2026-12-06): UI/CSS/아트/연출 등 일반 수정의 변경 대상 집중 검사, 모바일/PC 브라우저 검사, AI 대전, 전체 회귀는 모두 배포 성공 이후 시행한다. 별도 품질 검사 완료를 기다리며 병합·배포를 중단하거나 사용자에게 재지시를 요구하지 않는다. 필수 빌드·보호 규칙과 고위험 안전 예외는 유지한다.

| 구분 | 검사 및 처리 |
|---|---|
| 배포 전 필수 | 변경 코드 문법·빌드, 등록/영구 ID, 저장 데이터·연결 호환 계약, precache 실제 지문, 보호 규칙(고위험만 기본 부팅 선행), 최신 main 충돌 확인만 |
| 배포 전 예외 | 저장/백업/복원·마이그레이션·스키마·공용 연결 프로토콜·방장 권위 등 데이터 손실/전역 장애 위험 변경은 영향 범위 정밀검사를 선행한다. 신규 게임의 등록·기본 실행 계약은 선행하고, 인원별 200판 정밀 계약은 배포 후 유지한다. |
| 배포 | 승인된 main 커밋의 정적 사이트만 배포. Pages 성공 기록 및 가능한 실제 사이트 확인. 배포 실패 시 원인 수정 후 재배포. |
| 배포 후 필수 | 변경 대상 집중 검사, 게임별 모바일/PC UI 검사, 전체 native 규칙 및 AI, 기존 브라우저 11개 그룹, 모바일·성능·공용 SDK 회귀. 결과와 대상 SHA를 기록하고 실패는 방치하지 않는다. |

치명적 결함(부팅 불가, 데이터 손상 위험, 주요 진행 중단, 연결 호환 파괴)은 추가 배포를 중단하고 마지막 정상 배포 SHA를 확인해 최신 변경을 보존하는 revert 또는 검증된 복구 배포를 수행한다. force-push, 사용자 저장 데이터 초기화, 검사 무력화 금지. 일반 결함은 해당 범위 수정·재검사·재배포. 실사용 합격과 CI/실기 검사 결과를 구별한다.

## 현재 워크플로와 전환 조건
[SDK release](../.github/workflows/sdk-release.yml)와 [전체 회귀](../.github/workflows/sdk-regression.yml)를 분리한다. 일반 PR은 intake(문법·manifest·영구 ID·호환·신규 게임 계약)와 기존 SDK release gate만 필수. 실제 Chromium 부팅은 일반 runtime 변경에서도 운영 배포 성공 후 실행한다. 일반 변경 대상 집중 검사는 배포 후 수행한다. 기존 게임별 워크플로가 PR에서 자동 시작되어도 필수 보호 규칙이 아닌 품질 검사 결과를 기다리지 않는다. 저장·프로토콜·방장 권위 등 고위험 경로와 등록 호환 버전 변경은 PR에서 [영향 범위 안전 검사](../.github/workflows/sdk-safety.yml)를 선행한다. 공용 데이터·백업·호환·연결 계약 및 실제 브라우저 자산·연결·성능 검사를 포함하며, 변경한 개별 게임/Worker의 추가 영향 범위 검사도 생략하지 않는다. 전체 게임 AI 자동 대전은 배포 후 실행한다. 고위험 범위는 경로 외에도 작업자가 직접 검토한다.
- main: 안전 gate → Actions 방식이면 package/deploy, 기존 branch-source 방식이면 정확한 SHA의 Pages 성공을 확인 → 전체 native 및 기존 11개 브라우저 그룹을 후검수로 실행.
- 일반 PR에서 전체 native/browser 반복 실행 제거. 고위험 PR은 예외. 각 main 실행은 후속 push로 취소하지 않는다. 운영 Pages 실패/취소를 성공으로 처리하지 않는다.
- 배포 아티팩트에는 기존대로 tests/tools/docs/.github를 제외한다. Worker 실서버 검사는 기존 연결 workflow 유지.
- 자동 회귀는 배포 성공이 확인된 동일 SHA에서 실행한다. 수동 비-main 실행은 배포 없는 정밀검수로 사용한다.

## FAST RELEASE — 실제 실행 경로 (2026-12-06)
- 일반 변경은 SDK release gate의 필수 최소 검사만 통과하면 즉시 병합한다. UI P0/Card V2의 일반 PR·개발 브랜치는 manifest 산출만 자동 수행하고, 해당 집중 브라우저/품질 검사는 main의 정확한 SHA 배포 성공 이후 SDK release에서 변경 경로별 호출한다. 의도적인 수동 workflow_dispatch 검사 및 고위험 영향 검사 예외는 유지한다.
- 캐시 불일치 시 중앙 intake가 정확한 후보 precache.json을 로그와 exact-precache-repair 아티팩트로 제공하고 실패 상태를 유지한다. 최신 main과 동기화한 동일 후보의 지문만 반영한다. 별도 게임 검사 완료를 기다리지 않는다.
- Cascadia/Carcassonne 검사에서 precache.json 단독 변경 트리거 제거. 실제 관련 파일 변경과 수동 검사 및 전체 회귀는 유지한다.
- 자동 병합은 저장소의 native Allow auto-merge 및 main 보호 규칙(최소 SDK release gate, 최신 base 검증)을 활성화한 뒤 승인된 PR에 한해 설정한다. 현재 두 관리자 설정이 비활성화되어 있으므로 외부 인증 병합이나 GITHUB_TOKEN 우회 병합을 자동으로 실행하지 않는다. 일반 PR의 필수 gate 확인 후 즉시 병합하고 Pages 성공 SHA를 확인한다. 작업자는 배포 요청을 재차 요구하지 않는다.

## FAST RELEASE V2 — 변경 범위별 게이트 및 통합 후검수 (2026-12-06)
이 절은 이전의 매 배포 전체 회귀 요구에 우선한다. `tools/sdk-release-scope.mjs`가 실제 git diff를 분류한다. docs/ 내부 Markdown만 변경되면 문서 목록·링크 검증만 수행하고 Chromium·manifest·게임 등록 검사는 생략한다. 루트 README는 빌드 입력이며, 문서 규격 JSON/검사 도구/워크플로 및 불명 경로는 runtime으로 처리한다. 기존 CSS·이미지 수정만 있는 visual 변경은 문서 계약·정확한 manifest·정적 성능 예산·자산 계약을 확인하고 부팅/집중검사는 배포 뒤로 이동한다. 파일 추가/삭제·코드·데이터·호환 변경은 보수적으로 runtime으로 분류하고 변경 JS 문법·manifest·기존 등록/영구 ID/호환·고위험 안전 계약을 유지한다. 수동 SDK release는 runtime 전체 경로 유지.
- main push는 Pages 성공 확인 뒤 변경 게임의 기존 네이티브·브라우저 테스트와 UI/card 경로별 후검수만 실행한다. visual은 부팅 smoke 후검수. 매 push의 34개 전체 회귀 fanout 제거.
- [통합 전체 회귀](../.github/workflows/sdk-periodic-regression.yml)는 6시간마다 및 수동 실행 시 실제 성공한 운영 Pages SHA를 확인하고 동일 SHA의 23개 native·11개 browser 그룹 전체를 실행한다. 검사 내용·판수·기준은 유지. 실패·취소된 배포는 성공으로 처리하지 않으며 조회 실패도 명시적 실패. main의 새 커밋이 배포 중이면 배포 성공이 확인된 운영 버전을 대상으로 한다. 6시간은 초기 운영 주기이며 GitHub 스케줄 실행 시각은 보장되지 않는다.
- 고위험 PR 전검수, 신규 게임 intake, 실제 Worker/게임 권위에 필요한 별도 검사 유지. 필수 gate 실패 무시 금지. 전체 회귀 실패는 별도 수정 대상이며 일반 변경의 선배포를 무관하게 막지 않는다.

## FAST RELEASE V3 — 신규 게임 선배포 및 의미 기반 검사 (2026-12-07)
- 신규 게임 등록 전: 메타/필수 함수/테마/영구 ID/manifest, 인원별 1판 합법 수·완주 smoke, 초기 JSON 왕복 및 최소 시드 재현. 일반 오프라인 신규 게임의 Chromium 부팅은 배포 후, 실제 신규 연결 등 고위험은 선행. 기존 인원별 200판 및 60판 시드 반복을 포함하는 `contractCheck`는 변경 없이 운영 배포 성공 후 `tools/sdk-intake.mjs BASE --full`로 실행한다. 신규 게임을 완성품으로 인증하는 기준은 낮추지 않는다.
- 신규 연결 등록·삭제·인원/연결 계약 변경은 고위험으로 판정하고 기존 저장/연결 안전 검사와 관련 개별 게임 검사를 선행한다. 일반 오프라인 게임 등록이나 연결과 무관한 등록부 변경은 연결 전용 검사 전체를 실행하지 않는다. 연결된 기존 게임의 직접 경로 변경·실제 연결 규격 변경·수동 실행은 유지.
- 공용 테마 파일에서 실제 신규 게임 추천 테마 한 줄만 추가된 경우 라스베가스/주사위 정밀 검사 생략. 실제 테마 동작·주사위 코드·관련 테스트 변경 및 불명확한 차이는 기존 검사 유지. 의미 기반 분류는 비교 base와 실제 변경 내용을 이용한다.
- 배포 성공 SHA의 post_changed에서 신규 게임 full 계약 실행. 후속 병합으로 정확 SHA 배포가 취소되어 누락된 경우 6시간 통합 회귀에서 실제 배포 SHA 기준 마지막 성공 체크포인트 이후 신규 등록을 재검사한다. 체크포인트는 성공 후에만 보존하고 만료 시 V3 최초 기준 SHA부터 다시 검사한다. 실패를 합격 처리하지 않는다. 최초 기준은 fc136ebd.
- 이 절은 신규 게임 200판 선검사를 요구하는 모든 구형 문구보다 우선한다. CI/보호 규칙 우회 금지.

## FAST RELEASE V4 — 개별 품질 검사 중앙화 (2026-12-07)
- 실제 중복 실행이 확인된 네트워크, 주사위/라스베가스, 듀얼 확장, 테마 V4, 지도/드래그, 오하나미, UI P0, 카드 V2의 별도 PR 및 개발 브랜치 자동 실행을 제거한다. 기존 테스트 명령과 수동 실행을 유지하고 중앙 SDK release에서 실제 변경 경로/의미를 확인해 호출한다.
- 일반 변경은 기존 필수 최소 gate만 통과하면 병합한다. 해당 개별 품질 검사는 정확한 운영 배포 SHA의 성공 확인 후 실행한다. 연결 관련 UI 변경도 일반 변경이면 배포 후 연결 검사를 실행한다. 실제 저장·호환·연결 계약·권위 변경은 기존 고위험 분류/검토와 SDK impact safety 유지, 해당 범위의 개별 검사도 중앙 gate에 선행하고 성공을 요구한다. 고위험 판정 및 수동 검토를 회피하지 않는다.
- 연결 등록부의 이름/표시 정보만 변경하는 경우 연결 전용 검사 전체를 호출하지 않는다. 신규/삭제/인원/파일/연결·호환 계약 변화는 그대로 검사한다. 공용 호스트/연결 코드 변경은 고위험 검사 유지. 중앙 intake exact manifest 및 repair artifact가 유일한 일반 PR 캐시 검사 경로다.
- 기존 6시간 배포 SHA 전체 회귀, 판수, 통과 기준, 수동 검사, 배포 보호 규칙은 그대로 유지한다. 이미 실행 중인 과거 workflow와 오래된 브랜치는 자동 취소/갱신을 보장하지 않는다. 기존 이외 워크플로는 별도 감사 대상이다.

## FAST RELEASE V5 — 일반 변경 Chromium 부팅 후검수 (2026-12-07, 최신 우선)
- 일반 runtime PR은 JS 변경을 포함해 Chromium 설치·부팅을 배포 전 실행하거나 기다리지 않는다. 기존 정적 intake와 SDK release gate만 선행한다. 일반 오프라인 신규 게임도 동일하며 최소 등록·규칙 smoke는 유지한다.
- 실제 고위험 판정 변경만 PR 또는 Actions 방식 배포 앞에서 기본 부팅과 영향 안전 검사를 선행한다. branch-source main push는 정확 SHA 배포 성공 확인 후 runtime 부팅을 실시한다. 모든 runtime 부팅 후검수는 post_boot에서 기존 테스트 명령 그대로 실행하고 배포 gate의 의존성에 넣지 않는다. visual은 기존 배포 후 부팅, 순수 docs는 생략한다.
- 개발자가 자체 품질 검사나 구형 문서를 이유로 일반 수정의 배포를 보류하는 것은 금지한다. 강제 제한을 주장할 때 실제 설정/오류와 실행 링크를 제시한다. 기존 보호 규칙, 저장/연결 계약, 정확 manifest, 테스트 합격 기준은 유지한다. 관리자 설정 변경 권한은 별도 확인한다.
- 이미 실행 중인 구형 workflow·과거 브랜치에는 자동 소급하지 않는다. 최신 main의 배포 규칙이 우선한다.

## 관리자 설정 및 확인
현재 실제 운영은 branch-source Pages 자동 배포가 동작하고 있다. 이 방식에서는 main 반영 직후 Pages가 자체 실행되므로 PR 안전 gate를 병합 전에 반드시 확인해야 한다. 워크플로가 이 관리자 설정을 변경하거나 보호 규칙을 우회하지 않는다.
완전한 배포 차단을 강제하려면 저장소 관리자 화면에서 Pages Source를 GitHub Actions로 변경하고 Actions 변수 BA_PAGES_GATED=true를 설정하며, main 보호 규칙에서 SDK release gate를 요구한다. 두 배포 방식이 동시에 활성화되지 않도록 설정을 함께 확인한다. 관리 권한·실행 결과 확인 전에는 관리자 설정까지 전환 완료로 보고하지 않는다.

## 전체 네이티브 검사 병렬화
기존 단일 네이티브 작업의 40분 제한 취소를 방지하기 위해 전체 파일을 8개 그룹으로 나누고, 무거운 core.test.mjs의 기본 검사·게임별 등록 규격·노땡스 검사를 15개 작업으로 분리한다. 각 테스트와 모든 등록 게임은 정확히 한 담당 그룹에서 실행하며 기존 판수, 시드, 합격 기준을 유지한다. 전체 그룹은 main 배포 성공 후 실행하며 전체 결과를 기록한다. 고위험 PR은 영향 범위 안전 검사를 선행한다. 오래 걸리는 작업은 개별 제한 120분을 적용하며 자동 합격·실패 무시는 금지한다.

## 사용
- 정적 성능 예산은 모든 release intake에서 `node --test tests/performance-budget.test.mjs`로 검사한다. 상세 기준은 [SDK-1.0-DEVELOPMENT.md](SDK-1.0-DEVELOPMENT.md). 100게임 규모 브라우저 검사는 기존 SDK 후검수 및 고위험 안전 검사에 유지하며 실기 인증과 구분한다.
게임 코드/등록 변경 후 node tools/permanent-ids.mjs --add(필요시), node tools/build.mjs; 생성된 precache.json 포함 commit. node tools/build.mjs --check로 재확인. PR 결과, 대상 검사, 배포 성공 SHA, 후검수 결과, 실기 한계는 기존 SDK 체크리스트 및 PR에 기록한다. 문서·테스트·도구·워크플로만 변경하고 빌드 입력이 같으면 manifest 재생성 불필요. 루트 README.md는 빌드 입력이므로 예외다.

## 2026-12-05 통합 재검사
- Stage 9 archive navigation merged (#94); add its actual browser coverage. Concurrent Labyrinth registry entry was missing RECOMMENDED; assign fantasy (presentation recommendation only), preserving all game code and asset IDs.
- Legacy browser test fixes: exit by visible menu button text rather than last-child, visible noble choice or reopen action, verify own skin deletion while allowing inherited fallback. No scroll/geometry assertion weakened. Any remaining Splendor portrait overflow belongs to the per-game UI workstream and was a blocker under the historical full-release gate.

- Targeted Splendor portrait geometry repair: card width budget accounts for three market rows, nobles, bank, action dock and player row; no clipping, no rules/AI changes. Preserve 44px action controls and three original viewport assertions. Geometry diagnostics report actual scroll size and panel bounds. Physical device verification remains separate.

- Duplicate branch push/PR regression runs removed after initial bootstrap; the PR merge-ref workflow was authoritative before merge, main push after merge under the historical policy. This avoids double-running the full suite on each update.

- First measured fix: 390×844 fit, 412×780 exceeded by 19px, 360×740 exceeded by 11px. Add 35px to non-card budget for the second candidate; still require real Chromium results. No hidden overflow or test threshold changes.


## 문서 관리 자동 검사 (2026-12-06)
SDK release intake에서 `node --test tests/docs-policy.test.mjs`와 `node tools/docs-policy.mjs`를 실행한다. 기존 검사와 배포 후 회귀 순서는 유지한다. Markdown 추가/삭제는 명시적 목록 변경과 문서 마스터 검토를 요구한다. 신규 생성은 사용자 명시 승인이 필수다. 현재 상한은 28개이며 신규 MD는 사용자 명시 승인 및 인덱스/허용 목록 변경이 필요하다.

- 고위험 경로 분류는 실행 코드·실제 데이터/프로토콜 변경을 대상으로 하며 docs/ 내부의 Markdown만 제외한다. 문서 자동검사와 일반 필수 안전 검사는 유지한다. JSON 등 비-MD 규격 파일은 기존 고위험 분류에서 제외하지 않는다.


## 개별 CI 중복 실행 관리
- Las Vegas 개별 검사에서 precache.json 단독 변경을 실행 조건에서 제거한다. 실제 주사위·게임·테스트 변경 및 수동 검사는 유지하며 정확한 manifest는 중앙 intake에서 확인한다.
- Las Vegas, Board interaction, Duel expansion, Theme V4, Archive stage 9, Art slot manifest는 동일 워크플로/이벤트/PR 또는 개발 브랜치의 이전 실행만 최신 커밋으로 대체한다. main 및 수동 검사 실행은 run ID로 격리하며 취소하지 않는다. 서로 다른 PR과 검사 종류는 분리한다. 검수 종류·범위·판수·합격 기준은 유지한다.
- 캐시 지문 오류는 중앙 검사에서 제공한 정확한 후보와 최신 main을 대조해 해결한다. 실제 테스트 실패는 담당 마스터에 SHA와 재현 정보를 전달한다. FAST RELEASE V2 중앙 개편과는 별개다.

## 회귀 실패 분류 (2026-12-17)
- 실제 기능·저장·연결 오류와 오래된 검사 가정을 구분한다. V4 연결 테마 검사 범위는 명시적 MASTER_NETWORK_DEFAULT, 나머지 연결 게임은 기존 연결 검사를 유지하고 V4 미배정으로 별도 확인한다. S1 동결 게임의 테마 전환 금지.
- 플립7 정산은 이름 문자열에서 숫자를 추측하지 않고 행의 증감값과 합계 자식, 좌석별 실제 합계를 각각 비교한다. 설정 UI는 노출된 컴포넌트 지정만 해제하고 숨긴 폰트/숫자 설정 보존까지 확인한다.
- 아카이브 버튼 FX 전용 UNO 2개 슬롯은 설치된 경우만 조회한다. 일반 게임 아트의 초기 상주 금지 및 선택 게임 스코프 검사는 유지. 실패한 실행 기록은 삭제하지 않고 최신 SHA 재검증 결과로 해결 여부 판단.
