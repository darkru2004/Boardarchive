# THEME ENGINE V2 — 3단계 결정 엔진

2026-12-04 | 순수 결정 계층 구현 | 생산 적용 전

[2단계 계약](THEME-ENGINE-V2.md)의 core/theme-spec.js를 사용한다. core/theme-engine.js는 DOM, 저장 쓰기, 게임 상태, RNG, 네트워크 및 렌더 의존성이 없다. 기존 생산 모듈과 앱 설정은 수정하지 않는다.

## API
- defaultThemePrefs(): 신규 V2 설정의 빈 기본값. 자동으로 저장하지 않는다.
- normalizeThemePrefs(raw): schemaVersion 2만 수용. 유효 게임 키, 테마, 컴포넌트만 새 객체로 정규화. 기존 alias 원문은 보존. missing/old/future/invalid schema는 null.
- setThemePreference(raw,{gameId:'all' 또는 ID,component:null 또는 8종,value}): 불변 설정 업데이트. schemaVersion 2 필요. 새 선택은 canonical ID로 기록; 상관없는 기존 alias 보존. inherit는 해당 override 제거.
- resolveDesign(raw,gameId,{legacyPrefs}): 동결된 결과 및 선택 출처. mode legacy 또는 v2. legacy일 때 V2 모든 구성요소 비활성, 현행 uiKitPrefs 결과만 진단용으로 반환. 실제 legacy 동작은 기존 렌더러에 위임.
- profileFor(design,component): 활성 프로필 혹은 null.
- componentForRole(role): 기존 24 역할은 ui/avatar/bubble, 공용 24 아이콘은 icon.
- resolveRoleAsset(design,role,{records,builtins,legacyOverrides:false}): 단일 이미지 소유자 선택 또는 procedural/off/legacy/none. 기록은 기존 Map 키 사용. 사용자 신규 role > 해당 스코프의 구형 slot(명시 opt-in일 때만) > 전체 동일 순서 > 선택 테마 기록 > canonical/alias 기록 > 내장 > 코드 fallback. explicit legacy alias의 기존 이미지 우선, canonical 직접 선택 시 canonical 이미지 우선. 기존 공용 icon key 유지. 내장 URL은 신뢰된 로컬 UI manifest 경로만 허용. 신규 role 키 저장·구형 키 복제 없음.
- resolveNumberAsset(design,records): number:<canonical>:atlas 사용자 레코드 또는 텍스트 fallback. 실제 픽셀/크기/디코딩 검증은 기존 number-kit adapter에서 수행.

## 결정 규칙 확정
게임별 컴포넌트 > 게임별 테마 > 전역 컴포넌트 > 전역 테마. AUTO는 해당 게임 추천을 직접 선택하고 상위 지정값을 우회. inherit는 override 미지정과 동일. OFF는 해당 컴포넌트 V2 비활성, 더 구체적인 명시 선택은 우선. defaultThemePrefs의 AUTO 31종 배정, 4종 기존 제외 및 미등록 게임은 자동 활성하지 않는다. 유효한 미래 게임 ID의 명시 선택은 허용한다. 잘못된 ID는 모든 V2 구성요소 비활성. 잘못된 설정 항목은 무시; 알 수 없는 schema 전체는 legacy 위임. 기존 설정을 V2로 자동 변환하거나 써넣지 않는다. 실제 사용자 폰트/게임 배경은 기존 경로 유지하며 후속 adapter에서 통합.

구형 프레임 중복 적용 금지: legacyOverrides는 기본 false, 마이그레이션 검증을 마친 경우만 단일 역할 이미지로 opt-in. 기존 저장 기록을 삭제하지 않는다. legacy 모드와 OFF 모드의 실제 화면 복원은 adapter 검증 대상이며, 3단계 결과는 결정 계층의 상태만 의미한다.

## 검증
tests/theme-engine.test.mjs 독립 테스트. GitHub에 저장된 세 모듈과 테스트 소스를 읽어 import/export 바인딩을 재구성한 JS 실행 환경에서 2,068/2,068 통과. 기존 35게임 legacy 경로 및 미래 schema 위임, 31×8 추천, 4 제외, 전체 10테마×8 구성요소 설정 우선순위 및 AUTO/OFF/inherit, alias, 잘못된 입력 및 prototype 이름, 불변성, 48개 역할·아이콘 매핑, 사용자 자산 우선순위/단일 소유자/형식 제한/대체, 숫자 atlas 경로 포함. 실제 이미지 픽셀 검증, 브라우저, 저장소 마이그레이션, 전체 Node/CI, 배포 검증 미실행. Node 실행 명령: node tests/theme-engine.test.mjs.

## 변경 범위
core/theme-engine.js, tests/theme-engine.test.mjs, 본 문서만 추가. 현행 ui-kit, number-kit, fontkit, host, 게임, 기존 CLASSIC 파일, precache, 사용자 데이터 변경 없음. 신규 이미지 0장.

## 다음
4단계: UI·숫자·폰트·아이콘 adapter. 별도 opt-in 실험 스코프에서 10 프로필과 기존 사용자 기록을 연결하고 기하 계약, 기존 CLASSIC 및 OFF 복원, Shadow DOM/iframe, 캐시 및 dispose를 검증한다. 생산 AUTO 일괄 변경은 8단계까지 금지.
