# Board Archive UI KIT — PART 1 audit & contract v1.0
2026-12-03 KST. 조사 대상: main, 최초 조회 tree 2829957159f5debc4d34862976d5cde9bc67aeab. 동시 개발 중이므로 파일 조회는 main의 순차 스냅샷이며 원자적 고정 커밋 검수는 아니다.
상태: 정적 소스 조사 및 PART 2 구현 기준 확정. 런타임·실기·시각 합격 판정 아님. 본 문서는 실행 코드/게임 규칙을 변경하지 않는다.

## 1. 실제 등록 상태
games/index.json: 활성 28, retired 3, 활성 net 등록 14 (실제 접속 검증 아님). 등록 엔트리 31개가 참조하는 모듈 31개 조사. nothanks는 nothanks-revival.js, six-nimmt는 6-nimmt.js. 미참조 구버전 nothanks.js는 이 조사 범위 제외.
모듈 31개 전부 로컬 CSS와 ctx.fx 사용 흔적 확인. data-skin 리터럴 15개 모듈(활성 14, 숨김 1), 미검출 16개(활성 14, 숨김 2). 정적 검색이므로 동적 부착, CSS 우선순위, 실제 렌더링/완전성은 별도 확인한다.

| ID | 기존 data-skin 리터럴 종류 | 제안 테마 | 게임 고유 영역(공용 프레임으로 대체 금지) |
|---|---|---|---|
| nothanks | panel/card/button | modern (카지노 색 오버라이드) | 칩·카드·연속 묶음 |
| kingdomino | 없음 | classic | 도미노·왕국·왕관 |
| splendor | panel/card/button | classic | 보석·시장·귀족 |
| regicide-inferno | panel/card/button/bar | tactical | 보스 카드·전투 규칙 |
| sprawlopolis | 없음 | modern | 도로·도시 배치판 |
| friday | 없음 | classic | 생존 카드·체력 토큰 |
| agentdecker | panel/card/button/bar | tactical | 임무·카드열 |
| maquis | panel | tactical | 지도·요원·임무 |
| exploding-kittens | panel/card/button | casual | 카드 효과·반응 창 |
| uno | panel/button | casual | 카드·색 선택 |
| the-game | card/button | modern | 네 더미·변형 |
| sushigo | panel/card/bar | casual | 카드 세트·접시 |
| flip7 | panel/card/button | modern | 숫자 카드·위험 상태 |
| skyjo | panel/card | casual | 개인 카드판 |
| lama | 없음 | casual | 카드·감점 칩 |
| six-nimmt | 없음 | casual | 4열·소머리 |
| point-salad | panel/card | casual | 채소 시장·점수 규칙 |
| thirteen-clues | panel/card | mystic | 비밀 단서·메모 |
| sealed | panel/card | mystic (동화 classic/누아르 mystic 선택) | 케이스·장치·단서 |
| project-l | 없음 | modern | 퍼즐 조각·보드 |
| flash-point | 없음 | tactical | 맵·화재·AP·미니어처 |
| embalming-girl | 없음 | mystic | 인물·심리전·비밀 상태 |
| onirim | 없음 | mystic | 문·꿈 카드·확장 |
| qwixx | 없음 | modern | 점수표·주사위 |
| patchwork | 없음 | classic | 천 조각·시간 트랙 |
| orchard | 없음 | classic | 카드 겹침·주사위 |
| grove | 없음 | classic | 카드 겹침·주사위 |
| forage | 없음 | classic | 카드 겹침·토큰 |
| loveletter (retired) | 없음 | mystic | 카드·추리 |
| regicide (retired) | 없음 | tactical | 전투 카드 |
| qoc (retired) | panel/card/button | classic | 퀘스트 카드 |

