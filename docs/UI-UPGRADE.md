# UI 개선 — 현행 게임별 기준 및 과거 작업 추적

2026-12-06 문서 통합. 최신 [AI-GAME-RULES.md](AI-GAME-RULES.md) 7장, [SDK-1.0-DEVELOPMENT.md](SDK-1.0-DEVELOPMENT.md), 테마 마스터의 현행 선택 정책이 우선. 과거 CLASSIC 자동 적용 대상/제외 목록과 작업 당시 버전·등록 수를 현재 배정으로 재사용하지 않는다. UI는 통일하지 않는다.

## 현행 UI 합격 기준
- Galaxy S25 Ultra 모바일 세로 전체화면의 실제 CSS viewport를 활용. 제목 제거는 중복 게임명만; 모드/지도/사건명·설정/규칙/모달·필수 정보·종료/BGM/연결 복귀는 유지. 기본 문서 스크롤 없음, 필요한 손패/지도/로그는 local scroll/zoom/overlay; essential 조작이 잘릴 경우 예외로 문서 스크롤. 전역 overflow:hidden으로 가리기 금지. 데스크톱/태블릿 및 필요한 가로 화면 별도 검증.
- 말풍선은 transient non-modal overlay, 레이아웃 흐름 밖. 대사 때문에 상대·카드·버튼 위치가 변하지 않는다. 말풍선 전용 빈 칸 금지, 중요한 행동을 가리지 않으며 긴 대사 처리/기록 접근 유지. 더 게임의 협력 요청/발언 금지 같은 전술 정보는 지속 표시한다.
- fullscreen은 document.documentElement, 기존 사용자 gesture/실패 안내 및 종료/재접속/정리 계약 유지. 중복 제어 UI 금지. native 각 게임 layout을 보존·개선; 공용 panel/role은 외곽에 선택 적용하고 카드·타일·드래그 대상·지도에 프레임/패딩 강제 금지. 테마 OFF 및 사용자 role override/legacy 호환은 현행 소스·테마 표준 기준. Shadow DOM 격리와 sandbox iframe 메시지 검증 유지.
- 카드/보드/주사위/지도 비율과 아트, SVG viewBox/좌표/카메라/히트 테스트/drag-snap-rotation, 비공개 정보·규칙·AI·저장·영구 ID·연결을 변경하지 않는다. 게임별 핵심 행동·보드·내 카드 우선, 상대/기록은 필요에 따라 압축/확대. 가독성과 44 CSS px 터치 목표, 실제 조작 가능성 우선. 정적 HUD 숫자는 폰트.
- 모바일 360×800/390×844/412×915/430×932 및 실기 S25 Ultra, 태블릿/PC/FHD/UHD/저높이 화면, 최대 인원/모드/확장/긴 손패·팝업·대사·drag·zoom·재접속/비공개 정보 확인. 정적 diff·자동 대전·모의 DOM·브라우저·실기는 구분하고 확인하지 않은 항목을 합격 처리 금지. 배포는 최신 SDK-RELEASE-GATE 기준.

## 모바일 개편 2026-12-05의 게임별 핵심 기록
- 제목/메뉴 정리(1~2), Flip7/UNO/스플렌더/킹도미노/퀵스(3): 카드·시장·왕국·점수판과 주사위 우선. No Thanks/Skyjo/LAMA/젝스님트/포인트샐러드/스시고/폭발고양이(4): 상대 압축, 주 카드판·내 손패 확대, 선택/팝업 보존.
- 인페르노/프라이데이/오니림/에이전트데커/더 게임(5): 전투·덱·문·미션·네 더미 우선. 프로젝트L/패치워크/아줄/오차드·그로브·포리지/스파로폴리스/쿼클(6): 배치판 우선, 기존 좌표·드래그·카메라 보존.
- 플래시포인트/마키/민트딜리버리/티켓투라이드(7): native 지도·노선·hit geometry 및 expert 조작 보존. 보난자/13클루/차그녀/SEALED/오하나미(8): 협상/수사/공개발언/사건 카드/정원 우선, 숨은 정보 및 잠금 보존. 단계별 정적 검토는 최신 실기 합격이 아니다.

