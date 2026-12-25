# BOARD ARCHIVE — 신규 게임 개발 표준 V2.3

2026-12-25 사용자 확정. 신규 게임의 최상위 기준. 이전 V2.0·V2.1·V2.2 및 하위 MD에 남은 모듈 변환, 공용 엔진 호출, 아트 JSON 필수, 별도 테마 적용 지시는 신규 독립형 게임에 적용하지 않는다. 기존 게임은 변경하지 않는다.

## 1. 개발 및 등록 원칙

- 한 채팅방에서 하나의 게임을 100% 완성한다. 선완성·후배포. 아카이브는 완성품을 실행하고 기록하는 런처다.
- UI 목표 기준은 티켓 투 라이드 북유럽판의 완성도. 모바일 우선 목표 시안을 확정하고 게임 고유 디자인·재미·규칙·AI를 완성한다. 게임별 독립성 최우선.
- 게임 엔진, UI, CSS, 카드/타일/토큰/주사위/조작/액션/FX/SFX 및 아트는 HTML 안에 자체 소유·내장한다. 공용 UI SDK, 테마, 레이아웃, 아트 API 런타임 호출 금지. 이전 SDK는 레거시 유지보수 및 개발 참고용이다.
- 권한 있는 전용 아트의 완성형 이미지(고정 글자 포함)를 HTML에 적용한다. 대용량일 경우 해당 게임 소유 상대 경로 파일을 별도 승인하여 제공할 수 있다. 새로운 아트 슬롯/설치 JSON은 필수가 아니다. 무단 보호 자료 및 개인 데이터 공개 배포 금지.
- 완성 HTML은 최종 플레이 검수 후 `standalone/<game-id>/index.html`에 원형 그대로 등록한다. 게임 화면을 아카이브 공용 스타일/게임 mount로 감싸거나 JS 모듈로 변환하지 않는다. 정상 목록에서 게임을 누르면 기존 아카이브 준비 화면(인원·AI 난이도·캐릭터 배정/직접 변경·다시 뽑기)을 표시한다. 명시적으로 시작을 누른 뒤 해당 독립 HTML로 이동한다. 준비 화면은 게임 본체 밖에만 존재한다. 뒤로 가기로 아카이브 복귀.
- 아카이브 기록·업적·캐릭터는 아래 데이터 전용 브리지 V1만 사용한다. 새 게임에서는 이를 통합하기 전까지 최종 완료로 처리하지 않는다. 2인 이상 게임은 온라인 및 로컬 멀티플레이까지 필수 통합한다. 방 버튼만 있는 상태, 참가 후 실행 불가, 미완성 동기화는 완성작이 아니다.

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