## 2. 기존 구조와 결정
- src/skin.js: SKIN_SLOTS 7개(screen,panel,button,button-down,button-off,card,bar), CSS border-image 9-slice, scope game > all, portraits의 skin:<scope>:<slot> 레코드(dataUrl,slice,d,bg,trimmed). 직접 업로드 긴 변 800px 제한, 자동 알파 트림. screen은 host 루트에 자동 지정, 나머지는 게임 opt-in 태그 필요.
- src/style.css: 기존 data-skin 선택자와 카드/바 ::after. 가상 요소 충돌 및 border에 따른 레이아웃 변화 검증 필요. 무차별 button/div 전역 선택자 금지.
- src/host.js: 로컬/호스트와 게스트 모두 applySkins, applyFonts 후 mod.mount 호출. 공용 UI 연결점으로 활용. 기존 ctx.theme는 게임 색상 메타, ctx.kit/ctx.fx/ctx.art/ctx.artAt/ctx.avatar/ctx.dialogue 등 유지.
- src/ui.js: h, avatar, modal, toast, ornament, dieSvg 등 재사용. modal은 document.body에 붙으므로 루트 테마가 자동 상속되지 않음: 새 UI는 명시적 scope 전달. 기존 호출 호환.
- src/fontkit.js: 사용자 폰트 및 --fk/--fd/--ufk/--ufd 재사용. 새 폰트 엔진 불필요.
- core/assets.js: boardarchive-assets schema 1, gameId all의 images에 공용 키 보관 가능, 게임 파일 images는 game:<id>만 허용. 새 UI 이미지도 기존 공용 형식을 이용하되 명시 검증 추가. 기존 art:<game>:<group>:<nn> 변경 금지.
- src/app.js loadPortraits/loadSkins, 기존 설정/백업/가져오기와 연동. 사용자 스킨 손실 금지.
- src/netui.js는 별도 접속 UI; 테마 범위 명시 필요. 엔진/네트워크 프로토콜 변경 금지.
- tools/build.mjs가 precache 생성. PART 2에서 런타임 파일 추가 시 재생성; 이번 docs 파일은 캐시 제외.
- 결론: shared/ 별도 스킨 엔진을 만들지 않는다. src/skin.js와 src/ui.js 확장, 필요시 src/ui-kit.js, src/ui-kit.css, data/ui-kit.json(코드측 규격/매핑)을 추가. 실제 파일 분리는 PART 2에서 검증.

## 3. 신규 고정 논리 ID (테마당 24개)
아래 ID를 5개 테마에서 공통 사용. 테마별 그래픽만 바꾸며 게임의 기존 자산 ID는 유지한다.

| ID | 용도 | 제작 타입 |
|---|---|---|
| button-normal | 일반 행동 | 9-slice fill |
| button-primary | 주요 행동/턴 종료 | 9-slice fill |
| button-secondary | 보조/취소 | 9-slice fill |
| button-danger | 위험/파괴 | 9-slice fill |
| panel-screen | 선택적 외곽 장식 | 9-slice hollow |
| panel-standard | 정보 패널 | 9-slice fill |
| panel-modal | 팝업 프레임 | 9-slice fill |
| panel-player | 플레이어 정보 | 9-slice fill |
| panel-log | 로그/설명 | 9-slice fill |
| avatar-frame | 기본 초상화 틀 | square overlay |
| avatar-active | 현재 턴 초상화 틀 | square overlay |
| avatar-inactive | 대기 초상화 틀 | square overlay |
| bubble-speech | 일반 대사 | 9-slice fill |
| bubble-thought | 생각/독백 | 9-slice fill |
| slot-card | 카드 거치 슬롯 | 5:7 hollow overlay |
| slot-deck | 덱 거치 슬롯 | 5:7 hollow overlay |
| slot-discard | 버림 거치 슬롯 | 5:7 hollow overlay |
| counter-score | 점수 표시기 | 9-slice fill |
| counter-resource | 자원 표시기 | 9-slice fill |
| counter-health | 체력/수치 표시기 | 9-slice fill |
| decor-divider | 구분선 | repeat-x or contain |
| decor-corner | 모서리 장식 | contain |
| decor-badge | 상태 표시 베이스 | contain |
| decor-bar | 게이지 외곽 | 9-slice hollow |

공통 아이콘 24개: icon-home, icon-settings, icon-help, icon-sound-on, icon-sound-off, icon-music, icon-wifi, icon-disconnect, icon-undo, icon-restart, icon-expand, icon-collapse, icon-close, icon-check, icon-cancel, icon-next, icon-prev, icon-info, icon-warning, icon-pause, icon-play, icon-eye, icon-log, icon-menu.
총 24×5+24=144개 논리 자산(기존 계획의 유지). 게임 규칙 아이콘/카드 그림/보드/주사위 눈/토큰은 별도. 주사위 트레이·토큰 트레이는 게임별 비율과 조작 충돌 때문에 1차 공용 이미지 144개에는 제외, 공용 레이아웃으로 먼저 지원하고 후속 자산 ID 추가 시 별도 승인.

