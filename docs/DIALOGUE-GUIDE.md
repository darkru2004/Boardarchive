# 공용 대사 엔진 2.0 — 개발방 공통 규격

## 상태
`core/dialogue.js` 및 방장/손님 ctx 연결 완료. 기존 게임 호출은 호환 유지.
첫 시범 팩: 플립 7 v0.4.1 (`data/dialogue/games/flip7.json`). 20명 × 29개 상황, 일반 대사 752개 + 관계형 96개. 기본판·WITH A VENGEANCE·BRUTAL 공용. 실제 카드 효과의 자기/상대 대상 구분, 실제 HIT/STAY 선택, 주요 결과 이벤트에 연결. 나머지 게임은 순차 전환 예정.
두 번째 시범 팩: 노땡스! v2.2.1 (`data/dialogue/games/nothanks.json`, 활성 모듈 `games/nothanks-revival.js`). 20명 × 14개 상황, 일반 대사 586개 + 관계형 66개. 실제 수와 획득 조건으로 분류. 상대 특정 양보는 실제 다음 자리의 동료가 유리한 카드인 경우만. 강제 획득 대사에는 숨겨진 보유 칩 수를 명시하지 않음. 시작·승패 및 방장 대사 전달 유지. compatVersion 2 유지.
원본: `data/characters.json` (실력·성향·관계·공용/기존 대사), `data/dialogue/profiles.json` (연기 지침).
대사 작성 전에 두 파일을 함께 읽는다.

## 제작 파이프라인 (2026-12-02)
대사 작성 자체는 개발방 AI가 수행한다. 도구는 API 없이 이벤트 명세, 분량 계획, 주문서, 추가 병합, 자동 검수를 처리한다. 실행 중 게임은 기존 JSON 선택 엔진만 사용한다.

- 명세: `tools/dialogue-events/<gameId>.json` (현재 플립 7·노땡스·플래시 포인트의 기존 팩 기준, 우노는 신규 제작 예정).
- 게임 실제 규칙/코드에서 이벤트와 공개 사실을 확인해 `meaning`, `trigger`, `publicFacts`, `forbidden`, `target`, `priority`, `minLines`, `pairs`를 작성. 관계형 항목은 실제 사건의 상대 및 기존 관계/대사로 근거를 남긴다. 빈 pairs 허용. 순수 솔로·중단 게임은 제외.
- 희귀 사건은 1~2개, 자주 보이는 핵심 사건은 2~4개/인 권장. 모든 게임 1,000개 강제 금지. 기존 팩의 minLines는 현재 보유량을 보존하는 기준이며 품질 보완 시 상향 가능하다.
- 작업 중 기존 대사를 삭제하거나 기존 정책/관계를 변경하지 않는다. 중간 JSON은 tools/dialogue-work 아래에 보관하고 앱에서 읽지 않는다.

```sh
node tools/dialogue.mjs status
node tools/dialogue.mjs plan uno
# tools/dialogue-work/uno/orders.json: 인물 4명 단위 작성 요청
# AI가 orders.json의 requests와 outputContract에 맞춰 batch-1.json 등을 작성
node tools/dialogue.mjs merge uno tools/dialogue-work/uno/draft.json tools/dialogue-work/uno/batch-1.json
# 중단 후 plan 재실행: 이미 채운 문장을 제외하고 남은 요청만 재생성
node tools/dialogue.mjs plan uno
node tools/dialogue.mjs check uno tools/dialogue-work/uno/draft.json
node tools/dialogue.mjs audit flip7
node tests/dialogue-authoring.test.mjs
```

- 자동 검사: 런타임 스키마, 전체 활성 명단, 이벤트 정책 및 최소 문장 수, 승인된 상대, 같은 칸 내 구두점만 다른 중복, 초과/중복 병합, 버전 불일치. 3인 이상 같은 사건에서 유사 문장(구두점/공백 정규화)과 40자 초과는 경고이며, 일부 감탄사는 합리적 예외다.
- **출시 게이트(수동)**: 자동 검사 통과 후 실제 문장 의미·캐릭터성·비공개 정보·호칭·반복을 읽고 검수한다. 실제 게임 호출 매핑과 Wi-Fi 표시, 게임 시뮬레이션 검증 후에만 draft를 런타임 경로로 복사하고 index 등록/버전 갱신 및 build를 실행한다. 도구는 자동 게시하지 않는다. 합성 검사 문장이나 주문서 자체를 런타임에 넣지 않는다.
- 병렬 개발방은 각 게임의 독립 명세/팩만 수정한다. 공용 index와 precache 수정 직전 최신 파일을 다시 읽고 해당 게임 항목만 변경한다.
- 순수 Node 실행이 불가능한 환경에서는 동일한 authoring 모듈 함수를 실행해 검사할 수 있지만 CLI·파일 입출력 미실행 여부를 명시한다.

