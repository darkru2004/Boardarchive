# THEME ENGINE V2 — 5단계 배경·주사위·캐릭터 어댑터

2026-12-04 | 독립 브랜치 | 기준 main 983a2c63123a20bc477773f07afcd2455b39bef1

## 구현 범위
- src/theme-media-adapter.js: 기존 Stage 3 resolver 결과, Stage 4 role adapter와 이미지 pool을 소비한다. 호스트, 게임 코드, 규칙/AI/네트워크/저장/RC1은 수정하지 않는다.
- 배경: 명시적으로 지정한 장식용 배경 노드만 변경. 이미 렌더링된 게임 아트/gradient는 기본 보존. caller가 장식층임을 확인하고 preserveExisting:false를 지정할 때만 교체 가능. 기존 artKey(gameId,group,slot)의 JPEG/PNG/WebP 사용자 이미지 → 명시 로컬 자산 → profile CSS gradient. 원래 CSS 속성/priority 복원, 늦은 이미지 로드 방지, pool 해제. 배경 크기·위치·게임판 좌표 변경 없음.
- 주사위: 기존 createDicePresenter와 DiceCanvas 재사용. 10개 프로필 material/tray 전달. color, ink, result, faceIndex, labels, style, type, size, id, heldIds 및 seed/rollOptions 변경하지 않는다. explicitSurface와 material 및 preserveMaterial로 기존 명시 선택을 보존. OFF/legacy 시 기존 호출과 동일. 정적 보드 SVG 말과 규칙 주사위는 변경하지 않는다. 세션 중 테마 교체는 presenter 재생성 필요(최종 통합에서 활성 roll 종료 후 적용).
- 캐릭터: 기존 ui.avatar 재사용, portrait/초기 문자/플레이어 색/크기와 대사 내용은 기존 소유. 기존 wrapper에 활성/비활성 frame 및 speech/thought role을 전달하고 Stage 4 adapter가 표현. 컴포넌트 개별 OFF, 역할 충돌 거부, 복원/해제. 실제 Shadow DOM은 별도 scope와 CSS, iframe은 해당 문서에서 호출 필요.
- theme-lab-v2/media.html + media.js: 10종 + OFF, 개별 선택, 임시 배경/초상화 파일, 고정 결과 Qwixx 6개 주사위, 활성/생각 전환, 실제 브라우저에서 크기 비교 기능. 신규 이미지 0. 실제 사용자 DB 접근 없음.

## 검증 상태
tests/theme-media-adapter.test.mjs 추가: 전체 프로필의 기존 material/tray 및 실제 core/dice makeStatic 결과, Qwixx/Flash 의미색·원본 불변, OFF/legacy/명시 선택, presenter 위임, 배경 실패/복원/늦은 완료, 역할 전환/충돌/컴포넌트 OFF/해제, portrait 위임. 실행 명령: node tests/theme-media-adapter.test.mjs (저장소 기존 ESM 실행 방식에 따라 --experimental-default-type=module 필요 가능).
현재 커넥터로 소스 및 브랜치 작업 수행. 로컬 컨테이너 GitHub DNS 접근 불가로 실제 저장소 Node 테스트, 브라우저 렌더/실기기/전체 CI/배포는 미실행. 테스트 추가와 통과는 별개이며 통과 수를 주장하지 않는다.

## 후속
5단계 실험실 실제 렌더 확인 및 Node 테스트 실행 후 6단계 THEME LAB 2.0으로 진행. 본체 일괄 이식 보류. 기존 TTR 추천 불일치 및 AUTO 제외 4종은 최종 통합에서만 조율.

## 6단계 후속 실행 확인
2026-12-04 GitHub Actions run 47312740254의 실제 Node 22 ESM 테스트에서 301/301 검사 통과. 3단계 2,068, 4단계 2,365 검사도 재실행 통과. 전체 앱 CI/실기기/생산 통합은 아직 미실행.
