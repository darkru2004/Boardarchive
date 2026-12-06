# SDK stage 5 — rendering budget
2026-12-05. Focused source review: dice/presenter, FX/SFX, card hand/kit, board drag, network rendering, layout viewport, number motion, tokens, host/app lifecycle. Most already have explicit cleanup and frame batching; no blanket rewrite. Changes target verified structural hotspots, not measured device bottlenecks.
- Dice simulation still advances on every animation callback; presentation draws at ~60 Hz maximum, always drawing the final state. Same-key presenter updates no longer redraw while a roll is running or reinsert an already positioned wrapper.
- Canvas FX and WebGL limit backing pixels to approximately 2M on coarse-pointer screens (DPR <=1.5) and 4M elsewhere. 2D particle queue per surface retains newest 1024; shared glow-sprite cache retains at most 96 entries. These defaults are engineering choices, not measured S25 results. Extreme particle floods lose oldest cosmetic effects only.
- Disposing the last active 2D FX surface cancels the shared pending animation callback without cancelling another owner's active effects.
- No changes to game logic, AI, protocol, asset IDs, game layout, or user sound options. Map/card/token/drag behavior unchanged; their performance has not been physically benchmarked.
- Test synthetic 120Hz rendering, authoritative dice faces, bounded pixels, scoped cleanup, existing unit/browser contracts. Real device FPS, long-session heap profile and broad game-by-game measurements remain separate.

## OPERATION LIGHTWEIGHT 7~9차 — 100게임 및 장기 성능 기준 (2026-12-06)
- 실제 Chromium 카탈로그 100개 항목(가상 등록은 메모리 내에서만), 검색·초기화·갤러리/목록 및 가로 넘침 검사. 100개 가상 게임/2,000개 게임 아트 슬롯 + 기존 2개 슬롯, 전체 100개 범위 2회 순환(200회), 동시 상주 20개/홈 0개 계약. 이는 가상 카탈로그/상주 테스트이지 실게임 100개 완주·실기 힙 시험이 아니다.
- 고정 측정값을 저장하는 대신 배포 manifest를 매번 실제 파일 크기로 측정한다. 압축 전 바이트 기준, 임시 다운로드·개인 IndexedDB·브라우저 힙·외부 폰트는 제외한다.
- 초기 엔지니어링 예산(1 MiB=1,048,576 bytes): 게임 디렉터리를 제외한 precache 3 MiB, games/ 전체 1 MiB + 등록 1종당 128 KiB, registry 64 KiB + 등록 1종당 8 KiB, 최대 개별 게임 파일 512 KiB(registry 제외), 주문형 assets/ui 전체 4 MiB. 등록 수는 활성/보관 ID 중복 제외. 예산은 100개를 상한으로 제한하지 않는다. 실제 사용자 기기 수치가 아닌 여유 있는 정적 배포 기준이다.
- `node --test tests/performance-budget.test.mjs`는 모든 PR/main의 기존 release intake에서 빠르게 실행한다. 기존 전체 회귀는 배포 뒤 유지한다. 초과하면 먼저 공용 중복/불필요한 정적 파일을 조사하고, 불가피한 예외나 기준 변경은 사용자/총괄 승인과 기존 문서의 근거를 남긴다. 아트·게임 데이터를 임의 제거하거나 검사를 완화하지 않는다.
- 기존 `node tools/performance-asset-audit.mjs`로 미디어 해시/용량 조사. 렌더 60Hz/픽셀 예산, 아트 cold index, FX/소리/주사위 수명, 캐시 6개 동시 다운로드 계약을 유지한다. 성능 실패는 담당 마스터에게 정확한 SHA·지표·재현 시나리오와 함께 넘긴다.
- 실기 S25 Ultra에서 냉/온 시작, 대표 카드·지도·주사위·FX 게임의 FPS·발열·배터리·장시간 메모리를 별도 측정한다. 임시 Chromium 실행시간은 참고 지표이며 실기 SLA로 사용하지 않는다.