## 게임 등록
1. 게임의 공개 이벤트를 정의한다. 사건 ID는 게임 내에서 고정하며 기존 ID를 재사용하지 않는다.
2. `data/dialogue/games/<gameId>.json`에 아래 규격의 팩을 만들고, `games/index.json` 해당 게임에 `"dialoguePack": true`를 추가한다.
3. 게임은 이벤트가 실제 발생한 뒤 `ctx.dialogue?.say(seat, key, options)`로 텍스트를 받는다. 기존 단독 실행 ctx가 v2를 제공하지 않으면 기존 ctx.say를 사용하되, v2가 null을 반환한 경우에는 억지로 fallback하지 않는다(빈도 제한을 무력화함).
4. 기존 말풍선/로그 및 Wi-Fi 방장의 `net.note('say',{seat,t})` 표시 경로 그대로 사용. 손님은 직접 선택하지 않는다. 대사 때문에 규칙 진행을 기다리지 않는다.
5. `node tools/build.mjs`로 오프라인 목록 갱신. 게임 규칙/저장 형식이 그대로면 compatVersion 변경 금지.

## 예시 (설명용, 실제 팩 아님)

```json
{
  "schemaVersion": 1,
  "gameId": "flip7",
  "events": {
    "bust.other": {
      "target": "required",
      "priority": "high",
      "fallback": ["bustOther"],
      "lines": {
        "fern": ["아쉽네요. 다음 기회를 보세요."]
      },
      "pairs": {
        "fern": {
          "stark": ["슈타르크 님, 아까 무리하지 말랬죠."]
        }
      }
    }
  }
}
```

```js
const t = ctx.dialogue
  ? ctx.dialogue.say(speakerSeat, 'bust.other', { targetSeat: bustedSeat, eventId: publicEventSeq })
  : ctx.say?.(speakerSeat, 'bustOther');
if (t) showSpeech(speakerSeat, t); // 해당 게임의 기존 표시/로그/방장 note 함수
```

## 정책
- `target`: none / optional / required. 대상 좌석은 실제 사건의 당사자만 전달. 사람·원격 손님 대상은 일반 대사만 허용하며 봇 발언자로 취급하지 않는다.
- 우선순위: 해당 상대 전용 팩 → 해당 상대 기존 대사 → 해당 캐릭터 팩 → 이벤트/명시 fallback에 해당하는 기존 대사. 상대가 없으면 상대 전용 대사 금지. 임의로 good/bad로 추측하지 않는다.
- `priority`: ambient(기본 발언확률 35%, 발언자 4.5초, 전체 일반 발언 1.8초 간격), normal(100%, 발언자 2초, 전체 일반 발언 0.65초 간격), high(기본 발언자 cooldown 0, 전체 일반 간격 무시). `chance` 0~1, `cooldownMs` 0~60000으로 이벤트별 조정. high는 승패/중대 사건에만 사용.
- eventId는 게임이 부여하는 사건 식별자. 동일 발언자·이벤트 키·식별자의 재발언을 방지(최근 512개). 재렌더마다 호출하지 않는다.
- 최근 4개 문장을 우선 회피. 대안이 없으면 반복 가능. 기존 ctx.say는 기존 게임 타이밍 보존을 위해 새 빈도 제한을 강제하지 않고 반복 회피만 적용한다. 기존 동석 대사의 대상 모호성은 게임별 v2 전환 때 해결한다.
- 팩 미등록이면 요청 없음. 팩 파일 오류·오프라인 미캐시·검증 실패 시 기존 대사로 폴백. v2 호출의 fallback은 게임이 의미가 맞는 키만 지정한다.
- 한국어 8~35자 권장, 40자 목표. 검증기는 기존 호환 및 예외를 고려해 팩 문장 최대 80자로 제한한다. 20명 모두의 상황별 대사를 작성하고 비어 있는 곳은 명시 fallback을 정한다.
- 새로운 팩의 자동 검증: `validateDialoguePack(pack, gameId, characterIds)`. 의미 검수 및 실제 게임 호출·로그·Wi-Fi 검증은 별도.

