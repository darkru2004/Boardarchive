# SDK FX/SFX 운영 계약
2026-12-05 · SDK 통합 3단계. 조사 기준 main cef5e4f49e504162a295b9e55b52c2abdefe93d2.

## 현재 자산과 적용 현황
- 활성 34종 게임의 진입 모듈에서 공용 FX 호출/래퍼를 확인했다. 정적 조사이므로 장면의 실제 품질이나 모든 동적 호출의 완전성을 보증하지 않는다.
- 공용 catalog core/sounds.json: 34개 SFX 슬롯, BGM 3개. 과거 제작한 63종 효과음 파일은 슬롯별 변형을 포함하는 별도 개념이다. 실제 63종 파일 원본과 사용자 기기 설치 상태는 이 작업에서 접근·검증하지 못했다.
- 레지사이드 인페르노의 게임 전용 슬롯 83개와 SEALED의 5개를 그대로 보존한다. 같은 공용 ID를 덮는 게임 슬롯에서도 기존 호출 별칭을 유지한다.
- 직접 문자열로 호출한 효과음은 현재 활성 게임 모두의 catalog에서 유효하다. 동적 이름/래퍼/실기 음원 검증은 별도이다.

## 신규 게임에서 연출 호출
- `const fx = ctx.fx?.scope(root)`로 게임 소유 범위를 얻고, 기존 카드/토큰/주사위 SDK가 연출을 담당하면 게임에서 같은 동작을 중복 호출하지 않는다.
- `fx.play('draw',{from:deck,to:card,eventId:'turn-12-draw-0'})` / `fx.play('place',{from:origin,to:cell,eventId:'turn-12-place-0'})`.
- 장면 API가 기본 효과음·진동·입자를 소유한다. 같은 사건에 `fx.sfx`를 추가로 호출하지 않는다. 개별 소리만 필요한 UI는 `fx.sfx('ui.tap')`처럼 공용 슬롯 ID 사용.
- eventId는 선택적이다. 동일 엔진 인스턴스에서 같은 정규화된 장면 이름+ID는 한 번만 실행한다(최근 256개). 정상 반복 동작/다른 대상에는 서로 다른 ID를 사용한다. 기존 호출에 시간 기반 자동 중복 제거를 강제하지 않는다.
- `fx.play('score',{el:score,amount:delta})`는 표시 연출만 담당한다. 점수는 상태에서 가져오고 numberMotion/테마 숫자가 소유한 수치에 fx.countTo를 중복 적용하지 않는다. 공용 countTo는 관리 숫자 슬롯을 포함하는 영역을 건너뛴다.
- 소리: 게임 전용 파일 → 공용 파일 → 지정 합성음. 공용 ID 및 저장 키, 기존 레거시 별칭 보존. 실제 설치 음원 파일은 사용자 저장소에 있다.
- 화면 효과·효과음·목소리·진동 설정은 독립이다. 효과음 OFF는 기존 재생을 중단한다. 게임 종료/이탈 시 호스트 FX dispose는 해당 세션의 효과음·합성음·목소리를 해제한다. 다른 세션의 음원은 건드리지 않는다.
- 장면 목록은 src/fxscenes.js SCENES/SCENE_DOC 및 SCENE_ALIAS, 소리 슬롯은 core/sounds.json 참고. 게임별 레이아웃/규칙/AI/저장/연결 프로토콜 수정은 본 계약 범위가 아니다.

## 검증
- tests/fx-sfx-contract.test.mjs: 전체 활성 게임 정적 문자열 호출, 공용 슬롯↔합성음 계약, 명시 eventId 중복 방지 및 세션 소유권.
- tests/sounds.test.mjs: 기존 저장·팩·별칭·슬롯 계약.
- tests/fx-sfx-lifecycle.browser.py: 실제 Chromium AudioContext에 합성 WAV fixture 디코딩, 세션별 재생 정리, 효과음/목소리 OFF, 깨진 변형 이후 정확한 자막, 숫자 슬롯 보호. 실제 사용자 63종 음원/갤럭시 S25 재생 및 성능 실기는 별도.
