# 멀티플레이 2.1 개발 표준 (2026-12-25)

## 신규 독립형 HTML (V2.3 필수)
신규 2인 이상 게임은 [최상위 개발 표준 2-1](SDK-1.0-DEVELOPMENT.md#2-1-독립-html-멀티플레이-v1-2인-이상-필수)의 독립 HTML 계약을 준수한다. HTML/아트/규칙은 자체 소유하고 방장·손님 연결과 기록만 [standalone-network.js](../../platform/src/standalone-network.js)로 통합한다. 온라인 및 로컬 방의 실제 시작·행동·종료·전적·업적·대타·복귀 검증이 최종 완성 조건이다. 개발 담당이 실제 최신 호스트와 서버를 사용하여 모든 필수 검수와 오류 수정까지 마치고 최상위 표준 §4-1의 증빙을 납품한다. 통합 담당은 중복 AI 검수·네트워크 보완 없이 배포만 하고 미검증 후보는 반려한다. 아래 기존 모듈 규격은 레거시 참고이며 UI 모듈 변환을 요구하지 않는다.

## 공통 전송 정책
이 문서는 과거 Wi-Fi 1:1 연결 지침보다 우선한다. 신규 게임 및 기존 게임 연결 이식 전 최신 main과 이 문서를 확인한다.

- 사용자 UI 표준 명칭: 멀티플레이, 멀티플레이 참가, 멀티플레이 방 만들기. 전송 방식은 온라인(인터넷, 외부망)과 로컬(동일 네트워크)로 구분. Wi-Fi/WIFI/와이파이 대전은 기존 코드·과거 기록 외에 새로 표시하지 않는다. 참가자, 방장, AI 대타, 재접속 용어 사용.
- 공용 홈·준비 UI: `platform/src/netui.js`의 openMultiplayerJoin/openMultiplayerHost. 온라인 platform/src/online-ui.js, sdk/core/online-link.js, sdk/core/online-lobby.js, 로컬 `platform/src/netroom.js`/`sdk/core/multiplayer.js`. 별도 통신/방 UI나 구형 패키지/리본 연동을 새로 만들지 않는다.
- 서버: https://boardarchive-multiplayer.darkru2004.workers.dev, 배포 브랜치 feature/online-relay. 온라인은 WSS 중계, 로컬은 WebRTC 직접 연결. 연결 방식은 게임 코드와 무관. 인증 정보/방 번호 구분. 온라인 슬롯은 서버 자동 할당, 게임 자리와 별도 매핑. 방장은 승인된 참가자 확정 후 시작하고 빈 자리를 AI로 채운다.
- 최대 인간 4명(방장 1+참가자 최대 3). 전체 게임 인원은 원작 min/max 유지. 2인 전용은 2명. 목록 등록 시 net.guests의 기존 1:1 호환 의미를 유지하고, 3명 참가자 동시 지원 검증 후 net.multiGuests:3을 추가. 기존 아줄의 net.guests:3도 공용 UI에서 지원. meta.net과 index의 지원 정보 검토, 실제로 검증된 인원만 노출. 미구현은 meta와 등록 항목에서 net 지원을 선언하지 않는다. AI 인원수는 인간 연결 지원과 별개다.
- 공용 계약: meta.net, viewFor(state,seat), ctx.net.role, ctx.net.isRemote(seat), ctx.net.onMove, publish, end, note. 방장만 state와 RNG를 소유. 손님은 view만 렌더링하고 move만 송신. 손님별 비공개 정보 및 이벤트 제거, 게임/규칙/프로토콜 호환 검사. private state나 전체 덱, 인증 토큰을 로그/초대 링크에 넣지 않는다.
- 반드시 모든 참가자 좌석 독립 관리. 첫 손님만 가정하거나 단일 remoteSeat에 의존하지 않는다. 좌석별 합법 수/행동 순번/phase/동시 선택 검증. 이전 연결의 지연·중복 행동 거절.
- 이탈은 ctx.net.on('lost',seat), 복귀는 ctx.net.on('restored',seat). `sdk/core/runner.js`의 createTakeoverManager로 실제 캐릭터 AI가 같은 runtime player 객체를 이어받는다. 게임 상태 유지, AI 확정 행동 보존, 이전 예약 AI·입력 제거, 복귀 시 isRemote로 다시 판단. 필요한 경우 net.refreshState(state), 화면 갱신과 schedule 재호출. 여러 참가자 동시 이탈·재접속 테스트. 손님 재접속은 공용 실행기에서 처리하며 개별 서버 호출 금지.
- 결과/기록은 방장 기기, 원래 참가자 remote 기록과 대타 이력 유지. 멀티플레이 자동 저장 미지원. 방장 재연결/새로고침 복구는 미구현, 지원한다고 표시 금지.
- 신규 이식 완료 조건: 싱글 회귀, 2/3/4 인간(가능한 인원)+AI, 좌석별 정보 보호, 잘못된/지연된/동시 수, 연결 종료/대타/복귀, 확장 모드, 모바일/PC UI, 최신 main 병합 및 precache 갱신. 엔진 모의검증과 실제 로컬/외부망 브라우저 실전 검증은 별도 기록. 실제 미검증 기능은 베타로 기록. 기존 tests/four-player-games.test.mjs, tests/takeover.test.mjs, tests/reconnect.test.mjs, tests/online-integrated.test.mjs를 참고한다.
- UI: 조건부 요소는 h() 또는 배열에서 null/undefined/false 제거 후 native replaceChildren/append 호출. 데이터 누락은 공백/대체 문구로 표시, literal null/undefined 금지. 공용 연결 준비·방 UI는 유지하되 게임 내부 모달/버튼/테마 디자인은 V2.0 전용 디자인 사용, 좁은 화면 가로 넘침 및 중복 모달 검증.
- 역사적 기준(2026-12-04) 등록 15종: 노땡스!(4인간), 킹도미노(4인간), 스플렌더(4인간), 폭발 고양이(4인간), 우노(4인간), 더 게임(4인간), 스시고!(4인간), 플립 7(4인간), 스카이조(4인간), 라마(4인간), 젝스님트(4인간), 포인트 샐러드(4인간), 퀵스(4인간), 패치워크(2인간), 아줄(4인간). 새 게임은 목록을 최신 main에서 재조회한다. 180판 엔진 검수 및 45회 대타·복귀는 docs/ONLINE-REGRESSION.md 참조; 외부망 실기기 검증과 방장/새로고침 복구는 남아 있다.


## SDK stage 6 — connection regression
2026-12-05. Latest registry observed 16 active network titles, 15 up to four humans and Patchwork two. Ticket to Ride is now included. No game rule, AI, UI, protocol, server, or asset changes.
- Native registered engine matrix, variants, takeover, private views, invalid moves, TTR dedicated map/person-count checks; actual results come from CI, not this plan.
- Common mock protocol, simultaneous picks, reconnect, wrong credential rejection, disconnect isolation.
- One real production Worker WSS room with four clients in Chromium, using candidate core modules under the permitted Pages origin. Room is temporary and closed on completion/failure. Tests shared transport and game-session projection with synthetic hands, not actual UNO game UI or separate physical devices. No room code or credential is logged.
- Still separate: complete per-game UI multiplayer sessions, physical cross-network devices, sustained real-world network quality, actual bot scheduler in every mounted game. Host page reload or connection migration remains unsupported. No support expansion based on this audit.

### 2026-12-06 연결 조사 기록 (현재 지원 수는 registry 확인)
- Source inventory: main `d36bfb10`; games/index.json: 43 active entries, 22 network registrations (19 up to four humans, Patchwork and both Duel titles up to two). Registration is not live certification. Six additions since the 16-title audit: Yahtzee, Draftosaurus, Seven Wonders Duel, Duel Middle-earth, Cascadia and Can't Stop.
- The registered and takeover engine matrices discover network entries dynamically. Run their current native CI plus actual per-game browser sessions; do not reuse the historic 180-game result as certification for new titles.
- Recovered the private LAN signaling regression from retired PR #19 into tests/reconnect.test.mjs: distinct retry namespaces/keys, wrong credential isolation, stale request rejection and cancellation. No production traffic or protocol changes. Execution results must come from CI.
- PR #110 rematch is unmerged and conflicts with current main. Historic native and browser jobs passed, but offline manifest intake failed (run 47523408073). Reconcile against current host lifecycle, family profiles, host dice settings and scoped resources; rebuild the exact manifest, then run high-risk predeployment checks. Do not merge stale branch wholesale.
- Separate outstanding certification: physical cross-network devices, mobile suspension/reconnect, actual mounted bot schedulers, rematch and full-game per-title UI. Host reload recovery remains unsupported.

- First run 47627819053: protocol passed including recovered signaling; 22-title takeover matrix passed 66/66; the four-player matrix stopped at Cascadia because its fixture supplied unsupported scoring mode `base`. Correct the fixture to official scoring set A, keep every game and existing seed/configuration. Rerun before certification.


## S4 공용 좌석 V2
- 온라인·로컬 방장 준비 화면 공통 좌석 설정: 분산(기본), 랜덤, 직접 교환, 다시 배치. 인간끼리 인접 금지(선택) 적용 시 원형 좌석 양 끝 포함 인접 0을 강제. 인간 H명에는 총 2H석 이상 필요(인간 1명 예외). 불가능한 구성은 시작 차단/안내, 2~3인 옵션 비활성. 직접 교환도 제약 준수.
- 실제 준비된 참가자 슬롯의 정렬 순서와 guest ID를 분리. 참가자 구성 변경 때만 좌석 재생성; 게임 시작 이후 좌석 고정. 참가자 재연결·대타·가족 배지·상성은 확정 좌석 기준. 전송/Worker/게임 규칙 변경 없음. 로컬도 연결 완료 후 방장이 시작 버튼으로 확정. UI 번호는 원형 게임 좌석 순서이며 개별 게임의 시각 배치 및 방향은 게임 규칙을 따른다.
- 본 작업은 AI 작업과 분리한 브랜치에서 진행. 공용 엔진 및 모의 연결 매핑 검증, 실제 전체 게임/UI 실기 및 배포 전 상태는 별도로 보고.