## 검사
`node tests/dialogue.test.mjs` — 엔진, 팩 유효성, 관계 대상, 빈도, 기존 20인 공용 대사, 폴백, 세션 분리.
`node tools/check-dialogue-profiles.mjs` — 마스터 프로필 구조.


## SDK 캐릭터·대사 운영 계약
2026-12-05 · 4단계. 기존 20인 캐릭터 원본, 실력/성향/관계, 대사 팩과 게임 규칙/AI는 변경하지 않는다.

### 당시 팩 집계 및 운영 계약
등록 전용 팩 7종(노땡스 14, 플립7 29, 플래시포인트 12, 차그녀 16, 퀵스 6, 보난자 20, 티켓투라이드 5), 총 102개 이벤트·3161개 문자열 항목(공용/기존 대사 별도). 호출 경로는 V2 및 legacy 호환. profiles.json은 제작 참조 자료이며 AI 엔진의 수치 원본이 아니다. 모든 게임에 대사를 강제하지 않는다.

- 게임은 공개된 실제 사건에서 `ctx.dialogue.say(seat,key,{eventId,targetSeat,fallback})`을 호출한다. 인간/원격 손님에게 봇 대사를 생성하지 않는다. 동일 사건은 동일 eventId, 다른 사건은 다른 ID. 기존 ctx.say는 기존 빈도와 호환성을 보존한다.
- V2 high 대사 이후 1.2초간 일반/ambient 대사 선택을 제한한다. high 자체는 기존 예외를 보존한다. 이 값은 공용 기본 정책이며 게임의 대사 표시 전체 지속시간은 별도이다.
- 게임 이탈 시 호스트는 대사 세션을 dispose하여 선택/이력/타이머를 해제한다.
- 신규 화면은 선택적으로 `ctx.dialogue.createDisplay({readMs:ctx.readMs,onChange:(seat,line)=>{ /* 게임별 레이어 갱신 */ }})`으로 대사 수명을 관리하고 `display.show(seat,text)` / `display.remove(seat)` / `display.dispose()`를 사용한다. 교체된 대사의 이전 타이머가 최신 대사를 지우지 못한다. 기존 게임은 각자 구현을 유지한다. 표시 레이어의 위치/크기/로그는 게임 담당자가 정한다. 대사 전용 행/칸 추가 금지, 대사로 보드/좌석/버튼 이동 금지. 긴 문장 전체를 로그에서 확인할 수 있어야 한다.
- 연결 손님은 기존 host note 경로만 표시한다. 프로토콜·게스트 대사 생성 정책 변경 금지.
- 실제 화면의 표시시간/우선순위 렌더·S25 좌표 검수는 게임별 담당 방에서 진행한다. 이번 공용 변경은 대사 선택 및 선택형 타이머 계약이며 전체 기존 화면 이식이 아니다.

## 신규 캐릭터 단일 등록 (슈퍼마스터)

사용자 입력은 캐릭터 이름 하나면 된다. 슈퍼마스터가 최신 main에서 아래 등록 주문서를 만들고 캐릭터의 원래 성격에 맞는 프로필·실력·공용 대사·게임별 사건 대사를 작성한다. 이름의 출처가 명확하지 않으면 기존 설정을 지어내지 않는다. 신규 오리지널 캐릭터라는 문맥이면 독자 설정을 작성한다.

