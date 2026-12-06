> **계약 이력:** 현재 활성화와 숫자 정책은 [SDK](SDK-1.0-DEVELOPMENT.md) 및 실제 theme/number 소스 우선. 아래 수치와 단계별 적용 예정은 당시 기록이다.

# THEME ENGINE V2 — 2단계 통합 표준

2026-12-04 | 계약 및 독립 시안 | 생산 게임 적용 전

## 목적
[1단계 조사](https://github.com/darkru2004/Boardarchive/blob/c3fd1f49638778ded32c5d638ef99c8d64eee2dd/docs/THEME-ENGINE-STAGE1-AUDIT.md)를 기반으로 기존 5종 UI와 10종 숫자 테마를 통합한다. 테마는 표현을 선택하고 레이아웃·규칙·상태·좌표·입력·FX 실행은 기존 엔진 소유로 유지한다. 기존 CLASSIC RC1과 사용자 자산을 삭제하지 않는다.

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