## 과거 CLASSIC 적용의 게임별 안전 계약
- 라마·스카이조·포인트셀러드·젝스님트: 칩·3×4 보드·시장·4×5 행, 숨은 정보와 기존 카드 선택 보존. UNO·폭발고양이·스시고·플립7: 색 선택·NOPE·동시 공개·위험 판단/모드 보존. 노땡스·보난자·차그녀: 숨은 칩/패/역할·협상·발언 및 Shadow DOM 격리.
- 프라이데이·오니림·더 게임: 원본 카드 합성, 확장, 협력 정보 유지. 프로젝트 L·스파로폴리스·오차드 3종: 좌표·카메라·드래그·레시피·주사위 보존. 퀵스·아줄·민트딜리버리: 트레이/모드·타일/슬롯·iframe 보안/지도 보존. 플래시포인트·SEALED·티켓투라이드: 맵·셀·노선·퍼즐·시나리오/보호자 잠금 유지. 인페르노·마키·13클루: 전투·순찰·수사 정보 보존. 과거의 배정/제외 기록은 아래 원문에서 확인하며 신규 강제 정책 아님.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
- 모바일: [MOBILE-UI-RESET-STAGE1](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE1.md) · [MOBILE-UI-RESET-STAGE2](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE2.md) · [MOBILE-UI-RESET-STAGE3](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE3.md) · [MOBILE-UI-RESET-STAGE4](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE4.md) · [MOBILE-UI-RESET-STAGE5](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE5.md) · [MOBILE-UI-RESET-STAGE6](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE6.md) · [MOBILE-UI-RESET-STAGE7](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE7.md) · [MOBILE-UI-RESET-STAGE8](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/MOBILE-UI-RESET-STAGE8.md)
- CLASSIC: [UI-CLASSIC-STAGE4](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE4.md) · [UI-CLASSIC-STAGE5](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE5.md) · [UI-CLASSIC-STAGE6](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE6.md) · [UI-CLASSIC-STAGE7](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE7.md) · [UI-CLASSIC-STAGE8](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE8.md) · [UI-CLASSIC-STAGE9](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE9.md) · [UI-CLASSIC-STAGE10](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE10.md) · [UI-CLASSIC-STAGE11-SELECTED](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/UI-CLASSIC-STAGE11-SELECTED.md)

---

## 역사적 트래커 — Board Archive UI 전면 개선 마스터 트래커
기준일: 2026-12-03 KST. 기준: games/index.json 및 Flash Point v0.9.4 실제 코드.
목표: 활성 28타이틀(기준작 1 + 개선 27)을 각 게임의 테마와 물리 컴포넌트 중심의 디지털 보드게임 UI로 개선. 숨김 3개는 복귀 시 동일 기준. 신규 등록 시 자동으로 작업 대상에 포함한다.
상태: 계획 등록. 기준작도 실제 기기 시각 검수 전에는 최종 합격이 아니다. 아래는 작업 순서 제안이며 현재 품질 점수/검수 결과가 아니다.