- 실제 구현 참조: [센추리 HTML](../../standalone/century-spice-road/index.html), [공통 데이터·통신 어댑터](../../platform/src/standalone-network.js), [멀티플레이 개발 표준](MULTIPLAYER-STANDARD.md). 오프라인 1인+AI와 온라인(서버)·로컬(WebRTC) 모두 동일 게임 엔진과 동일 HTML 아트를 사용한다.
- 아카이브 준비 화면의 방 만들기 및 홈의 참가 버튼을 사용한다. 최대 인간 수는 현재 방장+손님 3명 및 게임의 등록 최대 인원 중 작은 값, 남은 자리는 AI. 싱글 전용 게임만 네트워크 필수 대상 제외.
- 멀티플레이에서는 아카이브가 동일 출처 iframe으로 HTML을 연다. fragment가 `#ba_network=1`이면 자체 싱글 초기화를 실행하지 말고 `window.BAStandaloneNetwork`에 아래 API를 노출한다. 아카이브는 방·좌석·통신·캐릭터·전적만 연결하며 게임 UI/CSS/아트를 수정하지 않는다.
- `version:1`, `viewFor(state,seat)` (JSON, 해당 좌석 공개 가능 정보만), `mount({players,seat,net,finish,onExit,presentPlayer})` (인스턴스 반환), `status(message)`, `setRetry(fn,label)`, `destroy()`를 제공한다. 반환 인스턴스에는 `replacePlayer(seat,player)`, `destroy()` 제공. 전달받은 `seat`를 내 자리로 사용하며 인간을 0번으로 가정하지 않는다.
- 방장만 완전한 상태·덱·난수·AI를 보유한다. `net.onMove((seat,move)=>boolean)`에서 의도·실제 좌석 소유권·차례·단계·자원·규칙·입력값을 검증하고 적용 후 `net.publish(state)`. 손님은 `net.view` 초기값 및 `net.on('view',...)`로 렌더링, 행동은 `net.move(move)`만 전송한다. 중복/오래된 revision/부정행동 거절 처리; 다른 손패·덱 순서는 전송 금지. 손님은 독자적인 엔진 진행이나 AI 실행 금지.
- 끊김 시 입력 차단 및 상태 표시, 방장은 해당 좌석을 AI 대타로 변경하고 게임을 지속한다. 재접속은 원래 좌석의 개인 토큰과 최신 상태로 복구한다. 방장 브라우저 종료/새로고침 복구 및 멀티 자동저장은 현재 공통 전송 범위 밖이므로 지원한다고 표시 금지.
- 종료 시 실제 전체 순위를 방장 `finish(result)`에 1회 전달한다. 공통 어댑터가 참가자들에게 결과를 보내고 방장 전적·업적 및 가족 개인 기록을 처리한다. 손님은 일반 전적을 별도로 저장하지 않는다. 중복 저장 금지 및 실패 재시도 제공.
- 제출 전 반드시 해당 게임 실제 브라우저에서 **방 만들기 → 참가 → 시작 → 모든 인간 자리 조작 → 상태 동기화 → 종료 → 결과·전적·업적 반영** 검증. 2인 및 지원 최대 인간 수, AI 혼합, 부정행동·다른 좌석 비공개, 끊김·대타·재접속을 실제 HTML 엔진으로 테스트한다. 온라인과 로컬 각각 검수하고 미실행 환경/한계를 명시한다. 단순 연결 버튼과 레거시 JS 테스트만으로 합격 금지.
- 제출물: 독립 HTML, 등록 항목(`standaloneNetwork:1`, `net:{guests:1,multiGuests:3}` 예시; 최대 인원에 맞춤), 해당 게임 `tests/<id>.net.test.mjs` 및 `tests/<id>.net.browser.py`와 실제 테스트 결과. 공용 전송 코드를 게임마다 재구현하거나 게임 UI를 SDK 모듈로 변환하지 않는다.

## 3. 개발 표준 순서 및 제출물

1. 게임 선택, 전체 규칙·카드 효과·옵션·예외 구현 가능성 확인.
2. 모바일 목표 시안 확정.
3. 게임 엔진·AI·게임별 UI/효과·완성 아트 내장.
4. 실제 독립 HTML로 플레이 및 개선. 브리지·멀티플레이까지 작업. 전체 규칙, 시작 전 인원·캐릭터·난이도 선택 및 실제 동일 배정, 종료, 점수, AI, 입력, 모바일/태블릿/PC, 효과, 성능, 지원 연결 검수.
5. 완성 HTML에서 준비 화면 → 시작 → 선택과 동일한 인원·캐릭터·난이도 → 새 게임 시 준비 화면 복귀, 브리지 미리보기/정식 실행, 이미지 누락 fallback, 1판 결과 저장 및 업적 갱신, 동일 결과 재시도/중복 방지 확인. 멀티플레이 필수 검수 통과 후 사용자 최종 승인 이후만 운영 등록.
6. Gemini 제출물: 완성 HTML 한 개(필요 시 소유 파일), 등록 항목 1개, 해당 게임 browser 및 네트워크 native/browser 검수 테스트와 자체 엔진 검수 결과, §4-1의 validation.json 및 등록용 manifest.json. 별도 JS 변환, 아트 JSON, 공용 SDK 복제본, 전체 등록부, precache를 제출하지 않는다.
7. 통합 담당은 최신 main 기준 파일 그대로 등록·배포. 게임 화면·아트·규칙·AI를 임의 수정하지 않는다. 등록 ID·기존 기록 보존. 실패·미검증은 개발 담당에게 반려하고 통합 담당이 수정하지 않는다.