- `node tools/character-register.mjs plan "캐릭터 이름" [english-id]`: 현재 등록부와 모든 활성 다인 게임을 읽어 주문서 JSON 출력. ID 미지정 시 영문 이름 또는 이름 해시 기반 영구 ID를 생성한다. 기존 ID/이름과 중복이면 중단한다.
- `node tools/character-register.mjs check bundle.json`: 신규 캐릭터·프로필·공용 7종 대사·기존 연결 대사팩의 모든 일반 이벤트·확인된 legacy 키를 검증한다. 주문서 발급 이후 관련 데이터가 변경되면 다시 발급한다.
- `node tools/character-register.mjs apply bundle.json`: 검증된 신규 항목을 등록부, 제작 프로필, 연결된 게임별 대사팩에 한 번에 추가하고 기존 build 도구로 precache 갱신. 기존 캐릭터·기존 대사·게임 이벤트 정책·규칙·AI·연결·저장 계약은 보존한다. 쓰기 실패 시 원래 파일을 복구한다. 작업 브랜치에서 실행하고 일반 선배포·후검수 절차로 병합·배포한다.
- 채팅방에서 GitHub 커넥터만 사용하고 CLI 실행이 불가능한 경우에도 같은 주문서 및 검증 계약을 적용해 필요한 JSON만 추가하고 기존 manifest 갱신 절차를 사용한다. 게임별 개별 개발방에 캐릭터 추가 작업을 나눠 지시하지 않는다.

이 도구는 작성 작업을 자동 배분·검증·설치하는 장치이며 이름에서 원작 성격과 대사를 자동 추론하는 런타임 LLM은 아니다. 이름만 받은 슈퍼마스터가 대사를 창작한다. 기존 공용 등록부/좌석/AI/대사 엔진을 사용하는 게임에서는 자동 등장하며, 미등록 대사팩이나 이벤트 호출이 없는 게임에서는 공용 대사 적용 여부를 별도로 확인한다. 주문서의 hookReview는 호출 경로 조사 대상이며 전체 게임 대사 활성화 완료로 보고하지 않는다. 순수 솔로에는 상대 봇을 강제로 추가하지 않는다. 기존 캐릭터와의 신규 관계나 무작위 AI 특성은 별도 승인 후 적용한다. 캐릭터 이미지가 없어도 기본 아바타로 플레이하며 스탠딩 아트는 별도 공용 자산 작업으로 처리한다.

### 게임별 legacy 대사 확장 — 1차

기존 `ctx.say` 호출을 그대로 활용한다. 킹도미노(good: 영지 점수), 스플렌더(good: 고득점 구매 또는 귀족 방문), 폭발 고양이(good: 해체), 우노(good: UNO 선언), 젝스님트(bad: 벌점), 프로젝트 L(good: 퍼즐 완성), 아줄(good: 고득점 배치)에서 기존 20명 각각 2개씩 총 280개 신규 대사. `gameTweaks[gameId].lines`에 추가하고 기존 공용·관계형 대사는 보존한다. 신규 캐릭터 주문서는 이러한 공용 키의 게임별 보정도 필수 작성 대상으로 포함한다. 전용 V2 대사팩이나 전체 이벤트 완성으로 계산하지 않는다. 미적용 게임 및 호출 없는 게임은 다음 작업에서 실제 호출과 표시를 연결한다.

### 게임별 legacy 대사 확장 — 2차

스프롤로폴리스, 더 게임, 포인트 샐러드, 13클루, 패치워크, 민트 딜리버리, 쿼클, 캐스캐디아, 스카이조, 스시고, 라마 11종의 기존 대사 호출에 300개 신규 대사를 추가했다. 라마 5개 전략 키와 나머지 게임의 확인된 공용 키 보정을 포함한다. 스카이조·스시고의 기존 게임 내부 전략 대사 83개를 공용 등록부에 원문 보존하여 옮기고, 누락 캐릭터 97개 신규 대사를 추가했다. 두 게임은 공용 ctx.say를 우선하고 기존 게임 내부 대사를 호환용으로 유지한다. 신규 캐릭터 등록 시 모든 보정 키가 주문서에 포함된다. 일부 이벤트 1줄씩이며 전용 V2 대사팩 전환·모든 사건 대사 완성은 아님. 민트 딜리버리 대사 호출은 기존 로컬 모드 범위를 유지한다. 순수 솔로·네트워크 계약·게임 규칙/AI 변경 없음. 공용 compact-cards 모듈의 오노 99·로보 77·DOS도 기존 호출 키(합계 감소·특수 카드·생명칩 손실·다중 카드)에 140개 대사를 추가했다. 남은 오하나미·라비린스·타이니타운 3종은 표시 및 이벤트 호출 연결을 별도 진행한다.
