# BOARD ARCHIVE — 기술 검수·납품·배포 게이트

[개발 표준](DEVELOPMENT.md) 및 [연동 계약](INTEGRATION.md)을 완료한 **실제 최종 HTML**만 검수한다. 개발 담당이 검수/수정/재검수까지 책임진다. 사용자 플레이 합격과 기술 합격을 별도 기록한다.

## 1. 개발 담당 기술 검수 및 무수정 납품

- 개발 담당(Gemini 등)은 개발, 테스트 환경 구성, 기술 검수, 실패 원인 수정, 재검수, 최종 납품까지 전담한다. 사용자는 재미·UI·AI 체감과 최종 플레이만 승인한다. 통합 담당(GPT/Antigravity)은 검수 완료품의 원형 등록·배포 담당이며 반복 AI 코드 분석, SDK 연결, 네트워크 보완, 디버깅을 하지 않는다.
- 반드시 최신 main의 실제 호스트, registry, 데이터 브리지 V1, 네트워크 V1 및 현재 서버 계약을 고정 SHA로 확보하고, 임시 작업 사본에 후보 HTML과 등록 항목만 배치한다. 운영 main을 테스트용으로 수정하지 않는다. 허용된 데이터 브리지/공통 통신 의존성은 유지하되 UI·게임 SDK는 내장한다. 계약·필수 환경을 확보하지 못하면 미검증/반려 상태로 보관한다.
- 최종 HTML 자체의 실제 규칙 엔진으로 모든 지원 인원·난이도·옵션 조합별 시뮬레이션을 수행한다. 기본 권장 100판/인원·난이도 조합, 고정 seed와 무작위 seed를 포함하고 장시간 게임은 축소 이유·실제 판수를 명시한다. 불법 행동, 점수/순위, 종료, 교착, 좌석별 승률 및 AI 난이도 차이를 확인하고 0건의 치명적 오류를 요구한다. 복제 엔진이나 보고서 작성만으로 통과 처리하지 않는다.
- 실제 브라우저로 독립 미리보기 및 실제 Archive 경로(준비 화면 → 동일 인원·난이도·캐릭터·좌석 → 시작 → 종료 → 전적/업적 저장 성공 → 새 게임/나가기)를 각각 검증한다. 저장 실패 재시도·중복 방지, 누락 이미지 fallback, 타이머/구독 정리, 콘솔 및 네트워크 오류, 모바일·태블릿·PC 조작을 확인한다.
- 2인 이상 게임은 실제 호스트와 해당 HTML을 사용하여 온라인(현재 Worker)과 로컬(WebRTC) 각각 2인·지원 최대 인간 수·AI 혼합 방을 검증한다. 방 생성/참가/시작, 모든 인간 좌석의 실제 입력, 방장 권위 상태 동기화, 비공개 정보 차단, 잘못된/중복/오래된 행동 거절, 이탈/AI 대타/재접속, 종료와 전적·업적의 정상 저장을 확인한다. 모의 전송 테스트와 실제 서버/브라우저 테스트 결과를 분리한다. 공통 계약상 미지원인 방장 새로고침 복구 등은 지원한다고 표시하지 않는다. 실제 연결 미실행은 필수 항목 미검증이며 최종 납품 불가다. 단, 아래 GitHub Actions가 해당 환경 검수를 실제 실행할 경우에만 후보 PR 제출이 가능하다.
- 제출물은 최종 index.html, 등록 항목 1개(등록용 manifest.json), 기존 지정 native/browser 테스트, 시뮬레이션 결과 및 validation.json이다. validation.json에는 gameId/version, baseCommit(검수 호스트 SHA), htmlSha256, 지원 인원·모드, 실행 환경·명령·테스트 파일·seed·판수, 항목별 PASS/FAIL/NOT_RUN/N/A 및 근거 로그를 기록한다. N/A는 계약상 비적용인 항목만 사유와 함께 허용한다. 사용자 플레이 승인 여부도 별도 기록한다. 비밀과 개인 데이터는 포함하지 않는다.
- 모든 필수 항목 PASS 및 사용자 승인 완료 후에만 최종 병합한다. GitHub가 맡은 3개 환경 검수는 후보 제출 시 NOT_RUN을 명시하고 실제 중앙 CI 결과로만 대체한다. HTML/등록 항목 또는 관련 호스트 계약 변경 시 영향을 받는 검수 결과를 갱신한다. 실행 불가 환경은 성공으로 꾸미지 말고 필요한 환경을 확보한 뒤 개발 담당이 재검수한다.
- 통합 담당은 제출물 그대로 후보 PR에 배치하고 자동 검수 결과·최종 사용자 승인만 확인한다. 자동 검수 실패/미실행 시 수정 없이 개발 담당에게 로그를 전달한다. 기존 자동 CI/캐시 지문 검사와 배포 확인은 유지하되 AI 중복 검수 및 전체 재시뮬레이션은 기본 절차에서 제외한다. 실패·누락·계약 변경이면 원인과 함께 개발 담당에게 반려한다. 게임 소스 수정·재작성·임의 보완 금지. 신규 게임 등록 정보 및 자동 생성된 영구 ID·캐시 지문 외 기존 코드 변경 금지.
- 공통 검수 자동화가 포함하지 않는 항목은 개발 담당자가 실제 실행하여 증빙한다. 검수 결과만으로 미실행 테스트를 통과 처리하지 않는다.

