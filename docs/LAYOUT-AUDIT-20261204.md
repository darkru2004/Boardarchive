# LAYOUT ENGINE — 1단계 전수조사
2026-12-04 | Boardarchive main | 등록 목록 blob bf5641040025dd67b17ada4c23dfc2e84a77d818

## 범위 및 판정
등록 35종, 활성 32종, 중단 3종(러브레터, 레지사이드, QOC). 활성 소스 32종 및 src/host.js, src/style.css, index.html을 정적 조사했다. 화면 실행·실기 검증은 하지 않았다. A=모바일 가로 우선 10종, B=선택 지원 11종, C=세로 우선 11종. A/B/C는 디자인 우선순위이지 현재 구현의 합격 판정이 아니다. 기존 wide=true 30종은 폭 제한 해제일 뿐 가로 전용 표시가 아니다.

## 게임별 조사표
| ID | 우선 | 기존 화면 분기/기술 | 공용화 방향 |
|---|---|---|---|
| nothanks | C | 650/700/1100/1200px, grid areas | 상대 좌석/말풍선 안정화 |
| kingdomino | A | PC·classic 그리드, safe-area | 왕국+드래프트; 기존 드롭 좌표 보존 |
| splendor | A | PC 1000x560 이상; 세로 600px | 시장+자원; 카드 개편 이후 |
| regicide-inferno | C | 1000x560 PC 조건, resize/fitHand | 전투+손패 영역 |
| sprawlopolis | B | 599px 세로, 800px 가로 | 확장 도시+목표; 지도 엔진과 연결 |
| friday | B | 높이 650px 분기, safe-area | 전투 작업대 |
| agentdecker | B | 1000x560 PC 조건, fit | 전투 작업대; 기존 UI 유지 우선 |
| maquis | A | 자체 port/land/wide 모드, root 크기 측정 | 뷰포트 및 지도/HUD 배치 참고 |
| exploding-kittens | C | 599/900/1000px, 가로 높이 560px 이하 | 짧은 가로 손패 정책 참고 |
| uno | C | 599/900/1000px, 가로 높이 560px 이하 | 손패 및 세로 회귀 시범 |
| the-game | C | 600/650/1000px, coarse 입력 감지 | 네 더미와 손패, 이미지 캐시 유지 |
| sushigo | B | 650/1000px | 상대 수집 카드 축약 |
| flip7 | C | 390/650/760/1000px | 공개 카드/좌석 |
| skyjo | B | 800px 가로, 인원별 grid areas; 660px 최소 높이 | 좌석 배치 참고, 짧은 가로 높이 수정 |
| lama | C | 600/760/900/1350px, 높이 850px | 손패+좌석 |
| six-nimmt | A | 600/760/900/1000/1600px, 높이 600px | 4개 행+손패 |
| point-salad | C | 600/760/850/1150px, 높이 650px | 시장+점수, 세로 우선 |
| thirteen-clues | B | 520/800px, 개별 fullscreen | 추리표 및 정보 패널, 호스트 FS 통합 |
| sealed | C | 다수 분기, 하단 dock, safe-area, aria-expanded | 접이식 메뉴 참고 |
| project-l | A | 780px 이하 market/work 전환; 781px 이상 높이 기반 보드 | 패널 전환 및 작업대 참고 |
| flash-point | A | 850px 이하 세로 스택, 1250px 이상 확대 | 지도+명령 패널 |
| embalming-girl | C | 600px | 사회형 좌석/손패 |
| onirim | C | 700px | 덱/손패/목표 |
| qwixx | B | 600/900px | 주사위+기록지 |
| patchwork | A | 760px 이하 스택, 1000/1100px 확대 | 작업대 시범 |
| orchard | B | 680/750px, safe-area | 퍼즐 프리셋 공유 |
| grove | B | 680/750px, safe-area | 퍼즐 프리셋 공유 |
| forage | B | 680/750px, safe-area | 퍼즐 프리셋 공유 |
| bohnanza | B | 650/820px | 거래/좌석/콩밭 |
| azul | A | 370/700/1100px | 시장+보드 시범 |
| mint-delivery | A | sandbox iframe, 680/1100px | 별도 iframe 뷰포트 어댑터 |
| ticket-to-ride | A | 900px 모바일, 901x700 PC, 북유럽 세로 지도 | 지도별 추천 방향, 지도+손패 |

## 재사용할 기존 구현
- Maquis: root 실측 기반 port/land/wide 및 지도/명령 패널. 고정 좌표 설계 자체는 범용화하지 않는다.
- Skyjo: 인원수별 좌석 grid areas. 660px 최소 높이는 소형 가로에 이식하지 않는다.
- Project L: 동일 게임 상태에서 market/work 패널 전환. 필수 조작이 사라지지 않도록 계약 정의.
- UNO/Exploding Kittens: orientation:landscape + max-height:560px 대응.
- SEALED: 하단 dock 및 safe-area, aria-expanded. 기존 메뉴/팝업 접근성 보존.
- Host: wide/immersive/전체화면 버튼, activeGameCleanup, ctx의 공용 presentation 정리 경로. 신규 엔진은 opt-in이며 미적용 게임 동작 유지.
- index.html: viewport-fit=cover. style.css: app 기본 600px, wide 해제, immersive gamebar 숨김, safe-area 일부 대응.

## 2단계 인계 및 변경 제한
1. viewport 실사용 크기(호스트 root, safe area, visualViewport 보조), 방향 및 입력 모드 분리. CSS 픽셀 기준; 화면 폭만으로 기기 추정 금지.
2. board/market/hand/opponents/inventory/actions/status/deck/objectives/log/dialogue/overlay 등 영역 계약; 실제 노드는 유지, 불필요한 remount 금지.
3. 프리셋 8종(board/workbench/market/hand/social/puzzle/battle/dice), 필수 영역과 축약 가능 영역 구별. 최소 조작 크기 및 높이 조건, 패널 자체 스크롤 허용.
4. 카드/지도/드래그/캐릭터/UI 테마/FX 내부 로직 재개발 금지. 사이즈 변경 이벤트 및 취소/재계산 계약만 정의.
5. host/guest의 lifecycle 및 cleanup 양쪽 확인. iframe은 별도 어댑터로 취급. 화면 회전/전체화면 상태 유지.
6. 규칙, AI, 게임 ID, 아트 ID, 저장·멀티플레이 변경 금지. 기존 wide/immersive 호환 유지. 아카이브 공용 연동은 총괄과 협의 후.
7. 시범: 패치워크, 플래시 포인트, 아줄, 우노. 이후 A등급 나머지. 실기 및 브라우저 회귀 테스트는 후속 단계.