등록 예시(신규 HTML-only):
```json
{
  "id": "my-original-game",
  "name": "게임 이름",
  "version": "1.0.0",
  "compatVersion": 1,
  "players": {"min": 2, "max": 4},
  "standaloneHtml": "standalone/my-original-game/index.html",
  "standaloneNetwork": 1,
  "net": {"guests": 1, "multiGuests": 3}
}
```
등록 정보에는 실제 category/desc/minutes/tags 등 목록 표시 정보도 제공한다. `file`은 레거시 JS 모듈이 실제로 필요한 경우에만 사용한다. HTML-only는 레거시 SDK turn-runner 대신 자체 규칙·AI·멀티플레이 계약 및 브라우저 검수를 제출한다. 하위 문서의 JS 전용 gate는 레거시용이다. 일반 DB 및 호스트의 기존 게임 호환은 유지한다.

## 4. 최종 품질 및 등록 검사

- 기존 수준의 규칙·AI 검증은 게임 자체 엔진에서 수행하고 검수 결과를 명시한다. 브라우저 실제 모양·조작·종료 결과가 사용자 승인본과 일치해야 한다.
- Galaxy S25 Ultra 세로 기준, 가독성·카드 비율·터치 영역·효과·성능을 실제 검수. 필요 없는 공간, 잘림, 강제 공용 UI 금지. 효과 OFF와 유효 입력 보장.
- 통합 담당은 [체크리스트](SDK-NEW-GAME-CHECKLIST.md), [릴리스 게이트](../../docs/SDK-RELEASE-GATE.md)에 맞춰 최신 main의 대상 등록만 변경한다. 기존 게임/영구 ID/자산 ID/저장 스키마/프로토콜 보호. 새 게임의 HTML은 최초 진입 시 내려받아 캐싱; 전체 배포 시 자동 선다운로드하지 않는다. 첫 실행에는 네트워크 필요.
- 문법·브라우저·종료 기록·업적·캐릭터 검수는 개발 담당이 납품 전에 완료한다. 통합 담당은 §4-1의 제출 증빙·무결성·등록/캐시 지문 및 실제 Pages 배포 상태만 확인한다.
- 사용자 승인 없는 신규 MD 작성/코드 배포 및 타 게임 일괄 변경 금지.

## 4-1. 개발 담당자 단독 기술 검수 및 무수정 납품 (2026-12-25 추가 개정)