### GitHub 자동 납품 게이트 (V2.4 자동화 개정)

- 통합 담당은 Drive 원본을 별도 후보 브랜치/PR에 배치하고 main은 건드리지 않는다. 기존 SDK release의 **Standalone acceptance** 및 **SDK release gate** 모두 성공하기 전 병합 금지. AI 검수·재작성 금지. 저장소는 공개이므로 공개 배포 권한과 사용자 승인 범위를 확인한 파일만 후보 PR에 올린다.
- 신규 등록 항목에 `"acceptanceVersion":1`을 포함. `manifest.json`의 등록 항목 전체를 registry에 동일하게 추가하고 `tests/<id>.manifest.json`에도 동일한 원본을 배치한다. 이후 해당 게임의 HTML/등록/검수 변경도 자동 게이트 대상. 이전 게임은 신규 입고 규칙에 의해 소급 수정하지 않는다.
- 통합 담당은 등록 항목 추가/갱신 후 `node tools/permanent-ids.mjs --add`와 `node tools/build.mjs`를 순서대로 실행해 영구 ID/호환 버전 목록 및 캐시 지문을 자동 생성한다. 이 두 생성 산출물은 제출자가 수정하지 않는다. 게이트는 기준 SHA의 영구 ID 목록에 현재 등록 정보를 추가한 정확한 결과만 허용하며 삭제·호환 버전 감소·임의 변경을 거절한다.
- 필수 파일: `standalone/<id>/index.html`, `tests/<id>.manifest.json`, `tests/<id>.validation.json`, `tests/<id>.sim.test.mjs`, `tests/<id>.sim.report.txt`, `tests/<id>.browser.py`. 2인 이상은 `tests/<id>.net.test.mjs` 및 `tests/<id>.net.browser.py` 추가. 필요 시 승인된 게임 소유 아트 파일만 standalone 하위에 포함. 후보에는 공용 코드·워크플로·다른 등록 항목을 수정하지 않는다.
- `validation.json`: gameId, version, baseCommit, htmlPath, htmlBytes, htmlSha256, supportedPlayers, supportedOptions(영문/숫자/하이픈/밑줄 옵션 조합 ID 목록, 없으면 ["default"]), simulationMatrix(각 인원/difficulty/option별 {players,difficulty,option,seed,games,errors}; 기본 100판, 부족하면 reductionReason), userApproval.approved(사용자 최종 승인일 때만 true), checks 포함. difficulty는 easy/normal/hard/random, 순수 1인만 solo. 실제 HTML 규칙 엔진의 실행 테스트와 상세 결과를 제출한다.
- 개발자 checks의 jsSyntax, embeddedAssets, embeddedEngines, selfEngineSimulation(그리고 2인 이상 aiSkillTierVerification, nativeMultiplayerE2E)은 PASS 필수. 환경이 없는 경우 realBrowserArchiveHost/liveOnlineWorker/liveLocalWebRTC만 NOT_RUN 허용(후보 제출 전용). FAIL은 모두 반려. 순수 솔로의 멀티 항목은 N/A 가능. 미검증을 PASS라고 쓰지 않는다.
- 브라우저 제출물은 공통 실행기가 가져오는 **UI 드라이버 모듈**이다. `<id>.browser.py`에 `play_single(page,cfg)`, `<id>.net.browser.py`에 `play_network(frames,cfg)` 및 `reconnect(frame,cfg)` 구현. cfg는 gameId,count,mode 및 네트워크 humans,seats(각 frame에 대응하는 실제 좌석)를 포함. 드라이버는 실제 화면 버튼/카드/조작으로 완전한 판과 종료까지 진행하고 자체 UI·규칙·비공개 정보 검사도 수행한다. reconnect는 공용 상태 표시 후 게임 자체 재접속 버튼을 누른다. 자체 브라우저/서버 생성, HTML 바꿔치기, 모의 결과 저장, 직접 DB 쓰기 및 게임 대신 상태 조작 금지. 공통 검수기가 호스트 준비/방 생성/참가/실제 브라우저·RTC·Worker WSS/연결 끊김/복귀/각 손님의 실제 송신·revision·end/DB·업적·가족 전적을 독립 확인한다.
- native/simulation 테스트는 Node test runner로 실제 최종 HTML 엔진을 추출해 실행하며 빈 suite·skip·todo 금지. 시뮬레이션은 matrix의 각 행과 일치하는 Node test 이름 `sim:<players>:<difficulty>:<option>:<games>:<seed>`를 사용하며 해당 테스트가 실제 PASS해야 한다. 게임별 규칙/비공개 상태/부정행동/전체 AI 조합/모바일·태블릿 및 연출 검수는 개발자의 제출 테스트·근거가 책임지며, 공통 검수기가 그 모든 의미적 정확성을 자동 보증하지는 않는다.
- 로컬 WebRTC는 독립 Chromium 컨텍스트 + 격리 신호 중계 fixture로 실제 RTC 데이터를 확인한다. 물리적 기기 간 LAN/인터넷 품질 인증은 아니다. 온라인은 Pages 허용 Origin에서 후보의 원본 바이트를 로컬 fixture로 제공하고 실제 Worker WSS와 통신한다. 공개 운영 main에는 검사용 게임을 배포하지 않는다. 실패, 환경 장애 및 타임아웃은 합격으로 대체하지 않는다.

