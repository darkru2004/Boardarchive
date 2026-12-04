# THEME ENGINE — 1단계 현황 전수조사 및 개발 기준

2026-12-04 | 현행 main 소스 조사 | 구현·이미지 변경 없음

## 1. 목적 및 결론

UI·폰트·숫자·아이콘·배경·주사위 표현의 결정권을 통합한다. 렌더러 및 게임 규칙을 다시 만드는 프로젝트가 아니다. 10개 독립 이미지 세트 제작을 금지하고, 3개 조형 계열과 10개 색상/재질 프로필을 먼저 코드로 시험한다. 기존 CLASSIC RC1 원본 및 사용자 설정은 보존하고 신규 자산이 필요할 때만 별도 버전으로 제작한다.

## 2. 조사 대상 및 현행 계약

| 영역 | 파일 및 현행 상태 |
|---|---|
| UI 계약 | core/ui-kit.js: 5 ID(classic, casual, modern, tactical, mystic), 24 역할, 24 공용 아이콘. AUTO 31종 CLASSIC, 나머지 4종 OFF. |
| UI 렌더 | src/ui-kit.js, src/ui-kit.css, src/ui-builtins.js: 48개 자산 레코드, 역할 발견 후 지연 로드, Shadow DOM/iframe 전달 지원. |
| 숫자 | src/number-kit.js, src/number-motion.js: 10 ID, 31종 명시 추천, 미지정 classic. 사용자 portraits의 number:<theme>:atlas 키, 5×4 글리프(800×960). hero 아틀라스, 일반 텍스트 폰트 fallback. |
| 글꼴 | core/fonts.js, src/fontkit.js: settings font:<id>, fontPrefs 게임별 body/title. --fk/--fd, --ufk/--ufd. 사용자 선택 우선. |
| 기존 UI 스킨 | src/skin.js: skin:<scope>:<slot>, 사용자 역할별 신규/구형 기록. 현재 일부 이식 게임은 테마 활성 중 구형 프레임 격리, OFF 복원. |
| 게임 색/그림 | games/index.json: accent/table/table2/glyph. src/art.js 및 ctx.art/artAt: 게임별 아트 슬롯. 35종 중 31종에 bg/table 계열 슬롯 선언(대상 31종 중 30종). |
| 주사위 | core/dice.js, src/dice.js, src/dice-presenter.js: 절차적 Canvas 렌더, 재질/트레이. 게임 규칙의 색·면·결과는 별도. |
| 연결 | src/host.js: 호스트/로컬 및 게스트에서 applySkins → applyFonts → createUiKit, createNumberKit, createNumberMotion. 숫자에 UI theme override 전달하지 않음. 기존 ctx.theme 색상 계약은 유지해야 함. |
| 설정 | src/ui-lab.js: 기존 5테마 선택, settings uiKitPrefs {default,games}. 전역 테마/게임별 테마. 새 통합 설정은 별도 버전·마이그레이션 필요. |
| 오프라인 | tools/build.mjs에서 assets/ui 제외는 의도된 부팅 비용 절감. sw.js RC1 최초 사용 후 캐시. precache ttr-ui-092-fa61310에 48개 모두 미포함. 최초 오프라인에서 이미지 미다운로드 시 CSS fallback 필요. 신규 버전 경로 캐시 정책 별도 검토. |

## 3. 전체 게임 소스 조사

아래 숫자는 정적 문자열 출현 횟수(data-ui-role 또는 dataset.uiRole / ctx.numberMotion 및 optional chaining)이며 실제 요소 개수나 적용률이 아니다. ctx.numbers 직접 참조는 이번 패턴 기준 35종 모두 0개. 내부 별칭·동적 생성·실화면은 추가 검증 필요. UI 대상 31종은 모두 역할 표기가 있음. Agent Decker는 역할 표기가 있으나 사용자 지정 AUTO 제외 유지. 숫자와 UI ID가 다른 적용 대상 27종(일치 4종 중 TTR은 숫자 미지정 fallback). 숫자 추천을 기본으로 두고 TTR만 industrial 신규 제안. 스플렌더는 기존 숫자 추천 classic을 유지하는 안. 아래 추천은 아직 적용하지 않음.