## 4. 렌더링 및 이미지 규격
- theme IDs: classic, casual, modern, tactical, mystic. 사용자/게임별 override 지원. 권장 테마는 표의 제안이며 자동 활성화 금지. 기존 스킨 그대로 유지 후 게임별 opt-in.
- 저장 키: skin:theme-classic:button-primary 등, 공용 아이콘 skin:ui-common:icon-home 등. legacy skin:<game>:<slot>/skin:all:<slot> 보존. gameId all의 boardarchive-assets images로 설치. 논리 ID·scope 허용 목록 검사. JSON에는 실행 코드·외부 URL·HTML 금지. assetsVersion 등 기존 필드 규격에 맞춤. 새 ID는 런타임 지원 전 설치하지 않는다.
- 선택 순서: 게임 사용자 명시 override > 공용 사용자 명시 override(호환 generic 슬롯) > 선택 테마 role 자산 > 기본 CSS. legacy generic 매핑 screen→panel-screen, panel→panel-standard, button→button-normal, bar→decor-bar. legacy card는 실제 카드 테두리이므로 slot-card로 변환 금지; 기존 적용 별도 유지. 상태 down/off는 동일한 버튼 이미지 계열일 때만 사용, 없으면 CSS. 테마 역할별 자산 누락 시 CSS/동일 역할 호환 기본값, 잘못된 임의 이미지 대체 금지.
- 9-slice 원본 제작: 버튼 1024×512(2:1), 패널 1024×1024, 초상화 512×512, 슬롯 500×700, 카운터 768×384, 아이콘 256×256. 장식은 용도별 비율, sprite sheet는 분리 후 개별 파일 검수. 제작 해상도와 배포 해상도 분리: 런타임 긴 변 <=800px 기본, 아이콘 128~256px; 필요 시 실제 기기 검증 후 예외. 9-slice는 축별 안전 여백 확보, 후처리 후 실제 픽셀 기준 sliceTop/Right/Bottom/Left 또는 기존 %로 변환. 알파 트림으로 경계가 변하면 slice 재계산. 테두리 안쪽 글자/숫자/심볼 없음, 중앙 채움과 투명 중앙 타입 분리.
- 상태: hover/focus-visible/pressed/disabled/selected는 CSS, 버튼 hit box 44×44 CSS px 권장; disabled는 실제 disabled/aria-disabled 계약, 키보드와 터치 지원. 배경 대비 일반 글자 4.5:1, 큰 글자 3:1 목표. 포커스와 선택은 색상만으로 전달하지 않음.
- 게임별 CSS/카드 비율/정보 구조 유지. 실제 카드에 슬롯 이미지 중복 적용 금지. 외곽 패널은 레이아웃을 밀지 않는 오버레이 우선, 장식 pointer-events:none. 모바일에서는 테두리 두께와 간격 축소; 스킨을 켜도 플레이 영역의 의미/입력/개인 정보 불변.
- 이미지 미설치/일부 누락/오류 시 CSS fallback. 테마별 필요한 이미지 lazy-load/캐싱, 실제 이미지 크기 제한 및 메모리 측정. 5개 테마 전체 선로딩 금지.

## 5. PART 2 인수인계 및 통과 조건
1. 기존 스킨과 공존하는 opt-in 테마 resolver 및 role 렌더러. 기존 사용자 설정/JSON/백업 유지. 기존 스킨과 테마 자산 선택/부분 누락 테스트.
2. 공용 컴포넌트: 버튼, 패널, avatar overlay, 말풍선, 슬롯, 카운터, 장식, 아이콘, 모달 및 로그. 기존 DOM 이벤트/게임 상태 수정하지 않고 적용.
3. 로컬/호스트/게스트 mount 전에 동일 scope 적용. body modal 및 WiFi 패널은 명시 scope, cleanup. 게임 간 테마 누출 금지. FX/SFX 이벤트 중복 방지.
4. UI lab에서 전체 role, 상태, 크기, 5테마, missing assets, 사용자 override, keyboard, reduced motion 검증. 아트 전에는 CSS/테스트용 임시 도형 사용.
5. 파일럿: 킹도미노(타일), 패치워크(퍼즐/드래그), 스플렌더(카드·자원·멀티, 기존 skin 연동). 보난자는 아직 미등록이므로 등록 후 추가 파일럿(협상/대사). 플래시포인트는 시각 품질 기준이자 tactical 테스트 대상.
6. 1920×1080, 1366×768, 360/390/430px 및 태블릿 가로/세로 검증. 기존 tests/assets.test.mjs, tests/core.test.mjs, 관련 게임 및 net 테스트와 브라우저 테스트. 실제 시각 검수 전 합격 처리 금지. docs/UI-UPGRADE.md 기준(85/100 및 회귀 통과)과 연계.
7. 기존 게임 엔진/AI/저장/네트워크/ID/retired 상태 변경 금지. 새 API/테마 선택은 기존 코드 변경 없이 동작하도록 fallback. 변경 파일 및 테스트 결과 기록.

