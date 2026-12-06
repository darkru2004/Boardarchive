# SDK 자동 검수·배포 — 8단계
2026-12-05 · 기존 dynamic Pages 배포는 main 반영 즉시 실행되므로 새 CI만 추가해서 기존 배포를 차단할 수 없다.

## 사용자 확정: 수정·병합·이식의 완료 조건 (2026-12-06)
[공통 완료 기준](AI-GAME-RULES.md)이 모든 작업에 적용된다. 수정·적용·개선·반영·병합·이식 요청은 코드 변경부터 실제 운영 Pages 사이트 배포 성공 확인까지 포함한다. 중간 검사·병합 상태를 최종 완료로 보고하지 말고, 배포가 실패하면 허용된 범위에서 원인을 해결하여 재검사·재배포한다. 최종 성공 보고에는 병합 커밋 및 해당 배포 성공 기록을 남긴다. 실제 사이트 직접 검증 여부는 별도 구분한다. 권한 또는 실행 환경의 실제 한계는 사실대로 밝히고 보호 규칙은 우회하지 않는다.

## 자동 검사
[SDK release](../.github/workflows/sdk-release.yml)는 main 대상 PR, main push 및 수동 실행에서 동작한다. PR은 기본 merge ref로 검사하고 base SHA를 사용한다.
- intake: precache 목록 및 실제 파일 SHA-1 기반 build 지문 비교(자동 고쳐서 통과시키지 않음), 모든 등록 게임의 경로·ID·compat·테마, 신규 활성/재활성 게임 전용 테스트 존재와 실제 200판/인원 계약, 영구 ID 및 자산 검사.
- native: 기존 모든 *.test.mjs 및 *.rules.mjs. 기존 독립 엔진은 기존 dedicated tests와 core 계약의 예외를 유지한다. 새 독립 엔진 예외는 별도 승인과 검사 필요.
- browser: 기존 10개 격리 shard와 공유 FX/주사위 SDK 검사. 모든 그룹이 성공해야 고정 체크 이름 SDK release gate 성공. 취소·실패·건너뜀은 성공 처리하지 않는다.
- production Worker live WSS 검사는 별도 연결 workflow/수동 실행으로 유지한다. 모든 PR에서 실제 방을 만들지는 않는다.
- 배포용 artifact는 main의 검증된 커밋에서 다시 manifest 검증 후 tracked static site만 준비. 테스트/도구/문서/워크플로 제외, on-demand UI assets 포함. PR과 실험 브랜치는 배포 권한 없음.

## 관리자 활성화 (별도 설정, 미설정 상태에서는 기존 branch Pages 배포 유지)
1. 저장소 Settings > Pages > Build and deployment > Source를 GitHub Actions로 변경한다. 기존 Deploy from a branch는 사용 중지되어야 한다.
2. Settings > Secrets and variables > Actions > Variables에서 repository variable BA_PAGES_GATED=true를 등록한다.
3. Settings > Rules 또는 Branches에서 main에 PR 및 required status check "SDK release gate"를 요구한다. 최신 base 검증 요구, 승인되지 않은 bypass/direct push 방지, 관리자가 사용 중인 정책과 충돌하지 않는지 확인한다.
4. Actions > SDK release > Run workflow(main)로 첫 검사와 실제 Pages 배포를 확인하고, 실패 시 기존 사이트가 유지되는지 확인한다.
5. 설정을 검증하기 전에는 "배포 강제 차단 완료"라고 보고하지 않는다. 자동 검사 실패 시 PR 병합 금지 운영 원칙은 즉시 적용한다.

## 사용
게임 코드/등록 변경 후 node tools/permanent-ids.mjs --add(필요시), node tools/build.mjs; 생성된 precache.json 포함 commit. node tools/build.mjs --check로 재확인. PR 결과, 신규 게임 테스트, 실기 한계는 SDK 체크리스트에 기록.
구조적인 검사와 자동 대전은 원작 규칙 정확성, 실기 UI, 전체 확장 모드나 실제 다중 기기 연결의 완전 인증이 아니다. UI/연결 전문가의 개별 회귀 검사는 유지한다.

## 2026-12-05 통합 재검사
- Stage 9 archive navigation merged (#94); add its actual browser coverage. Concurrent Labyrinth registry entry was missing RECOMMENDED; assign fantasy (presentation recommendation only), preserving all game code and asset IDs.
- Legacy browser test fixes: exit by visible menu button text rather than last-child, visible noble choice or reopen action, verify own skin deletion while allowing inherited fallback. No scroll/geometry assertion weakened. Any remaining Splendor portrait overflow belongs to the per-game UI workstream and blocks full release gate until resolved.

- Targeted Splendor portrait geometry repair: card width budget accounts for three market rows, nobles, bank, action dock and player row; no clipping, no rules/AI changes. Preserve 44px action controls and three original viewport assertions. Geometry diagnostics report actual scroll size and panel bounds. Physical device verification remains separate.

- Duplicate branch push/PR regression runs removed after initial bootstrap; the PR merge-ref workflow is authoritative before merge, main push after merge. This avoids double-running the full suite on each update.

- First measured fix: 390×844 fit, 412×780 exceeded by 19px, 360×740 exceeded by 11px. Add 35px to non-card budget for the second candidate; still require real Chromium results. No hidden overflow or test threshold changes.
