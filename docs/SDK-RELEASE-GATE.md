# SDK 자동 검수·배포 — 8단계
2026-12-05 · 기존 dynamic Pages 배포는 main 반영 즉시 실행되므로 새 CI만 추가해서 기존 배포를 차단할 수 없다.

## 사용자 확정: 수정·병합·이식의 완료 조건 (2026-12-06)
[공통 완료 기준](AI-GAME-RULES.md)이 모든 작업에 적용된다. 수정·적용·개선·반영·병합·이식 요청은 코드 변경부터 실제 운영 Pages 사이트 배포 성공 확인까지 포함한다. 중간 검사·병합 상태를 최종 완료로 보고하지 말고, 배포가 실패하면 허용된 범위에서 원인을 해결하여 재검사·재배포한다. 최종 성공 보고에는 병합 커밋 및 해당 배포 성공 기록을 남긴다. 실제 사이트 직접 검증 여부는 별도 구분한다. 권한 또는 실행 환경의 실제 한계는 사실대로 밝히고 보호 규칙은 우회하지 않는다.

## 사용자 확정: 선배포·후정밀검수 (2026-12-06, 최우선 운영 공지)
일반 수정은 변경 대상 집중 검사와 필수 안전 검사 후 신속하게 운영 사이트에 배포한다. 전체 회귀 결과를 배포의 일률적 선행 조건으로 요구하지 않는다. 검사 범위·기준은 그대로 유지한다.

| 구분 | 검사 및 처리 |
|---|---|
| 배포 전 필수 | 변경 코드 문법·집중 검사, 등록/영구 ID, 저장 데이터·연결 호환 계약, precache 실제 지문, 아카이브 실행/기본 부팅, 최신 main 충돌 확인 |
| 배포 전 예외 | 저장/백업/복원·마이그레이션·스키마·공용 연결 프로토콜·방장 권위 등 데이터 손실/전역 장애 위험 변경은 영향 범위 정밀검사를 선행한다. 신규 게임의 기존 등록·규칙·인원별 200판 계약은 유지한다. |
| 배포 | 승인된 main 커밋의 정적 사이트만 배포. Pages 성공 기록 및 가능한 실제 사이트 확인. 배포 실패 시 원인 수정 후 재배포. |
| 배포 후 필수 | 전체 native 규칙 및 AI, 기존 브라우저 11개 그룹, 모바일·성능·공용 SDK 회귀. 결과와 대상 SHA를 기록하고 실패는 방치하지 않는다. |

치명적 결함(부팅 불가, 데이터 손상 위험, 주요 진행 중단, 연결 호환 파괴)은 추가 배포를 중단하고 마지막 정상 배포 SHA를 확인해 최신 변경을 보존하는 revert 또는 검증된 복구 배포를 수행한다. force-push, 사용자 저장 데이터 초기화, 검사 무력화 금지. 일반 결함은 해당 범위 수정·재검사·재배포. 실사용 합격과 CI/실기 검사 결과를 구별한다.

## 현재 워크플로와 전환 조건
[SDK release](../.github/workflows/sdk-release.yml)는 현재 main 대상 PR, main push 및 수동 실행에서 동작하며, 기존 `intake → native/browser → SDK release gate → package → deploy`의 전체 검사 선행 구조다. **이 문서 개정은 운영 정책 공지이며 워크플로 및 저장소 관리자 보호 설정 변경이 아니다.** 실제 구조 전환 전까지 기존 배포 차단 조건은 그대로 적용한다. 대기 중인 배포를 성공으로 보고하지 않는다.

전환 구현 시:
- 기존 intake의 manifest 검증, 등록/영구 ID 및 신규 게임 계약을 배포 전 유지하고 문법·호환·부팅 집중 검사를 명확히 한다.
- 일반 변경의 배포 gate를 필수 안전 검사로 분리한다. 고위험 변경은 별도 영향 범위 정밀검사 gate를 유지한다.
- main 배포 성공 이후 동일 커밋의 기존 native 및 11개 browser shard를 정밀검수로 실행하고 결과를 독립 표시한다. 검사를 취소하거나 약화해 성공으로 처리하지 않는다. 새 배포가 이전 배포의 정밀검수 기록을 무조건 지우지 않도록 운영한다.
- production Worker live WSS 검사는 기존 연결 workflow/수동 실행으로 유지한다. 모든 PR에 실제 방을 생성할 필요는 없다.
- PR/실험 브랜치에는 운영 Pages 배포 권한을 주지 않는다. Pages artifact는 테스트·도구·문서·워크플로 제외, on-demand UI assets 포함.

## 관리자 설정 및 확인
Pages Source=GitHub Actions 및 BA_PAGES_GATED=true 설정을 유지한다. main 보호 규칙과 required status check가 기존 전체 gate를 강제하는 경우, 새 필수 안전 gate를 요구하는 방식으로 관리자 권한에서 정식 전환한다. 보호 규칙 우회 금지. 새 배포/후검수 순서 및 고위험 차단을 실제 workflow 실행으로 검증한 뒤 전환 완료로 기록한다.

## 사용
게임 코드/등록 변경 후 node tools/permanent-ids.mjs --add(필요시), node tools/build.mjs; 생성된 precache.json 포함 commit. node tools/build.mjs --check로 재확인. PR 결과, 대상 검사, 배포 성공 SHA, 후검수 결과, 실기 한계는 기존 SDK 체크리스트 및 PR에 기록한다. 문서·테스트·워크플로만 변경하고 빌드 입력이 같으면 manifest 재생성 불필요.

## 2026-12-05 통합 재검사
- Stage 9 archive navigation merged (#94); add its actual browser coverage. Concurrent Labyrinth registry entry was missing RECOMMENDED; assign fantasy (presentation recommendation only), preserving all game code and asset IDs.
- Legacy browser test fixes: exit by visible menu button text rather than last-child, visible noble choice or reopen action, verify own skin deletion while allowing inherited fallback. No scroll/geometry assertion weakened. Any remaining Splendor portrait overflow belongs to the per-game UI workstream and was a blocker under the historical full-release gate.

- Targeted Splendor portrait geometry repair: card width budget accounts for three market rows, nobles, bank, action dock and player row; no clipping, no rules/AI changes. Preserve 44px action controls and three original viewport assertions. Geometry diagnostics report actual scroll size and panel bounds. Physical device verification remains separate.

- Duplicate branch push/PR regression runs removed after initial bootstrap; the PR merge-ref workflow was authoritative before merge, main push after merge under the historical policy. This avoids double-running the full suite on each update.

- First measured fix: 390×844 fit, 412×780 exceeded by 19px, 360×740 exceeded by 11px. Add 35px to non-card budget for the second candidate; still require real Chromium results. No hidden overflow or test threshold changes.