PART 1 제한: 전체 모듈 정적 검사 완료, 브라우저 실행 및 사용자 설치 자산/실기 상태 확인 불가. 신규 ID/테마 매핑은 이번 설계 결정이며 PART 2 호환 검증 후 아트 주문 전에 고정한다.

## 6. 기준작 보강 (사용자 실사용 피드백)
- Agent Decker를 이미지 기반 공용 UI의 최우선 레퍼런스 및 PART 2 첫 호환성 파일럿으로 추가한다. 사용자가 실제 적용된 버튼/테두리의 품질 차이를 확인했다.
- 정적 소스 기준 data-skin 선언은 Agent Decker에서 panel 22, button 21, card 5, bar 1 (총 49개), Flash Point에서 0개. 선언 수는 실제 렌더링 수나 시각 품질 점수가 아니다.
- Agent Decker의 기존 스킨, 게임별 테두리 두께, 경보 게이지, 팝업, 버튼 상태를 보존하고 새 UI KIT 전환 전후를 비교한다. 사용자 설치 이미지 자체는 저장소에 없을 수 있으므로 실기 또는 기존 JSON으로 확인한다. 기존 자산 우선 재활용, 불필요한 재제작 금지.
- Flash Point는 레이아웃/정보 위계 기준으로 유지한다. Agent Decker는 이미지 프레임/버튼/재질/합성 기준, 두 게임을 상호 보완 기준으로 삼는다.
- PART 2 호환성 파일럿 Agent Decker → PART 3 CLASSIC 아트 제작 → PART 4 킹도미노/패치워크/스플렌더는 유지. TACTICAL 신규 아트 제작 때 Agent Decker/Flash Point 비교 검수.

## 7. PART 2 구현 및 품질 상향
- 에이전트 데커는 최소 합격 기준, 최종 목표는 명확한 상위 품질. 신규 아트는 기존 에이전트 데커 복제가 아닌 5개 독자 테마. 아트 25, 통일성 20, 재질 15, 조화 15, 가독성/조작 15, 반응 10: 90/100 이상 + 비교 우위 + 회귀 통과. 실제 아트/실기 검수 이전에 점수 부여 금지.
- 기본 비활성(opt-in): 설정 > 꾸미기 > UI LAB에서 공용/게임별 선택 저장. 미설치시 임시 CSS, 기존 UI 유지(off) 선택 가능. 신규 게임 ctx.ui 제공. Agent Decker는 기존 data-skin과 이벤트 그대로 유지하고 data-ui-role만 추가.
- 신규 파일 core/ui-kit.js, src/ui-kit.js, src/ui-kit.css, src/ui-lab.js, tests/ui-kit.test.mjs. 기존 src/skin.js는 신규 자산 자동 트림 제외. 자산 JSON은 기존 gameId all 사용. skin:theme-<theme>:<role>, skin:ui-common:<icon>, skin:<game/all>:<role>. 9-slice metadata slices:[top,right,bottom,left] 단위 %, d CSS px. PNG/WebP, 입력 길이 상한 4MiB 문자열. legacy key 및 실제 카드 스킨 보존. 사용자 선택은 기기 설정, 기존 백업 정책 유지.
- UI LAB에서 48종 역할/아이콘, 6개 가상 폭, 5개 테마, 사용자 오버라이드 전후, 버튼 상태, 모달 및 이미지 디코딩 검사. 실제 이미지 설치와 이미지 품질 검수는 PART 3 이후. UI LAB의 임시 CSS는 최종 아트가 아니다.
- 게임 UI 및 WiFi 접속 창 scope 분리, 네트워크 로직 미변경. 초기 테마는 자동 적용하지 않음. 기존 게임들의 역할 태그 마이그레이션은 PART 4/8, 전체 브라우저/실기 회귀는 PART 5. 