| ID | 현 UI AUTO | 현 숫자 | 통합 추천 | UI 표기 | 숫자 motion 표기 | 특수 스코프 |
|---|---|---|---|---:|---:|---|
| nothanks | classic | casino | casino | 30 | 0 | |
| loveletter | off | classic(fallback) | 제외 | 0 | 0 | retired |
| kingdomino | classic | classic | classic | 53 | 0 | |
| splendor | classic | classic | classic | 28 | 0 | |
| regicide | off | classic(fallback) | 제외 | 0 | 0 | retired |
| regicide-inferno | classic | fantasy | fantasy | 21 | 4 | |
| sprawlopolis | classic | industrial | industrial | 30 | 0 | |
| friday | classic | vintage | vintage | 25 | 0 | |
| agentdecker | off | industrial | 제외 | 44 | 0 | |
| maquis | classic | vintage | vintage | 29 | 0 | |
| qoc | off | classic(fallback) | 제외 | 0 | 0 | retired |
| exploding-kittens | classic | casual | casual | 43 | 0 | |
| uno | classic | retro | retro | 38 | 0 | |
| the-game | classic | mystery | mystery | 30 | 0 | |
| sushigo | classic | casual | casual | 32 | 0 | |
| flip7 | classic | casino | casino | 30 | 5 | |
| skyjo | classic | retro | retro | 26 | 0 | |
| lama | classic | casual | casual | 18 | 0 | |
| six-nimmt | classic | casual | casual | 18 | 0 | |
| point-salad | classic | nature | nature | 28 | 0 | |
| thirteen-clues | classic | mystery | mystery | 21 | 0 | |
| sealed | classic | mystery | mystery | 34 | 0 | STORYBOOK/NOIR 아트 보존 |
| project-l | classic | modern | modern | 17 | 0 | |
| flash-point | classic | industrial | industrial | 17 | 5 | |
| embalming-girl | classic | mystery | mystery | 15 | 0 | |
| onirim | classic | fantasy | fantasy | 15 | 0 | |
| qwixx | classic | modern | modern | 14 | 3 | |
| patchwork | classic | classic | classic | 23 | 0 | |
| orchard | classic | nature | nature | 8 | 0 | Shadow |
| grove | classic | nature | nature | 8 | 0 | Shadow |
| forage | classic | nature | nature | 8 | 0 | Shadow |
| bohnanza | classic | nature | nature | 19 | 0 | Shadow |
| azul | classic | modern | modern | 17 | 2 | |
| mint-delivery | classic | industrial | industrial | 17 | 0 | iframe |
| ticket-to-ride | classic | classic(fallback) | industrial(신규 제안) | 20 | 0 | |

추천 31종 합계: classic 3 / casino 2 / retro 2 / casual 4 / mystery 4 / modern 3 / industrial 4 / fantasy 2 / nature 5 / vintage 2. 기존 제외 4종은 AUTO OFF 유지.

## 4. 자산 인벤토리 및 재사용 방침

48개 레코드 = CLASSIC 24 역할 + 공용 아이콘 24. 공용 아이콘은 home/settings/help/sound-on/sound-off/music/wifi/disconnect/undo/restart/expand/collapse/close/check/cancel/next/prev/info/warning/pause/play/eye/log/menu. 전체 재사용 후보(대비 검증 필요).

| 역할군 | 현행 개수 | V2 우선 방침 |
|---|---:|---|
| button-normal/primary/secondary/danger | 4 | 공통 구조, 토큰·CSS/SVG 재질, 상태별 명도/위험 색. |
| panel-screen/standard/modal/player/log | 5 | 3계열 공통 프레임/표면, 역할별 고정 기하 규격. |
| avatar-frame/active/inactive | 3 | 같은 원형 크기, 상태 강조 코드. |
| bubble-speech/thought | 2 | 공통 형태, 말/생각 스타일 변형, 위치는 레이아웃 소유. |
| slot-card/deck/discard | 3 | CSS/SVG, 타일 및 카드 실제 비율과 분리. |
| counter-score/resource/health | 3 | 공용 구조+토큰, 숫자 엔진 표현. |
| decor-divider/corner/badge/bar | 4 | 선택 장식·반복 패턴, 필요 시 마스크 소수. |
| 공용 icon-* | 24 | 기존 사용, 명암/색 대비 검수. |

바이너리 표본 6개를 GitHub에서 base64로 직접 읽어 RIFF/WEBP 헤더 및 크기 확인:
- button-normal: 800×278, 94,016 B
- panel-player: 800×798, 179,342 B
- avatar-frame: 512×512, 70,330 B
- bubble-speech: 800×197, 38,690 B
- counter-score: 800×270, 93,058 B
- icon-home: 256×256, 17,970 B

48개 매니페스트 레코드 확인, 6개 파일 헤더 확인. 전체 48개 픽셀·알파·실제 외관·재색상 품질은 아직 검증하지 않았다. 기존 이미지가 색상과 장식을 한 레이어에 굽고 있을 수 있으므로 일괄 색상 필터를 최종 방식으로 확정하지 않는다.

## 5. 10테마를 만드는 3계열 (제안)

- 장식형: classic/casino/mystery/fantasy/vintage. 소재, 금속/목재, 명암, 장식 강도 차이.
- 미니멀형: modern/industrial. 선, 대비, 모서리·재질의 차이.
- 캐주얼형: casual/retro/nature. 둥근 조형, 그래픽·자연 재질 차이.

