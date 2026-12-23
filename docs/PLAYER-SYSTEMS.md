# 기록·캐릭터·가족 시스템

현행 코드 우선. `platform/core/mastery.js`, `platform/core/relationships.js`, `platform/core/achievements-v2.js`, `platform/core/league.js`, `sdk/core/family-profile.js`, `sdk/core/family-ledger.js`.
- 숙련도는 완료 판수 기반(0/1/5/15/30/60), AI 능력과 별개. 대타·원격·중복·불량 기록 제외. 경쟁/협동/역할 결과 분리.
- 관계는 실제 기록에서 파생, 고유 관계 및 AI 원본 불변. 친밀도·라이벌·협동 파트너 분리. 업적 영구 ID 및 기존 해금 보존; 신규 정의 추가만.
- 월간 리그 KST, 실제 경쟁 기록만; 컵 v1 일정·태그·저장 슬롯 변경 금지. 새 규칙은 별도 ID. AI 시뮬레이션과 실제 성과 분리.
- 가족 프로필은 기기 로컬, 인증 아님. 검증된 공개 배지만 전송. match ID 중복 제거, 대타 판 별도, 기존 전체 기록 보존. 백업 병합은 동일 가족만, 클라우드 동기화 아님.

## 상세 산식·저장 계약 및 검수 원문
- [ACHIEVEMENTS-V2](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/ACHIEVEMENTS-V2.md)
- [CHARACTER-MASTERY](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CHARACTER-MASTERY.md)
- [CHARACTER-RELATIONSHIPS](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CHARACTER-RELATIONSHIPS.md)
- [CLUB-LEAGUE](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CLUB-LEAGUE.md)
- [FAMILY-PROFILES](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/FAMILY-PROFILES.md)


## Google Drive 기기 간 동기화 V1 (2026-12-17)
- 설정 → 데이터 관리 → Drive 동기화. 공용 웹 OAuth Client ID 기본값 내장(필요시 기기별 변경 가능). 동일 Google 계정 사용. Google Cloud에서 Drive API 활성화, OAuth 웹 클라이언트 승인된 JavaScript 원본 `https://darkru2004.github.io`, 동의 화면/테스트 사용자 설정. Client ID만 입력; 비밀키·리프레시 토큰 금지. 액세스 토큰은 메모리에서만 보유. GIS 및 drive.file 최소 범위.
- BoardArchive 폴더 data.json(기록·캠페인·업적·가족·즐겨찾기·슈퍼리그), assets.json(이미지·아트·폰트) 독립 관리. BGM/기기 UI/토큰 미포함. 기존 로컬/수동 JSON 백업 유지.
- 앱 자체 appProperties로 표시한 파일만 조회·정리. 읽은 기존 파일을 병합하고 새 파일의 크기와 SHA-256을 Drive 메타데이터와 검증한 뒤 이전 버전만 휴지통 이동. 성공 전 삭제 금지. 동시 실행에서 서로 보지 못한 후보 파일은 보존 후 다음 동기화에서 병합. 정상 상태 2개 파일, 충돌/실패/정리 지연 시 일시적으로 더 남을 수 있음. 영구 삭제 금지.
- 경기 ID 중복/상이한 확정 결과 차단. 슈퍼리그 검증 및 전진 결과만 병합; 분기/상이한 인간 체크포인트는 중단. 캠페인은 마지막 확인된 공통 저장을 기준으로 한쪽만 진행한 경우 갱신, 두 기기의 서로 다른 진행은 충돌. 슈퍼리그 중간 저장 역시 공통 체크포인트 기준. 확인된 삭제 버전은 tombstone으로 재생성 방지. 가족 역할별 기존 병합 계약, 별명/활성 프로필 현재 기기 기준. 즐겨찾기 합집합. 이미지 삭제 전파하지 않음.
- 기존 스트리밍 이미지 JSON 재사용, 슬롯별 해시와 수정일 비교, 같은 시각 다른 이미지는 중단. 이미지·폰트 설치 후 검증. 8MiB 재개 업로드, 세션 내 제한 재시도. 앱 종료/인증 만료 후 자동 재개 보장 없음. 변경 없는 확인된 파일 재다운로드 생략. 첫 동기화 및 변경 시 큰 파일 전체 전송 가능. 모바일 메모리·저장 공간 실기 검증 필요.
- V1 사용자 직접 실행(전체/데이터/아트). 실시간·백그라운드 자동 동기화 미구현. 실제 OAuth·두 기기·대용량 전송 확인 후 검토. 데이터 안전 검사 통과 전 운영 반영 금지.
