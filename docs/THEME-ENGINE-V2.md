# THEME MASTER V4 — 통합 재건 (현행 개발 방향)

2026-12-06 사용자 승인. 기존 Legacy/V2/V3를 대체하는 단일 표현 결정권을 설계한다. 아래 V2 기록은 역사적 호환 계약이며 운영 전환 완료 선언이 아니다.

## V4 1단계 계약
- `core/theme-master.js`: 단일 읽기 전용 결정 API, V4 설정 스키마, 기존 V2/V3/Legacy 투영 및 명시 OFF 보존. 이전 저장 키 삭제/자동 쓰기 금지. 기존 사용자 컴포넌트 핀은 명시 해제 전까지 호환 예외로 보존한다.
- 기본 테마 추천은 기존 canonical ID와 자산 키를 유지한다. 하나의 선택으로 모든 비고정 표현 영역을 결정한다. 기존 게임 아트, 레이아웃, 카드 숫자 이미지, 구성품 고유 아트, 저장 데이터, AI, 연결 프로토콜은 변경 금지.
- 정적 HUD 숫자는 폰트, 일시적 delta FX만 공용 숫자 아틀라스 후보. 폰트/아틀라스/배경 자산의 설치 자체를 테마 선택으로 간주하지 않는다.
- 기존 V3 투영/프로필은 호환 의존으로 재사용하고 새 호스트를 중첩하지 않는다. 런타임 전환은 다음 단계에서 host/guest 공통 경로와 자산 resolver·renderer를 함께 검증한 뒤 진행. 현재 단계에는 기존 호스트 호출 및 저장소 변경 없음.
- 검증: tests/theme-master.test.mjs 및 기존 V3·배정·숫자·자산·호환 계약; 실제 기기 및 사이트 품질은 별도. 이후 CLASSIC 실화면, 설정 UI, 공용 배경, 10개 프로필 및 전 게임 전환 후 구형 실행 경로 폐기.

## V4 2~4단계 시험 연결
- 기존 호스트의 호환 렌더러를 단일 경로로 재사용한다. V4 설정 읽기 → V4 결정 → 호환 역할 렌더러로 투영하며 별도 CSS를 중첩하지 않는다. `?themeV4=classic` 또는 `?themeV4=auto`에서 노땡스·스플렌더·패치워크·쿼클·스카이조만 시험 대상으로 삼는다. URL 없이 입장하면 운영 동작을 유지한다. 저장 키 자동 쓰기/이행 없음. 명시 OFF·부분 OFF는 시험하지 않는다.
- 설정에 시험 실행 링크 추가. 기존 폰트 선택·공용 숫자 FX·UI 역할·배경 호환 경로 사용, 카드/게임 파일 수정 없음. 실제 Chromium 화면/점수·설정 불변 테스트와 스크린샷은 CI 검증 대상으로 추가. 별도 실기 디자인 합격 전 기본 전환하지 않는다.
- 기존 렌더러와 핀은 아직 호환 계층으로 유지. V4 단일 설정 편집 및 10종 디자인 완성·전체 전환·구형 코드 폐기는 후속.

## V4 CLASSIC 구성품·공용 배경·설정 시험
- 기존 CLASSIC RC1 및 사용자 자산 우선, 코드형 원목/황동 보조 표현은 미설치 역할에 한정. 레이아웃·카드·버튼 치수 변경 없음.
- 10종 공용 코드 재질 배경 카탈로그 `commonBackground`, 게임 고유 배경과 설치된 기존 아트 우선. 이미지 기반 공용 배경 묶음은 현 main에서 미확인, 별도 이미지 제작/설치 없음. 기존 배경이 없을 때만 호스트 보조 배경을 적용한다.
- 설정 화면에서 명시 저장 시 V4 키만 기록하고 기존 키/자산을 보존. `?themeV4=saved` 시험 진입에서 선택을 읽으며 일반 진입은 기존 운영 경로 유지. 저장·재입장·기존 설정 불변 검사 추가. 아직 전 게임 기본 전환 아님.

