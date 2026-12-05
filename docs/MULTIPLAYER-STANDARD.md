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
- 기준 현재 등록 15종: 노땡스!(4인간), 킹도미노(4인간), 스플렌더(4인간), 폭발 고양이(4인간), 우노(4인간), 더 게임(4인간), 스시고!(4인간), 플립 7(4인간), 스카이조(4인간), 라마(4인간), 젝스님트(4인간), 포인트 샐러드(4인간), 퀵스(4인간), 패치워크(2인간), 아줄(4인간). 새 게임은 목록을 최신 main에서 재조회한다. 180판 엔진 검수 및 45회 대타·복귀는 docs/ONLINE-REGRESSION.md 참조; 외부망 실기기 검증과 방장/새로고침 복구는 남아 있다.

## 연속 재대결 (공용 엔진)
- 결과창에서 방장과 현재 연결된 인간 참가자 모두가 한 판 더를 선택하면 자동 시작한다. 준비 취소 가능. 기존 방 번호, 링크, 좌석, 난이도, AI 캐릭터를 유지하고 새 게임 상태·RNG·전적 ID를 만든다. 이탈한 참가자는 다음 판에 AI로 교체한다. 남은 인간 참가자가 없으면 기존 설정 화면 또는 홈으로 돌아간다.
- hello의 선택적 rematchVersion:1을 양쪽이 지원하는 연결만 연속 재대결을 제공한다. 구버전과 리본은 첫 판을 기존 방식으로 진행하고 새 방으로 재대결한다. 재대결 이후 메시지에 round를 붙이고 이전 경기 메시지는 거절한다. 기존 프로토콜 버전/게임 규칙/자산 ID를 변경하지 않는다.
- 경기 종료와 링크 종료를 분리한다. 방장은 기록 저장 뒤 준비할 수 있다. 준비 완료 후 기존 세션 이벤트를 해제하고 링크만 다음 경기로 넘긴다. 새 경기에는 새 재접속 토큰과 독립된 기록을 발급한다. 결과 화면 중 이탈한 좌석은 다음 경기의 AI 좌석이 되며 이전 경기 재접속은 지원하지 않는다.
- 검수: core/netplay.js의 반복 경기·구버전·이탈·오래된 입력 테스트, 기존 멀티플레이 및 재접속 회귀, 실제 온라인/로컬 브라우저 실기기 검증은 별도 수행한다.

- 선택형 게임은 방장 ctx.rememberRematchOptions(options)로 실제 선택한 설정만 기록하고 ctx.rematchOptions로 다음 판에 전달받아 기존 시작 함수를 자동 실행한다. 킹도미노(크기/변형), 더 게임(모드/전문가+), 플립7, 퀵스, 아줄, 티켓 투 라이드(지도)가 적용 대상이다. 규칙과 초기 상태 생성 함수는 수정하지 않는다.