- 개발 담당(Gemini 등)은 개발, 테스트 환경 구성, 기술 검수, 실패 원인 수정, 재검수, 최종 납품까지 전담한다. 사용자는 재미·UI·AI 체감과 최종 플레이만 승인한다. 통합 담당(GPT/Antigravity)은 검수 완료품의 원형 등록·배포 담당이며 반복 AI 코드 분석, SDK 연결, 네트워크 보완, 디버깅을 하지 않는다.
- 반드시 최신 main의 실제 호스트, registry, 데이터 브리지 V1, 네트워크 V1 및 현재 서버 계약을 고정 SHA로 확보하고, 임시 작업 사본에 후보 HTML과 등록 항목만 배치한다. 운영 main을 테스트용으로 수정하지 않는다. 허용된 데이터 브리지/공통 통신 의존성은 유지하되 UI·게임 SDK는 내장한다. 계약·필수 환경을 확보하지 못하면 미검증/반려 상태로 보관한다.
- 최종 HTML 자체의 실제 규칙 엔진으로 모든 지원 인원·난이도·옵션 조합별 시뮬레이션을 수행한다. 기본 권장 100판/인원·난이도 조합, 고정 seed와 무작위 seed를 포함하고 장시간 게임은 축소 이유·실제 판수를 명시한다. 불법 행동, 점수/순위, 종료, 교착, 좌석별 승률 및 AI 난이도 차이를 확인하고 0건의 치명적 오류를 요구한다. 복제 엔진이나 보고서 작성만으로 통과 처리하지 않는다.
- 실제 브라우저로 독립 미리보기 및 실제 Archive 경로(준비 화면 → 동일 인원·난이도·캐릭터·좌석 → 시작 → 종료 → 전적/업적 저장 성공 → 새 게임/나가기)를 각각 검증한다. 저장 실패 재시도·중복 방지, 누락 이미지 fallback, 타이머/구독 정리, 콘솔 및 네트워크 오류, 모바일·태블릿·PC 조작을 확인한다.
- 2인 이상 게임은 실제 호스트와 해당 HTML을 사용하여 온라인(현재 Worker)과 로컬(WebRTC) 각각 2인·지원 최대 인간 수·AI 혼합 방을 검증한다. 방 생성/참가/시작, 모든 인간 좌석의 실제 입력, 방장 권위 상태 동기화, 비공개 정보 차단, 잘못된/중복/오래된 행동 거절, 이탈/AI 대타/재접속, 종료와 전적·업적의 정상 저장을 확인한다. 모의 전송 테스트와 실제 서버/브라우저 테스트 결과를 분리한다. 공통 계약상 미지원인 방장 새로고침 복구 등은 지원한다고 표시하지 않는다. 실제 연결 미실행은 필수 항목 미검증이며 납품 불가다.
- 제출물은 최종 index.html, 등록 항목 1개(등록용 manifest.json), 기존 지정 native/browser 테스트, 시뮬레이션 결과 및 validation.json이다. validation.json에는 gameId/version, baseCommit(검수 호스트 SHA), htmlSha256, 지원 인원·모드, 실행 환경·명령·테스트 파일·seed·판수, 항목별 PASS/FAIL/NOT_RUN/N/A 및 근거 로그를 기록한다. N/A는 계약상 비적용인 항목만 사유와 함께 허용한다. 사용자 플레이 승인 여부도 별도 기록한다. 비밀과 개인 데이터는 포함하지 않는다.
- 모든 필수 항목 PASS 및 사용자 승인 완료 후에만 최종 납품한다. HTML/등록 항목 또는 관련 호스트 계약 변경 시 영향을 받는 검수 결과를 갱신한다. 실행 불가 환경은 성공으로 꾸미지 말고 필요한 환경을 확보한 뒤 개발 담당이 재검수한다.
- 통합 담당은 제출물 존재·해시·등록 ID/경로·검수 상태·기준 SHA의 관련 호스트 계약 변경 여부와 사용자 승인만 간단히 대조한다. 기존 자동 CI/캐시 지문 검사와 배포 확인은 유지하되 AI 중복 검수 및 전체 재시뮬레이션은 기본 절차에서 제외한다. 실패·누락·계약 변경이면 원인과 함께 개발 담당에게 반려한다. 게임 소스 수정·재작성·임의 보완 금지. 신규 게임 등록 정보 및 필요한 캐시 지문 외 기존 코드 변경 금지.
- 공통 검수 자동화가 없는 항목은 개발 담당자가 실제 실행하여 증빙한다. 자동화가 구축되어 있다고 가정하지 않는다. 검수 결과만으로 미실행 테스트를 통과 처리하지 않는다.

## 5. Google Drive 개발 킷 및 Gemini MD

- 공식 최신 킷: [01. Board Archive / 06. Gemini 개발 킷](https://drive.google.com/drive/folders/1i6G78bhhWV0A0ft8QfwL0lnwV0TLteP4). GitHub main 기준 SHA와 일치하는 최신 MD·패키지만 사용.
- Gemini가 추가하는 자체 지침·작업 기록·인계·검수 MD는 [Gemini MD](https://drive.google.com/drive/folders/1zOZEJgJNUHMAb-zNrhdPvX8y5TxgeamD)의 `Gemini-MD.md` 한 파일에 누적한다. 공식 MD를 독단적으로 덮어쓰거나 다른 위치에 새 파일을 만들지 않는다.
- 배포용 패키지에는 기존 SDK 참고 소스, 새 데이터 브리지, 실제 HTML 예제 및 검수 테스트를 포함한다. 개인 자산·비밀·개인 저장 데이터 포함 금지. Drive 권한 문제나 최신 SHA 불일치는 명시한다.

## 6. 레거시 및 참고 자료

기존 모듈 규격과 엔진별 상세 설명은 [V2.1 이전 고정 SHA](https://github.com/darkru2004/Boardarchive/blob/01825b4baf825b6ea81bb1fdf2384d6c7f36e4d1/sdk/docs/SDK-1.0-DEVELOPMENT.md)에 보존한다. 신규 HTML의 런타임 요구사항이 아니다.
- [AI 게임 제작 규칙](../../docs/AI-GAME-RULES.md) — 기존 일반 품질 및 보호 규칙. V2.3이 충돌 항목보다 우선.
- [아트 규격](ART-STANDARD.md) — 권한·품질·레거시 자산 관리.
- [멀티플레이](MULTIPLAYER-STANDARD.md) — 신규 2인 이상 게임 필수 적용.
- [구조 지도](../../docs/STRUCTURE-MAP.md), [인수인계](../../docs/HANDOFF.md).