## V4 10종 재질·전 게임 배정 감사
- `masterFinish` 단일 프로필에서 10종 패널/버튼 질감, 반경, 테두리 광택을 결정한다. 기존 RC1/사용자 이미지 우선, 게임 규칙·레이아웃·에셋 ID 불변. 재질만으로 10종 독립 신규 그림 세트의 완성으로 간주하지 않는다.
- 최신 게임 등록표 전체를 권장 테마·시험 대상·전환 미검증·보류로 나누어 V4 설정에 표시한다. 기존 추천을 유지하고 명시 선택/OFF는 보존. 추가 시험 대상: 라마, 젝스님트, 스시고, 아줄, 보난자. 오하나미는 실제 입장 시 공용 역할 마크업이 없어 패널 표현이 적용되지 않는 것이 확인되어 전환 미검증으로 유지한다. 게임 코드 변경 없이 시험 대상만 조정했다. 기존 5종과 합계 10종. 실제 게임 호스트에서 10개 프로필과 정적 숫자/기하 및 설정 불변 검사를 수행한다. 기본 경로 자동 전환은 아직 하지 않는다.

## V4 전환 후보 묶음
- 기존 10종 점수/역할 시험에 오하나미 추가. 오하나미는 일반 조작 버튼에만 공용 역할 속성을 부여하고 정원/카드/규칙/AI는 보존한다.
- 공용 역할 마크업이 확인된 20종을 추천 테마 입장 시험에 추가. 게임 시작 화면에 실제 V4 scope/role paint, 기존 설정 불변, 오류 및 종료 정리를 검사한다. 모드·시나리오 선택형은 입장 화면 검사이며 전체 경기 또는 확장 검증이 아니다.
- Flip7 V3 전용 호스트 및 나머지 역할 미정의 게임은 별도 전환. 기본 운영 경로와 네트워크 프로토콜은 변경하지 않는다.

---

# THEME ENGINE V2 — 2단계 통합 표준

2026-12-04 | 계약 및 독립 시안 | 생산 게임 적용 전

## 목적
[1단계 조사](THEME-ENGINE-STAGE1-AUDIT.md)를 기반으로 기존 5종 UI와 10종 숫자 테마를 통합한다. 테마는 표현을 선택하고 레이아웃·규칙·상태·좌표·입력·FX 실행은 기존 엔진 소유로 유지한다. 기존 CLASSIC RC1과 사용자 자산을 삭제하지 않는다.

## 1. 표준 ID / 프로필
실제 코드 정의: core/theme-spec.js. 순수 모듈, 10 canonical ID, 3 조형 계열, 24 역할 기하 기본값, 8 구성요소, 31 게임 추천, 4 AUTO 제외. 아래 표는 향후 적용안이며 현재 생산 AUTO를 변경하지 않는다.

| ID | 계열 | 재질/트레이 | 방향 |
|---|---|---|---|
| classic | ornate | ivory/wood | 전통 보드게임 |
| casino | ornate | resin/felt | 녹색 펠트/금색 |
| retro | playful | resin/wood | 복고 그래픽 |
| casual | playful | resin/felt | 부드러운 밝은 강조 |
| mystery | ornate | stone/leather | 서류/음영 |
| modern | minimal | resin/felt | 간결한 현대 |
| industrial | minimal | metal/felt | 금속/도구 |
| fantasy | ornate | crystal/leather | 마법/장식 |
| nature | playful | wood/wood | 자연·농장 |
| vintage | ornate | ivory/wood | 오래된 목재·종이 |

숫자 atlas의 실제 nature 키를 유지. farm→nature, tactical→industrial, mystic→mystery는 lookup 호환 후보로 정의했다. 기존 UI tactical/mystic 선택 및 사용자 테마 자산은 마이그레이션 승인 전 변환하지 않음. 기존 asset key는 절대 덮어쓰지 않는다.

프로필 palette: bg/surface/edge/text/accent/ink/bubble/bubbleInk/danger/dangerText. 5 텍스트 대비 쌍 최소 4.5:1. font body/display는 OS fallback, number는 기존 atlas ID. dice.material/tray는 기존 렌더 재질 및 트레이 유효 ID만. 카드/타일/주사위 의미색은 변경하지 않는다. family는 외관만 결정.

## 2. 기하 계약
ROLE_GEOMETRY는 24 기존 UI 역할과 1:1. 기본 버튼 44×44 최소, panel 고정 padding/border, avatar 36×36 동일 상태, bubble 동일 padding/border, counter 최소 28 높이. 이 값들은 신규 adapter 기본값으로만 쓰며 이미 확립된 게임 레이아웃은 강제로 덮지 않는다. 슬롯은 원래 카드 비율과 hitbox 유지. 로딩 전후 및 테마/대사/활성 전환의 좌표와 크기를 동일하게 유지한다. 패널 장식은 pointer-events:none overlay 또는 일정 border-width. 텍스트 길이 변경은 스크롤/줄바꿈/예약된 영역으로 처리. 기존 사용자 폰트가 폭을 바꿀 가능성은 별도 검수.

