# 공용 대사 엔진 2.0 — 개발방 공통 규격

## 상태
`core/dialogue.js` 및 방장/손님 ctx 연결 완료. 기존 게임 호출은 호환 유지.
첫 시범 팩: 플립 7 v0.4.1 (`data/dialogue/games/flip7.json`). 20명 × 29개 상황, 일반 대사 752개 + 관계형 96개. 기본판·WITH A VENGEANCE·BRUTAL 공용. 실제 카드 효과의 자기/상대 대상 구분, 실제 HIT/STAY 선택, 주요 결과 이벤트에 연결. 나머지 게임은 순차 전환 예정.
두 번째 시범 팩: 노땡스! v2.2.1 (`data/dialogue/games/nothanks.json`, 활성 모듈 `games/nothanks-revival.js`). 20명 × 14개 상황, 일반 대사 586개 + 관계형 66개. 실제 수와 획득 조건으로 분류. 상대 특정 양보는 실제 다음 자리의 동료가 유리한 카드인 경우만. 강제 획득 대사에는 숨겨진 보유 칩 수를 명시하지 않음. 시작·승패 및 방장 대사 전달 유지. compatVersion 2 유지.
원본: `data/characters.json` (실력·성향·관계·공용/기존 대사), `data/dialogue/profiles.json` (연기 지침).
대사 작성 전에 두 파일을 함께 읽는다.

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
