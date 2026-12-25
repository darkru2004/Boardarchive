# BOARD ARCHIVE — 실제 호스트 연동 계약 V1

신규 독립 HTML의 필수 계약. 개발 절차는 [개발 표준](DEVELOPMENT.md), 실행 증빙은 [검수·납품](VALIDATION.md). 아래 API는 V2.3 실제 코드를 기준으로 보존하며 최신 main의 공개 소스와 대조한다.

## 2. 데이터 전용 브리지 V1 (필수)

실제 공개 소스: [standalone-bridge.js](../../platform/core/standalone-bridge.js). 최초 참조 게임: [센추리 HTML](../../standalone/century-spice-road/index.html).

```js
// 완성 HTML 내부. 배포 경로 standalone/<id>/index.html 기준.
async function beginArchiveMatch() {
  const m = await import('../../platform/core/standalone-bridge.js');
  const launch = m.readStandaloneLaunch(location.hash);
  if (!launch) {
    const setupURL = new URL('../../', location.href);
    setupURL.searchParams.set('setup', '등록된-게임-id');
    location.replace(setupURL);
    return null; // 설정 없이 게임 시작 금지.
  }
  const bridge = await m.openStandaloneBridge();
  return bridge.start({gameId: '등록된-게임-id', ...launch});
}
const match = await beginArchiveMatch();
// match가 null이면 즉시 실행을 중단한다.
// match.players의 실제 좌석, 이름, ID, isBot, traits, lines,
// color, initial, standingUrl(문자열 또는 null)을 게임에 전달한다.
// 게임이 끝났을 때만, 모든 실제 좌석의 rank와 score를 전달한다.
const ack = await match.finish({
  ranking: [{seat:0, rank:1, score:20}, {seat:1, rank:2, score:18}],
  summary: '선택 요약'
});
// ack.recordId, ack.unlocked -> 기록 성공 및 새 업적 표시(선택).
```

- `openStandaloneBridge()`는 같은 출처의 Archive 등록부·캐릭터·업적 및 기존 IndexedDB를 사용한다. UI, 게임 규칙, 난수, 아트 또는 FX를 렌더링하지 않는다.
- 매 새 게임마다 `start` 1회, 게임 종료 때 해당 match의 `finish` 1회. 재시도 시 같은 match 사용; 중복 기록 방지. 중단·리셋한 판은 저장 금지. 결과가 저장될 때까지 화면 이탈/새 게임을 피하고, 실패 시 같은 결과 재시도 제공. 실패를 성공으로 표시하지 않는다.
- 정식 실행 시 아카이브 준비 화면이 선택한 인원·난이도·순서 있는 AI 캐릭터 ID를 URL fragment로 전달한다. `readStandaloneLaunch(location.hash)`로 읽고, `bridge.start({gameId,...launch})`로 정확히 동일한 배정을 사용한다. 재추첨 금지. 설정 누락/잘못된 값은 게임 시작 없이 아카이브 설정으로 복귀하거나 명시적 오류를 표시한다. 인간은 0번 좌석으로 배정한다. 새 게임/인원 변경도 준비 화면으로 돌아간다. 게임 본체의 자체 UI와 아트·규칙은 그대로 유지한다.
- `count`는 등록 인원 범위, `humanSeat`는 실제 인간 좌석(기본 0). `difficulty`는 easy/normal/hard/random. 캐릭터는 아카이브 활성 명단의 영구 ID 및 게임별 성향을 사용한다. AI는 받은 성향을 게임 내부에서 사용한다. 캐릭터 대사는 받은 lines를 게임 자체 UI에서 표시한다. standingUrl이 없으면 이름/이니셜 fallback. 이미지 배열을 단일 URL로 사용하지 않는다.
- `ranking`은 각 seat마다 한 항목, rank는 1부터, score는 유한 숫자 또는 null. 협력 게임은 registry mode:coop이며 `{coop:{won:true,score:10}}` 형식. 선택 `detail`은 4000자 이하 JSON 객체. 실제 판의 결과만 제출한다.
- 같은 gameId로 과거 전적을 이어간다. 공통·누적 업적, 숙련도·캐릭터 관계 및 활성 가족 프로필 기록은 기존 집계 로직이 처리한다. 게임 전용 업적이 필요하면 승인된 업적 정의 및 실제 결과 데이터(detail)를 전달하는 별도 변경을 요청한다. 게임에서 임의 업적 ID를 해금하거나 기록 DB를 직접 덮어쓰지 않는다.
- 로컬 파일/Canvas 시연에서 브리지를 사용할 수 없으면 내장 미리보기 캐릭터로 실행할 수 있으나 Archive 기록 미연동 상태임을 명시한다. 실제 Archive 경로에서 브리지 로딩/저장 실패를 숨기거나 미리보기 기록을 저장 성공으로 가장하지 않는다.
- 브리지 V1은 1인+AI 기록·캐릭터 전용이다. 멀티플레이 기록은 아래 네트워크 어댑터가 동일 전적·업적 DB로 처리한다. 리그 AI 시뮬레이션·캠페인 저장은 별도 검증/승인 범위. 기존 JS 모듈은 보존한다.

