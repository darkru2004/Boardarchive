# 기록·캐릭터·가족 시스템

현행 코드 우선. `core/mastery.js`, `core/relationships.js`, `core/achievements-v2.js`, `core/league.js`, `core/family-profile.js`, `core/family-ledger.js`.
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
