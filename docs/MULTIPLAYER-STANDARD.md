# 멀티플레이 2.0 개발 표준 (2026-12-04)
이 문서는 과거 Wi-Fi 1:1 연결 지침보다 우선한다. 신규 게임 및 기존 게임 연결 이식 전 최신 main과 이 문서를 확인한다.

- 사용자 UI 표준 명칭: 멀티플레이, 멀티플레이 참가, 멀티플레이 방 만들기. 전송 방식은 온라인(인터넷, 외부망)과 로컬(동일 네트워크)로 구분. Wi-Fi/WIFI/와이파이 대전은 기존 코드·과거 기록 외에 새로 표시하지 않는다. 참가자, 방장, AI 대타, 재접속 용어 사용.
- 공용 홈·준비 UI: src/netui.js의 openMultiplayerJoin/openMultiplayerHost. 온라인 src/online-ui.js, core/online-link.js, core/online-lobby.js, 로컬 src/netroom.js/core/multiplayer.js. 별도 통신/방 UI나 구형 패키지/리본 연동을 새로 만들지 않는다.
- 서버: https://boardarchive-multiplayer.darkru2004.workers.dev, 배포 브랜치 feature/online-relay. 온라인은 WSS 중계, 로컬은 WebRTC 직접 연결. 연결 방식은 게임 코드와 무관. 인증 정보/방 번호 구분. 온라인 슬롯은 서버 자동 할당, 게임 자리와 별도 매핑. 방장은 승인된 참가자 확정 후 시작하고 빈 자리를 AI로 채운다.
- 최대 인간 4명(방장 1+참가자 최대 3). 전체 게임 인원은 원작 min/max 유지. 2인 전용은 2명. 목록 등록 시 net.guests의 기존 1:1 호환 의미를 유지하고, 3명 참가자 동시 지원 검증 후 net.multiGuests:3을 추가. 기존 아줄의 net.guests:3도 공용 UI에서 지원. meta.net과 index의 지원 정보 검토, 실제로 검증된 인원만 노출.
- 공용 계약: meta.net, viewFor(state,seat), ctx.net.role, ctx.net.isRemote(seat), ctx.net.onMove, publish, end, note. 방장만 state와 RNG를 소유. 손님은 view만 렌더링하고 move만 송신. 손님별 비공개 정보 및 이벤트 제거, 게임/규칙/프로토콜 호환 검사. private state나 전체 덱, 인증 토큰을 로그/초대 링크에 넣지 않는다.
- 반드시 모든 참가자 좌석 독립 관리. 첫 손님만 가정하거나 단일 remoteSeat에 의존하지 않는다. 좌석별 합법 수/행동 순번/phase/동시 선택 검증. 이전 연결의 지연·중복 행동 거절.
- 이탈은 ctx.net.on('lost',seat), 복귀는 ctx.net.on('restored',seat). core/runner.js의 createTakeoverManager로 실제 캐릭터 AI가 같은 runtime player 객체를 이어받는다. 게임 상태 유지, AI 확정 행동 보존, 이전 예약 AI·입력 제거, 복귀 시 isRemote로 다시 판단. 필요한 경우 net.refreshState(state), 화면 갱신과 schedule 재호출. 여러 참가자 동시 이탈·재접속 테스트. 손님 재접속은 공용 실행기에서 처리하며 개별 서버 호출 금지.
- 결과/기록은 방장 기기, 원래 참가자 remote 기록과 대타 이력 유지. 멀티플레이 자동 저장 미지원. 방장 재연결/새로고침 복구는 미구현, 지원한다고 표시 금지.
- 신규 이식 완료 조건: 싱글 회귀, 2/3/4 인간(가능한 인원)+AI, 좌석별 정보 보호, 잘못된/지연된/동시 수, 연결 종료/대타/복귀, 확장 모드, 모바일/PC UI, 최신 main 병합 및 precache 갱신. 엔진 모의검증과 실제 로컬/외부망 브라우저 실전 검증은 별도 기록. 실제 미검증 기능은 베타로 기록. 기존 tests/four-player-games.test.mjs, tests/takeover.test.mjs, tests/reconnect.test.mjs, tests/online-integrated.test.mjs를 참고한다.
- UI: 조건부 요소는 h() 또는 배열에서 null/undefined/false 제거 후 native replaceChildren/append 호출. 데이터 누락은 공백/대체 문구로 표시, literal null/undefined 금지. 공용 모달/버튼/테마 역할 사용, 좁은 화면 가로 넘침 및 중복 모달 검증.
- 등록 및 지원 인원은 최신 `games/index.json`과 meta.net을 확인한다. 과거 검수는 아래 이력 링크 참조. 실기·실제 서버·모의 네트워크를 구별한다.

## 연결 검수 계약
2026-12-05 검수 설계 기준; 등록 수는 현행 registry 사용.
- Native registered engine matrix, variants, takeover, private views, invalid moves, TTR dedicated map/person-count checks; actual results come from CI, not this plan.
- Common mock protocol, simultaneous picks, reconnect, wrong credential rejection, disconnect isolation.
- One real production Worker WSS room with four clients in Chromium, using candidate core modules under the permitted Pages origin. Room is temporary and closed on completion/failure. Tests shared transport and game-session projection with synthetic hands, not actual UNO game UI or separate physical devices. No room code or credential is logged.
- Still separate: complete per-game UI multiplayer sessions, physical cross-network devices, sustained real-world network quality, actual bot scheduler in every mounted game. Host page reload or connection migration remains unsupported. No support expansion based on this audit.

## 과거 검수 기록
- [SDK-CONNECTIVITY](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/SDK-CONNECTIVITY.md)
- [ONLINE-INTEGRATED](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/ONLINE-INTEGRATED.md)
- [ONLINE-REGRESSION](https://github.com/darkru2004/Boardarchive/blob/0d5e5fa00c866dae8243abe82ecf5865c35a2b5e/docs/ONLINE-REGRESSION.md)