### 검수 증빙 체크리스트 (누락·실패 시 납품 금지)

- [ ] 최신 main 및 공식 Drive 킷 SHA 확인, 게임 선정과 사용자 승인 범위 기록.
- [ ] 전체 규칙·카드 효과·옵션·예외·AI 목표 및 모바일 UI 시안 확정.
- [ ] 게임 엔진·AI·자체 CSS·카드/조작/FX/SFX 및 권한 있는 게임 아트를 독립 HTML에 내장.
- [ ] 공용 UI/기능 SDK, 공용 테마, 별도 아트 JSON 필수 의존성 없음.
- [ ] 기존 아카이브 준비 화면에서 인원·AI 난이도·캐릭터 배정/선택 후 시작. 선택 그대로 전달(재추첨 금지); 정식 직접 진입/새 게임은 준비 화면으로 복귀.
- [ ] 데이터 브리지 V1: 실제 캐릭터 ID·성향·대사·프로필, 이미지 없는 경우 fallback. 종료 결과 ranking/coop, 실제 저장 성공, 업적 갱신 및 중복 재시도 확인.
- [ ] 온라인·로컬 멀티플레이: 방 생성/참가/인원/좌석/시작 → 모든 실제 인간 행동 → 방장 권위 동기화 및 개인 손패 보호 → 종료·방장 전적/업적 및 가족 개인 전적 저장. 2인/최대 인간/AI 혼합, 거절·중복 입력·대타·재접속 검사. solo 전용만 제외.
- [ ] 실제 HTML 기반 native/browser 멀티플레이 테스트 및 실행 결과 제출. GitHub 환경 검사 위임 시 NOT_RUN으로 표기하고 자동 실행 결과 확인.
- [ ] 실제 UI·인원·규칙·AI·플레이·모바일/PC·태블릿·효과·이미지 검수, 사용자 최종 승인.
- [ ] 실제 HTML 시뮬레이션(인원·난이도·옵션별), 실제 Archive 호스트와 온라인/로컬 브라우저 검수 완료. 개발자 미실행 환경 검사 3종은 GitHub 성공으로만 충족.
- [ ] 독립 HTML 원본, 등록용 manifest.json, 실제 native/browser 검수 테스트, simulation 결과 및 validation.json(HTML SHA-256/기준 SHA/환경/명령/seed/판수/PASS·FAIL·NOT_RUN·N/A/로그/사용자 승인) 제출. 전체 registry/SDK/캐시 덮어쓰기 금지.
- [ ] 대상 ID의 standaloneHtml 경로·파일 무결성·기존 전적 및 타 게임 보호 확인. HTML-only는 legacy JS를 요구하지 않되 2인 이상 게임은 standaloneNetwork 및 net 등록 필수.
- [ ] 검수 증빙 및 원본 해시 일치, 정확한 캐시 지문 및 등록 확인, main 병합·Pages 성공 SHA·실행 URL 보고. 미실행·실패는 합격 처리 금지.

### AI 성능 증빙

- 기존 AI 난이도 개편은 인접 Lv.2~10 비교를 우선하고 전체 36쌍·중립 성향/실제 캐릭터 대진·좌석 순환·동일/독립 seed, 게임 RNG와 봇 RNG 분리. 초기 표본 계획 1,000판/게임, 미실행 및 통계적 한계 명시. 원래 기준보다 하향 금지. 승률·점수·순위·판단 품질 및 전략 행동, 고수 퇴행 여부 평가. 팀/솔로/역할형은 성공률/기여도 등 적절한 지표 적용. 인간형 보호 대상은 관측만.