## 2-1. 독립 HTML 멀티플레이 V1 (2인 이상 필수)

- 실제 구현 참조: [센추리 HTML](../../standalone/century-spice-road/index.html), [공통 데이터·통신 어댑터](../../platform/src/standalone-network.js). 오프라인 1인+AI와 온라인(서버)·로컬(WebRTC) 모두 동일 게임 엔진과 동일 HTML 아트를 사용한다.
- 아카이브 준비 화면의 방 만들기 및 홈의 참가 버튼을 사용한다. 최대 인간 수는 현재 방장+손님 3명 및 게임의 등록 최대 인원 중 작은 값, 남은 자리는 AI. 싱글 전용 게임만 네트워크 필수 대상 제외.
- 멀티플레이에서는 아카이브가 동일 출처 iframe으로 HTML을 연다. fragment가 `#ba_network=1`이면 자체 싱글 초기화를 실행하지 말고 `window.BAStandaloneNetwork`에 아래 API를 노출한다. 아카이브는 방·좌석·통신·캐릭터·전적만 연결하며 게임 UI/CSS/아트를 수정하지 않는다.
- `version:1`, `viewFor(state,seat)` (JSON, 해당 좌석 공개 가능 정보만), `mount({players,seat,net,finish,onExit,presentPlayer})` (인스턴스 반환), `status(message)`, `setRetry(fn,label)`, `destroy()`를 제공한다. 반환 인스턴스에는 `replacePlayer(seat,player)`, `destroy()` 제공. 전달받은 `seat`를 내 자리로 사용하며 인간을 0번으로 가정하지 않는다.
- 방장만 완전한 상태·덱·난수·AI를 보유한다. `net.onMove((seat,move)=>boolean)`에서 의도·실제 좌석 소유권·차례·단계·자원·규칙·입력값을 검증하고 적용 후 `net.publish(state)`. 손님은 `net.view` 초기값 및 `net.on('view',...)`로 렌더링, 행동은 `net.move(move)`만 전송한다. 중복/오래된 revision/부정행동 거절 처리; 다른 손패·덱 순서는 전송 금지. 손님은 독자적인 엔진 진행이나 AI 실행 금지.
- 끊김 시 입력 차단 및 상태 표시, 방장은 해당 좌석을 AI 대타로 변경하고 게임을 지속한다. 재접속은 원래 좌석의 개인 토큰과 최신 상태로 복구한다. 방장 브라우저 종료/새로고침 복구 및 멀티 자동저장은 현재 공통 전송 범위 밖이므로 지원한다고 표시 금지.
- 종료 시 실제 전체 순위를 방장 `finish(result)`에 1회 전달한다. 공통 어댑터가 참가자들에게 결과를 보내고 방장 전적·업적 및 가족 개인 기록을 처리한다. 손님은 일반 전적을 별도로 저장하지 않는다. 중복 저장 금지 및 실패 재시도 제공.
- 제출 전 반드시 해당 게임 실제 브라우저에서 **방 만들기 → 참가 → 시작 → 모든 인간 자리 조작 → 상태 동기화 → 종료 → 결과·전적·업적 반영** 검증. 2인 및 지원 최대 인간 수, AI 혼합, 부정행동·다른 좌석 비공개, 끊김·대타·재접속을 실제 HTML 엔진으로 테스트한다. 온라인과 로컬 각각 검수하고 미실행 환경/한계를 명시한다. 단순 연결 버튼과 레거시 JS 테스트만으로 합격 금지.
- 제출물: 독립 HTML, 등록 항목(`standaloneNetwork:1`, `net:{guests:1,multiGuests:3}` 예시; 최대 인원에 맞춤), 해당 게임 `tests/<id>.net.test.mjs` 및 `tests/<id>.net.browser.py`와 실제 테스트 결과. 공용 전송 코드를 게임마다 재구현하거나 게임 UI를 SDK 모듈로 변환하지 않는다.

