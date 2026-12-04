# THEME ENGINE V2 — 본체 선이식 (pilot)

2026-12-04 | latest main f0fb5980076a5534ca34b16b0502601d09510d0c 기준 | 사용자 요청에 따라 FINAL 이전에 연결

## 범위
- 기존 host local/host/guest의 presentation 초기화 뒤 opt-in V2 연결. ctx.theme 의미색 유지, 별도 ctx.design. 선택되지 않은 경우 legacy UI/숫자/폰트 경로 그대로. 종료/재연결에서 기존 dispose 계약 이용.
- 설정 > 디자인 > THEME ENGINE V2 시험 이식. 단일 게임+테마, 기본 OFF, 다음 게임 입장부터 적용. localStorage 별도 key 1개만 명시적으로 변경. 실제 V2 migration, 저장소 다중 키 변경 및 자동 배정은 아직 수행하지 않음.
- V2 paint 전용 CSS: 기존 legacy UI kit 레이아웃과 hitbox/asset border geometry를 유지한다. V2 adapter가 기존 역할을 발견하고 색/재질/장식 처리. 기존 사용자 구형 UI/버튼 상태/공용/게임 이미지가 감지되면 해당 게임 UI·icon·avatar·bubble V2 미적용. 기존 숫자 atlas 및 사용자 font 선택이 있는 경우 기존 테마 pin 유지.
- 기존 캐릭터와 배경 아트 유지. root에 이미 있는 배경 또는 게임 배경 자산이 감지되면 배경 교체하지 않음. 기존 DicePresenter 재사용, ctx.design 있을 때만 재질/기본 트레이 연결. 명시 기존 트레이 및 의미색/눈/결과 보존.
- 기존 UI OFF, retired/AUTO 제외 4종, sandboxed iframe Mint Delivery는 시험 선택 제외. Shadow DOM과 공용 modal scope 연결 추가. iframe 실제 V2는 후속 별도 검수 필요.
- 기존 게임 코드, 규칙, AI, 네트워크, 저장 DB 및 기존 UI kit 소스는 변경하지 않는다. 미선택 게임은 기존 디자인 유지. 새 이미지 0장.

## 검증
독립 stage 3–7 Node 및 LAB Chromium 회귀 + host pilot 계약 + 실제 No Thanks ON/OFF/설정 불변 테스트 추가. CI 결과/실기기와 게임별 렌더, 온라인 guest 실제 연결은 별도 검수. 본체 정식 활성화 및 실제 원자적 migration은 자동 배정/품질 검수 이후 별도 승인. 기존 SW/Pages 배포 manifest는 병합 이후 실제 최신 main에서 갱신 검증 필요.

## 검증 기록
- run 47325198717: Node 5개 테스트 파일 및 LAB Chromium 44/44, 실제 노땡스 host ON/OFF, 설정 불변, 이탈 시 scope 정리 성공. 스크린샷 artifact 15836683705.
- run 47325407937: 기존 tools/build.mjs로 manifest 생성 성공. build 2c22a43414, 161 entries. 병합 전 main 변경 여부 확인. 실제 Pages 배포 및 전체 게임/실기기/온라인 대전은 별도 확인.