## 2. 통합 담당 및 기존 CI



- 신규 게임은 V2.3의 독립 HTML 완성, 전용 아트 적용, 사용자 플레이 및 최종 승인을 충족해야 한다.
- 개발 담당이 위 §1에 따라 모든 기술 검수·시뮬레이션·실패 수정·재검수를 완료한다. 전체 규칙·예외·점수·종료·AI, 자체 엔진 인원별 검수(레거시 모듈은 기존 200판 계약), 브라우저 및 모바일 터치·태블릿·PC, 성능·FX·SFX, 2인 이상 게임의 온라인·로컬 방 생성/참가/실제 플레이·종료·전적 및 업적·동기화·대타·재접속을 검수한다.
- 통합 담당은 승인 후 검수 보고서의 전체 필수 PASS/사용자 승인, HTML 원본 해시·등록 ID·경로·기준 SHA의 계약 변경·캐시 지문·최신 main 충돌 및 보호 규칙만 확인한다. JSON 설치 및 모듈 검사는 레거시 전용이다.
- 외부 AI 후보는 [개발 표준](DEVELOPMENT.md)의 고정 SHA/독립 HTML·등록 항목만 통합한다. 실제 브리지 결과 저장·멀티플레이는 내장 GitHub gate가 검증하며 개발 담당은 원본 화면과 실행 가능한 게임별 드라이버/native 검수 증빙을 제출한다. 통합 담당은 반복 AI 코드 검수나 게임 수정 없이 등록·배포만 수행한다. 실패/누락은 개발 담당에게 반려한다. 전체 index·공용 SDK·precache 덮어쓰기 금지. 독립 HTML 및 단위 테스트 합격만으로 정식 통합 합격 처리하지 않는다.
- 일반 수정은 승인 범위의 품질 및 안전 검사 후 병합한다. S1 동결 및 고위험 경로 보호를 유지한다. 실패·미실행을 합격 처리하거나 CI를 우회하지 않는다.
- 문서만 변경할 때도 문서 정책·링크·빌드 입력 지문을 확인한다.

### 병합 이후

- 승인된 main SHA의 Pages 배포 성공 및 등록 경로 및 배포 산출물 확인을 수행한다. 게임의 기록 연결 실검수는 개발 담당의 사전 증빙으로 확인한다. 배포 성공과 실제 사이트 확인을 구별한다.
- 실패 시 원인을 해결하고 재검사한다. 치명적 결함은 추가 배포를 중단하고 최신 변경을 보존하는 검증된 복구 또는 revert를 사용한다. force-push 및 저장 초기화 금지.
- 운영 회귀는 추가 감시이며 병합 전 검수를 대체하지 않는다.

### 기존 자동화와 정책의 차이

다음은 기존 CI 구현에 대한 기록이며 신규 개발 지시가 아니다. 이번 문서 개정은 워크플로 또는 관리자 설정을 변경하지 않는다.

- branch-source Pages는 main 반영 직후 자동 배포될 수 있으므로 병합 전에 필요한 검수를 별도로 수행한다.
- 기존 중앙 intake는 정확한 manifest를 검사하고 불일치 시 exact-precache-repair 아티팩트를 제공한다. 최신 후보의 지문만 반영한다.
- [통합 전체 회귀](../../.github/workflows/sdk-periodic-regression.yml)는 기존 문서 기준 6시간 주기 및 수동 실행, 운영 성공 SHA 기준 23개 native·11개 browser 그룹을 사용한다. 기존 판수·시드·합격 기준과 고위험 검사, 수동 검사, Worker 검사, 체크포인트 보호를 유지한다. 실제 최신 실행 결과는 별도 확인한다.
- 기존 post_changed 및 배포 이후 회귀 구조는 사전 검수를 자동 강제하지 않는다. 신규 게임은 필요한 검사를 병합 전 별도로 실행하고 기록한다.
- 기존 CI 중복 실행 제거, main·수동 실행 보호, 경로 기반 검사 및 120분 개별 제한은 유지한다.
- 관리자 설정 전환이 필요한 경우 Pages Source, BA_PAGES_GATED 변수 및 main 보호 규칙을 함께 검토한다. 실제 설정과 권한 확인 전에는 전환 완료로 보고하지 않는다.


역사적 CI 및 검수 기준 원문: [SDK-RELEASE-GATE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/SDK-RELEASE-GATE.md) · [AI-QUALITY.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/AI-QUALITY.md).