## 작업 목록
| 순서 | ID | 게임 | 전용 디자인 방향 | 상태 |
|---|---|---|---|---|
| 기준 | flash-point | 플래시 포인트 | 구조 상황판·물리 조작 타일·캐릭터/AP 패널 | 기준 코드 확인, 실기 미검수 |
| 1 | point-salad | 포인트 샐러드 | 채소 시장 진열대·대형 카드·점수 표 | UI 개편 1차 · 브라우저 검수 대기 |
| 2 | skyjo | 스카이조 | 개인 12카드 보드·덱 중심·라운드 점수판 | UI 개편 1차 · 브라우저 검수 대기 |
| 3 | lama | 라마 | 가족용 카드 테이블·감점 칩·큰 손패 | UI 개편 1차 · 브라우저 검수 대기 |
| 4 | sushigo | 스시고 | 식탁·접시형 카드 묶음·세트 표시 | UI 개편 1차 · 브라우저 검수 대기 |
| 5 | six-nimmt | 젝스님트 | 4열 카드판·소머리 감점 표시 | UI 개편 1차 · 브라우저 검수 대기 |
| 6 | nothanks | 노땡스! | 카지노 펠트·칩과 중앙 카드·연속 카드 묶음 | UI 개편 1차 · 브라우저 검수 대기 |
| 7 | the-game | 더 게임 | 4개 더미·큰 숫자·긴장 연출, 모든 변형 | UI 개편 1차 · 브라우저 검수 대기 |
| 8 | flip7 | 플립 7 | 게임쇼 점수판·위험 및 스톱·AI 반응, 모든 변형 | UI 개편 1차 · 브라우저 검수 대기 |
| 9 | uno | 우노 | 레트로 테이블·손패·색 선택·턴 연출 | UI 개편 1차 · 브라우저 검수 대기 |
| 10 | exploding-kittens | 폭발 고양이 | 코믹 카드 테이블·공격/방어 반응·연출 | UI 개편 1차 · 브라우저 검수 대기 |
| 11 | splendor | 스플렌더 | 보석 상단/시장 3단/귀족·보석칩 | 미착수 |
| 12 | kingdomino | 킹도미노 | 왕국 보드·도미노 진열·왕관 점수 | 미착수 |
| 13 | project-l | 프로젝트 L | 조각 트레이·퍼즐 작업대·드래그 | 미착수 |
| 14 | patchwork | 패치워크 | 천 작업대·시간 트랙·버튼·드래그 | 미착수 |
| 15 | sprawlopolis | 스프롤로폴리스 | 도시 배치판·목표 카드·회전/배치 | 미착수 |
| 16 | friday | 프라이데이 | 생존 테이블·큰 카드·체력/위험 단계 | 미착수 |
| 17 | regicide-inferno | 레지사이드 인페르노 | 보스 전투 테이블·체력/방어·카드 | 미착수 |
| 18 | agentdecker | 에이전트 데커 | 첩보 작전판·위협 트랙·덱 | 미착수 |
| 19 | maquis | 마키 | 저항군 지도·요원 배치·임무 | 미착수 |
| 20 | onirim | 오니림 | 꿈속 미궁·카드열·문 수집·확장 | 미착수 |
| 21 | thirteen-clues | 13클루 | 수사 보드·증거/메모·정보 비공개 유지 | 미착수 |
| 22 | sealed | SEALED | 동화/누아르 별도 테이블·단서 카드·장치 | 미착수 |
| 23 | embalming-girl | 차가운 그녀가 눈을 뜨기 전에 | 인물 표정·심리전·대사 중심 | 미착수 |
| 24 | qwixx | 퀵스 | 종이 점수표·주사위·모든 모드 | 미착수 |
| 25 | orchard | 오차드 | 과수원 카드·주사위 토큰·배치 | 미착수 |
| 26 | grove | 그로브 | 과수원 계열 공통 배치, 고유 규칙 | 미착수 |
| 27 | forage | 포리지 | 숲 채집 테이블·공용 배치, 고유 규칙 | 미착수 |

숨김: loveletter, regicide, qoc (복귀 시 개선, 숨김 상태는 변경 금지).
미등록 개발 중/예정 확인 대상: Bohnanza, Mint Delivery, Unmatched, Ticket to Ride, Five Alive, Level 8, Silver & Gold. 신규 등록 게임에도 동일 기준 적용.

## 공통 요구
- Flash Point의 게임판 중심 정보 위계, 테마 전용 제목/본문/숫자 타이포, 물리 컴포넌트 질감, 상태 트랙, 캐릭터 패널, 조작 상태 구분, 모바일 재배치를 품질 기준으로 삼되 색상·재질·레이아웃을 복제하지 않는다.
- PC FHD 1920x1080 및 1366x768, 모바일 360/390/430px, 태블릿 가로·세로에서 시각 검수. 카드 비율 유지, 카드/판 최대 활용, 가로 넘침·필수 조작 가림 금지. 판/손패의 실제 가독성을 우선. 작은 보조 정보는 접기 가능.
- 모든 게임의 시작 화면, 실제 턴, AI 턴, 라운드/종료, 설정 및 모든 지원 변형 검수. 기존 WiFi 호스트/게스트, 저장·복귀, 20인 AI, FX/SFX 유지. 비공개 데이터 노출 금지.
- 이미지 JSON은 자산 전용, 자산 ID 유지, 없는 자산에도 플레이 가능. 기존 아트 재활용 우선. 신규 아트가 필요한 경우만 별도 주문.
- 엔진/AI/네트워크 변경은 UI 작업 범위에서 제외한다. 발견한 버그는 별도 보고. UI 전용 변경은 각 게임 파일에 국소 적용하고, 공용 CSS 변경은 전 타이틀 회귀 검증 후 적용. 다른 담당방 진행 중인 코드 덮어쓰기 금지.
- 검수 기준: 테마/몰입 20, 레이아웃 20, 컴포넌트 20, 정보/조작 15, 반응형 15, 연출/성능 10. 85/100 이상 + 기준작 대비 시각적 열위 없음 + 규칙/네트워크/저장/자산 미설치 회귀 테스트 통과. 점수는 화면 및 테스트 결과 없이 기입하지 않는다.
- 진행 상태: 미착수 → UI 개편 → 자동 검증 → 실기 검수 → 합격. 각 게임에 커밋, 변경 요약, 검수 화면, 남은 문제 기록.
- 새로 등록되는 게임 및 담당방 개편에는 이 기준을 적용한다. 최종 검수는 총괄 담당.