## 3. 전송 및 등록 계약

- 표준 UI 명칭: 멀티플레이/방 만들기/참가, 온라인(외부망)·로컬(동일 네트워크), 방장·참가자·AI 대타·재접속. 홈/준비/방 UI는 호스트에서 담당한다.
- 온라인 Worker: https://boardarchive-multiplayer.darkru2004.workers.dev (배포 브랜치 feature/online-relay; 최신 실제 서버 확인). 온라인 WSS, 로컬 WebRTC. 서버 슬롯과 게임 좌석을 구분한다. 인증 토큰·다른 플레이어의 비공개 정보는 로그/초대 링크에 전송하지 않는다.
- 호스트 공용 UI: `platform/src/netui.js`, `platform/src/online-ui.js`, `platform/src/netroom.js`, `sdk/core/online-link.js`, `sdk/core/online-lobby.js`, `sdk/core/multiplayer.js`. 저수준 전송 재구현 금지.
- 실제 지원 수만 등록한다. net.guests는 기존 1:1 호환 의미 유지, net.multiGuests는 동시 참가 허용 최대 값. 최대 인간 4(방장 포함), 게임별 등록 최대 인원 이하. 빈 좌석 AI. 각 좌석의 동시 선택·불법/오래된 행동·여러 이탈/복귀 검증.
- 신규 게임의 등록 예시(실제 지원 인원에 맞춰 수정):
```json
{
  "id": "my-original-game",
  "name": "게임 이름",
  "version": "1.0.0",
  "compatVersion": 1,
  "acceptanceVersion": 1,
  "players": {"min": 2, "max": 4},
  "standaloneHtml": "standalone/my-original-game/index.html",
  "standaloneNetwork": 1,
  "net": {"guests": 1, "multiGuests": 3}
}
```
등록 정보에는 실제 category/desc/minutes/tags 등 목록 표시 정보도 제공한다. `file`은 레거시 JS 모듈이 실제로 필요한 경우에만 사용한다. HTML-only는 레거시 SDK turn-runner 대신 자체 규칙·AI·멀티플레이 계약 및 브라우저 검수를 제출한다. 하위 문서의 JS 전용 gate는 레거시용이다. 일반 DB 및 호스트의 기존 게임 호환은 유지한다.

## 4. 기록·캐릭터·가족 데이터 보호

현행 코드 우선. `platform/core/mastery.js`, `platform/core/relationships.js`, `platform/core/achievements-v2.js`, `platform/core/league.js`, `sdk/core/family-profile.js`, `sdk/core/family-ledger.js`.
- 숙련도는 완료 판수 기반(0/1/5/15/30/60), AI 능력과 별개. 대타·원격·중복·불량 기록 제외. 경쟁/협동/역할 결과 분리.
- 관계는 실제 기록에서 파생, 고유 관계 및 AI 원본 불변. 친밀도·라이벌·협동 파트너 분리. 업적 영구 ID 및 기존 해금 보존; 신규 정의 추가만.
- 월간 리그 KST, 실제 경쟁 기록만; 컵 v1 일정·태그·저장 슬롯 변경 금지. 새 규칙은 별도 ID. AI 시뮬레이션과 실제 성과 분리.
- 가족 프로필은 기기 로컬, 인증 아님. 검증된 공개 배지만 전송. match ID 중복 제거, 대타 판 별도, 기존 전체 기록 보존. 백업 병합은 동일 가족만, 클라우드 동기화 아님.


- 기존 DB/기록/업적/캐릭터 ID/저장 스키마 및 자산 슬롯 보호. 게임에서 DB를 직접 변경하지 않는다. 기기 간 Drive 동기화는 게임 납품 Drive와 다른 기능이다. 기존 안전 계약은 아래 원문을 참고하고 별도 승인 없이 변경하지 않는다.
- [PLAYER-SYSTEMS.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/PLAYER-SYSTEMS.md) · [MULTIPLAYER-STANDARD.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/sdk/docs/MULTIPLAYER-STANDARD.md) (하단 레거시 모듈 계약 및 역사 기록은 신규 HTML 요구사항이 아니다).
