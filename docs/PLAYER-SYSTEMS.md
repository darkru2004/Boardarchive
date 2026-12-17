# 기록·캐릭터·가족 시스템

현행 코드 우선. `core/mastery.js`, `core/relationships.js`, `core/achievements-v2.js`, `core/league.js`, `core/family-profile.js`, `core/family-ledger.js`.
- 숙련도는 완료 판수 기반(0/1/5/15/30/60), AI 능력과 별개. 대타·원격·중복·불량 기록 제외. 경쟁/협동/역할 결과 분리.
- 관계는 실제 기록에서 파생, 고유 관계 및 AI 원본 불변. 친밀도·라이벌·협동 파트너 분리. 업적 영구 ID 및 기존 해금 보존; 신규 정의 추가만.
- 월간 클럽리그/종합 컵은 2026-12-16 폐지. 예전 기록·컵 태그·저장 슬롯은 삭제하지 않으며 기존 대회 주소는 슈퍼리그로 연결. 공식 대회 진입점은 슈퍼리그 하나로 통일.
- 가족 프로필은 기기 로컬, 인증 아님. 검증된 공개 배지만 전송. match ID 중복 제거, 대타 판 별도, 기존 전체 기록 보존. 백업 병합은 동일 가족만, 클라우드 동기화 아님.

## 공식 기록 및 커리어 (2026-12-16)
- 공식 기준 2026-12-16 14:19:01 KST. 이전 일반 대전/솔로/협력, 폐지 컵 및 명시적 연습/검증 기록은 프리시즌 보존. 원본 records, campaigns, settings, 자산 변경/삭제 없음. 최초 완료된 인간 참가 아줄 슈퍼리그는 예외적으로 공식 인정(공개 저장소에 개인 시즌 UUID 미수록).
- 공식 일반 업적은 별도 unlocked.official.v1에 누적. 기존 unlocked 및 관계·숙련도·가족/게임플레이 해금의 역사적 호환은 유지. 공식 일반 업적은 일반 경기만 사용, 슈퍼리그 기록은 커리어에서 별도 집계.
- core/career.js 및 주문형 core/career-projection.js는 기존 records 및 Super League 원본의 읽기 전용 projection. 일반 경쟁/공식 슈퍼리그/협력/솔로·역할을 분리하고 경기 ID 및 시즌+경기 ID 중복 제외. 공동 1위 승수 분할, 순위 동률 평균, 인원 보정 백분위. 50인+인간, 종목별 성적과 완료 시즌 우승 수. 연습 시즌은 공식 집계/공식 시드에서 제외. 통합 데이터 백업에 슈퍼리그 원본과 공식 업적 포함.
- 공식 일반 기록은 기준 이후 완료 기록을 기본 인정. 일반 연습 모드 UI는 후속, 개발용 엔진 시뮬레이션은 운영 기록 저장 금지. 프리시즌 JSON은 보존용 내보내기이며 기존 통합 백업과 동일 형식이 아님.

- 공식 랭킹은 완료된 공식 시즌의 정규리그(100경기)만 집계. 경기 승점(3·2·1·0, 동률 평균)을 0~100으로 환산한 평균을 종목 점수로 사용. 종목별 최소 8경기, 동점은 승률, 이후 공동 순위. 종합은 자격 종목의 동일 가중 평균, 2종 미만 잠정. 결선은 진출자 표본 편향 때문에 랭킹 제외, 명예의 전당에 챔피언·준우승·3위·정규 1위 및 결선 승점으로 보존. 비공식/진행 중 시즌 제외.

## 상세 산식·저장 계약 및 검수 원문
- [ACHIEVEMENTS-V2](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/ACHIEVEMENTS-V2.md)
- [CHARACTER-MASTERY](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CHARACTER-MASTERY.md)
- [CHARACTER-RELATIONSHIPS](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CHARACTER-RELATIONSHIPS.md)
- [CLUB-LEAGUE](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/CLUB-LEAGUE.md)
- [FAMILY-PROFILES](https://github.com/darkru2004/Boardarchive/blob/6b74d2f0415636a6aebc781757e09473f452f342/docs/FAMILY-PROFILES.md)

- 종합 리그 V1은 서로 다른 검증 종목 2개. 테이블 홀짝 및 고정 좌석 재배치로 전원 각 종목 4경기·좌석별 1회, 전체 상대 24명/좌석별 2회. 결선 각 종목 1경기. 참가 시점 종목별 AI 성향 스냅샷 보존. 종목별 공식 랭킹은 해당 종목의 경기만 합산(8경기 이상).
- 통합 JSON의 superLeague 선택 필드는 기존 형식과 호환. 대진/라운드/결과 재검증 후 복원, 같은 ID는 동일 결과의 진전된 백업만 반영. 충돌·과거 기록은 기존 보존. 기존 데이터 교체 모드에서도 슈퍼리그 원본은 삭제하지 않는다. 커리어/랭킹/명예는 원본에서 재계산.
- 상대 전적은 공식 일반/리그 경쟁에서 동일 테이블의 순위를 쌍별 비교, 종목·대회 유형 필터 지원.

- 4인 추천 신규 종목 오하나미(BGG 270314)·노땡스(BGG 12942) 추가. 직접 엔진 테스트 각각 12판·9판 완주, 최대 60·157행동. 실제 브라우저/Worker 집중 검수 별도. 종합 리그 종목 수는 2개만 지원하며 3/4개 이상은 별도 공정 대진 검증 후 확장. 슈퍼리그 화면에서 기존 단독 시즌 JSON 가져오기 지원.
