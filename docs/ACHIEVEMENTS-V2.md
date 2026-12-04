# 업적 시스템 2.0 (13단계, 2026-12-04)

기존 업적 68개 정의와 영구 ID를 변경하지 않고 163개를 추가(총 231개, 설계상 희귀 34개). 활성 타이틀 31종과 캐릭터 20인 대상. 기존 settings.unlocked 및 백업 형식을 유지한다.

## 신규 계산 규격
core/achievements-v2.js, core/stats.js 연동. v2-* 정의는 유효한 완료 기록을 날짜/ID 순으로 재생하고 중복 ID 및 잘못된 좌석/순위를 제외한다. 처음 기준을 넘은 기록의 날짜를 저장한다. 달성 후의 진행 수치는 최초 기준 충족 시점에 고정하고, 미달성 업적은 최대 역사적 진행도를 표시. 관계가 이후 하락해도 과거 달성은 유지한다.
- complete: 완료판. success: 경쟁/역할 게임의 1위 또는 실제 coop 클리어. 1인 점수 기록은 자동 승리 아님. 공동 1위 포함.
- comeback: 해당 게임에서 승패 기록 3연패 이상 후 성공. 점수-only 완료는 연패에 영향 없음.
- distinct: 실제 완료한 서로 다른 게임 ID (과거 퇴역 포함).
- char-count, char-games, game-mastery: 등록 활성 캐릭터와의 완료 경험. 중도 대타/원격 제외. game-mastery는 같은 캐릭터와 같은 타이틀 누적.
- bond/rival/partner: 12단계의 familiarity/rivalry/partnership 재사용. 역할 게임은 친밀도에만 반영. 일반 경쟁 순위 비교와 협동은 독립.
- hard-win: 실제 difficulty=hard가 남은 승리/클리어. no-hint: SEALED 완료 detail.caseId 및 명시적 hints=0.
- Grove/Forage 레시피 성공은 실제 coop 결과만 인정. Orchard 및 일반 점수 모드에는 승리 업적을 신설하지 않음.
- 기존 68개 규칙은 그대로(과거 solo/role 집계 방식 포함). 신규 규칙의 엄격한 분리를 기존 업적에 소급하지 않는다.
- 등급 bronze/silver/gold 및 rare는 개발자 정의 난도. 실제 전세계 달성률이 아님.

## 화면·영구 해금
기록 탭 및 게임별 기록에 동일 컬렉션을 제공. 상태/분류/등급/게임/검색 필터, 진행 막대, 등급별 달성 수, 접이식 그룹(펼칠 때 목록 생성), 기존 메달 아트 재사용. 기존 완료 기록으로도 해금하며 결과 화면 및 기록 화면에서 settings.unlocked에 합쳐 저장. 같은 storage 인스턴스의 동시 쓰기는 직렬화. 다른 탭/백업 교체 동시 실행까지의 트랜잭션은 별도 범위. 명시적 데이터 초기화/백업 교체는 기존 동작 유지.

## 개발자 규칙
신규 게임 업적은 기존 영구 ID 보존, data/achievements.json의 새 v2 정의 추가, 실제 저장되는 기록/결과로 검증. 새로운 결과 필드를 가정하지 말 것. tests/fixtures/permanent-ids.json은 추가만. tools/permanent-ids.mjs --add, node tests/core.test.mjs, node tests/achievements-v2.test.mjs, node tools/build.mjs.
이번에는 실제 모듈 함수와 모의 DOM으로 v2 회귀 테스트 실행, 영구 ID 목록과 precache는 수동 추가. 전체 Node 테스트/빌드/브라우저 및 기기 기록 미검사. AI/캐릭터 원본/게임 규칙 수정 없음.