## 3. 결정권 및 저장 계약 (3단계 구현 대상)
THEME_PREF_KEY = themeEnginePrefs, schemaVersion:2. 권장 구조 {schemaVersion:2,default:'auto'|'off'|canonicalId,games:{gameId:'inherit'|'auto'|'off'|canonicalId},components:{all:{component:'inherit'|'off'|canonicalId},games:{gameId:{component:'inherit'|'off'|canonicalId}}}}. 이 구조는 계약 초안이며 2단계에서 저장하지 않는다. 컴포넌트 ui/font/number/icon/background/dice/avatar/bubble; 버튼은 ui 하위 역할. 유효 ID/own-property만 허용. 설정 우선순위: 게임별 컴포넌트 → 게임별 테마 → 전역 컴포넌트 → 전역 테마 → 게임 추천 → 안전 기본값. 명시 OFF는 해당 스코프의 V2 렌더 비활성. 상위 OFF는 명시적 게임/컴포넌트 선택이 없는 하위에 상속. AUTO 제외 4종은 자동 배정하지 않는다. AUTO는 현재 게임 추천, inherit는 상위 선택. 기존 설정을 이행하기 전에는 기존 uiKitPrefs 정책 유지.

자산 우선순위: 활성 표현에서 유효 게임별 사용자 자산 → 유효 전체 사용자 자산 → 해당 테마 사용자 자산(legacy alias 원본 포함, 명시 선택 우선) → 해당 프로필 기본 자산/코드 → 안전 fallback. 폰트 사용자 개별 body/title과 기존 게임 아트 우선. 의미색/게임 아트는 테마에 종속되지 않는다. 기존 구형 스킨은 신규 role과 중복 적용하지 않음. OFF 복원 및 기존 번호 아틀라스 fallback의 정확한 동작은 3~7단계 테스트로 확정. legacy 기록 삭제 금지. 사용자 선택의 provenance 제공 및 백업/복원.

## 4. 호스트와 렌더러 연결
향후 순수 resolver가 로컬 프로필 및 선택 출처를 반환. 기존 ctx.theme 게임 색 객체는 보존하고 별도 ctx.design 후보를 공급한다. host/guest 같은 resolve 정책, 개인 기기의 선택을 네트워크 상태로 공유하지 않는다. ui/number/font/dice/배경 adapter만 연결하고 카드/지도/입력/AI/FX/SFX 로직은 수정하지 않는다. Shadow DOM과 iframe의 scoped 전달 및 dispose 유지. 2단계에서 기존 렌더러·설정·게임 파일 변경 없음.

## 5. 독립 비교 시안
theme-lab-v2/index.html, preview.css, preview.js. 신규 이미지 0장. 10개 전체 비교 또는 선택한 1개 테마를 390/1280/1920/3840 폭으로 확인. 긴 대사 전환, 크기 비교 검증 버튼(4폭×10개). 동일 패널/초상화/점수/말풍선/슬롯/버튼 구조를 쓴다. 시안 숫자는 폰트이며 실제 숫자 atlas, 실제 캐릭터 및 주사위 렌더는 연결하지 않았음. 24개 역할 전부의 완성 렌더가 아닌 대표 역할 시안. 기존 CLASSIC RC1과 동일한 화질 보증 없음. 3계열 CSS로 먼저 평가하고 부족할 경우에만 신규 중립 마스크/장식 제작. 현재 신규 이미지 발주 없음.

## 6. 검증
정적/순수 JS 계약 검사 216/216 통과: 10개 ID, 기존 숫자 ID 및 UI 24역할 일치, 35 등록 게임, AUTO 31/제외 4 및 기존 추천 유지(TTR 신규 제안), alias, 잘못된 ID, CSS 변수, 50개 텍스트 대비 쌍. 최소 대비 6.46:1(평면 토큰 기준, 실제 장식/이미지·폰트 대비 아님). preview.js 구문 검사 통과. 독립 페이지 브라우저에서 크기 검사 실행 가능하나 현재 실제 브라우저/기기 검수 미실행. 전체 앱 통합, 기존 사용자 저장소 및 실제 CLASSIC 픽셀 품질 검수는 후속. precache 및 기존 앱 링크 변경 없음; Pages 배포 미검증.

## 7. 다음 단계
3단계 순수 resolver + 설정 우선순위/호환성 테스트. 생산 렌더 적용 전에 테마 OFF, legacy alias, 사용자 자산, 잘못된 입력, 모든 게임 추천, 상태 불변을 확인. 이후 4~9단계 adapter, LAB, 설정 이행, AUTO, 전 게임 실화면 검수. 각 단계 별도 브랜치.