조형 규격은 공통으로 유지. 3계열은 렌더 프리셋이지 3×24 이미지 주문이 아니다. 기존 RC1은 원본 비교/복원 용도로 그대로 유지. 2단계에서 코드·기존 이미지로 먼저 10개 프리뷰를 검증한다. 품질 미달 요소만 중립 프레임/장식/재질 마스크 제작(초기 신규 이미지 목표 0, 필요 수량은 시험 후 결정). CLASSIC V2 변경 허용, RC1 덮어쓰기 금지. 신규 그림을 실제로 도입할 때 버전 경로, 캐시, 기존 사용자 이미지 호환을 명시.

## 6. 위험과 통합 규격의 선행 결정

1. ID: 숫자 엔진 실제 키 10개를 canonical 후보로 삼고 nature를 FARM/자연·농장 표시명으로 사용. 기존 UI tactical/mystic은 보존·명시적 호환 매핑 검토(industrial/mystery 후보), 기존 키를 삭제하거나 저장된 사용자 이미지를 덮어쓰지 않음.
2. 우선순위: 사용자 개별 유효 자산 > 게임별 선택 > 전체 선택 > 게임 추천 > 안전 fallback. OFF는 기존 동작 유지. 구형 skin과 신규 역할 프레임은 중복 적용 금지. 구형 기록은 그대로 두고 호환 매핑/선택을 검증.
3. 스타일과 기하 분리: 현재 공용 CSS의 1px fallback→최대 12px 이미지 테두리, position:relative, 공통 padding/60px avatar 등이 게임 배치를 바꿀 수 있음. 역할별 고정 border/padding/size를 레이아웃이 소유, 시각 테두리는 overlay 또는 동일 크기 border-image로 구현. 이미지 로드/테마/대사 전환에서 레이아웃 이동 0을 목표. 사용자 폰트의 줄바꿈·오버플로는 별도 검수.
4. 게임 의미색 금지: 카드 색, 타일 지형, 주사위 면/색, HP/위험 상태, 플레이어 색 등 게임 규칙 표현은 테마가 변경하지 않는다. 게임 루트 전체 filter 금지. 배경/아트 기존 우선, 지도·보드·타일·카드 픽셀 및 hitbox 보존.
5. 통합 resolver는 렌더러와 분리된 순수 코드. 기존 ctx.theme(게임 포인트 색 객체) 계약 보존. 별도 design profile을 공급하고 UI/숫자/폰트/주사위 모듈은 기존 역할 수행. 로컬·호스트·게스트는 동일 정책, 테마는 로컬 사용자 선택이며 게임 상태/네트워크에는 전송하지 않음.
6. Shadow/iframe 스코프 전달, 정리, 이미지 캐시 공유, 실패 fallback. 기존 사용자 이미지/폰트/아틀라스와 설정 백업/복원 테스트. 사용자 저장소의 실제 설치 여부는 미확인.
7. 안전한 배포: 별도 브랜치, main 동시 수정 고려. 기존 게임 코드의 규칙·AI·저장·온라인 호환 변경 금지. 35종 등록/31종 적용/4종 제외 기준 유지. AUTO 추천 전환은 LAB 및 대표 게임 통과 후 별도 이행.

## 7. 다음 단계 산출물과 합격 기준

2단계: THEME ENGINE V2 표준(10 ID, 3계열, 디자인 토큰, 역할/기하 계약, alias 및 설정 마이그레이션, 사용자 자산 우선순위), 10테마 비교 프리뷰용 명세. 신규 이미지 주문은 아직 없음.
3단계: 순수 resolver 및 계약 테스트.
4~5단계: 기존 UI/숫자/폰트/아이콘/배경/주사위 adapter 및 기존 게임 호환.
6~9단계: THEME LAB, 저장 마이그레이션, 자동 배정, 전체 검수.

대표 검증: 노땡스(패널/말풍선/이미지 로드), 프로젝트L(배치·터치), 보난자·오차드(Shadow), 민트딜리버리(iframe), 퀵스(주사위 의미색), 스플렌더(구형 스킨 중복), SEALED(모드별 아트), 인페르노(숫자). 390×844/1280×800/1920×1080/3840×2160, 캐시 미스/오프라인, 사용자 설정 및 OFF, 세션 반복 진입/정리. 전 게임 실화면과 실제 브라우저 성능은 미실행.

## 8. 1단계 완료 범위

35개 등록 게임 소스 및 메타, 48개 자산 매니페스트, 6개 바이너리 표본, 통합 관련 공용 모듈/설정·빌드·캐시 조사 및 전환 제안 문서화. 실제 이미지 품질/사용자 로컬 저장소/브라우저 검증은 남음. 본 단계는 문서만 변경하고 원본 CLASSIC, 게임 코드, 저장 설정, AUTO 정책은 그대로 둔다.
