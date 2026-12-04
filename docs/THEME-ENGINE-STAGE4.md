# THEME ENGINE V2 — 4단계 표현 어댑터

2026-12-04 | 독립 실험 스코프 | 아카이브 본체 연동 보류

## 범위 및 사용자 지시
아카이브 연동은 전체 테마 엔진 개발 완료 후 일괄 수행한다. 본 단계는 기존 생산 호스트, 게임 파일, 설정 UI, 저장소 및 AUTO 정책에 손대지 않는다. 새 모듈과 독립 실험실만 추가한다.

## 구현
- src/theme-adapter.js: 결정 엔진 결과를 소비하는 opt-in UI/폰트/숫자/아이콘 adapter. 10 프로필, 24 기존 역할과 24 공용 아이콘 지원. 기존 사용자 role 이미지, CLASSIC RC1 및 공용 아이콘 매니페스트를 읽기 전용으로 사용. 실패/누락은 procedural paint로 복귀.
- src/theme-adapter.css: 역할별 색/표면/장식, 세 계열, border-image 시각 두께(실제 border-width 불변), 이미지 오버레이, 접근 가능한 아이콘 글리프 fallback. 역할 호스트가 레이아웃 및 containing block 소유. 실제 생산 CSS와의 충돌 여부는 최종 통합 검증 필요.
- createThemeImagePool: 동일 소스 공유·참조 수 관리, 디코딩 실패 fallback, 사용자 Blob URL 마지막 해제, 늦게 완료된 로딩의 폐기 스코프 재적용 차단.
- createThemeAdapter: 명시 root와 독립 스코프 부착, 역할 동적 갱신/해제, 본래 속성 및 CSS 변수 복구. 스코프는 서로 겹치지 않게 부착한다. Shadow DOM에서는 별도 root/CSS 전달, iframe에서는 해당 문서 안에서 적용하는 adapter 연동이 필요하다. 현재 실제 Shadow/iframe 호스트 연동은 하지 않았다.
- resolveThemeFonts: 최근 추가된 폰트 정책(game > theme > global) 및 원래 폰트 모드 존중. 유효 사용자 서체 우선, 실패시 프로필 또는 원래 글꼴. 기존 fontkit의 ensureFace 재사용.
- createThemeNumberAdapter: 기존 createNumberKit에 선택된 canonical ID 전달. 800×960 아틀라스, 기존 숫자 텍스트 모드, 의미색 텍스트 유지, 파일 실패 시 폰트 fallback. 사용자 아틀라스 Map 변경 없음. 별도 컴포넌트 숫자 선택 지원. 숫자 값 자체 및 게임 계산은 그대로.
- theme-lab-v2/adapter.html, adapter.js: 독립 테스트 화면. 10개 테마/OFF, 숫자/폰트 별도 선택, 기존 이미지 토글, 텍스트 숫자 모드, 임시 atlas 업로드, 긴 대사, 11개 디자인 기하 비교. 실제 아카이브 사용자 DB를 읽거나 쓰지 않는다. 새 이미지 제작 없음.

## 검수
tests/theme-adapter.test.mjs: GitHub의 모듈 및 테스트 소스를 재구성한 JS 실행에서 2,365/2,365 통과. 10×48 역할/아이콘, 원래 CSS 속성 및 우선순위 복원, 스코프 분리/동적 역할/자원 공유와 해제, 사용자 글꼴 우선/원래 모드, 기존 number-kit 실제 코드와 제어된 Image/DOM 모형(아틀라스 크기 검증, 의미색 및 텍스트 모드), 내장 아이콘 이미지 성공·실패 및 늦은 로딩 해제. 실험 페이지 JS 구문 통과. Node 실행: node tests/theme-adapter.test.mjs.
이 결과는 브라우저 픽셀, 실제 DOM layout, 이미지 외관/디코딩(실제 파일), 실기기 성능 및 전체 CI 검증이 아니다. 실험실의 기하 비교 버튼은 배포 후 실제 브라우저에서 실행할 수 있으며 아직 미실행. 실제 사용자 저장소 데이터 미확인. 생산 연동 및 Pages 배포 확인 미실행.

## 병행 개발 확인
현재 생산 number-kit 및 fontkit에 TTR vintage 추천과 기존 텍스트 숫자/폰트 모드가 추가되어 있다. V2 단계2의 TTR industrial 추천은 유지하되 최종 통합 전에 단일 추천으로 조율한다. 기존 모듈은 변경하지 않는다.

## 다음 단계
5단계: 배경·주사위·캐릭터 어댑터 및 독립 실험. 실제 게임 아트 및 의미색, 좌표와 판정 보존. 6~9단계에서 LAB/이행/일괄 적용 계획 및 검수 완료 후 단일 통합 브랜치에서 아카이브 본체에 연결한다. 단계별 신규 모듈은 본체 연결 없이 유지한다.
