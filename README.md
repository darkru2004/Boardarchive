# BOARD ARCHIVE

완성품 보관·실행 플랫폼. 신규 개발 V2.4(2026-12-25): 독립 HTML 완성 → 기술 검수 증빙 제출 → 사용자 플레이 승인 및 GitHub Actions 실제 Archive/멀티플레이 자동 검수 성공 → 원형 등록·배포. 기존 V2.3 계약은 그대로 유지한다.

## 공식 문서: 총 6개

| 문서 | 대상 및 역할 |
|---|---|
| [DEVELOPMENT](sdk/docs/DEVELOPMENT.md) | 필독 1 — 개발·디자인·AI 원칙 |
| [INTEGRATION](sdk/docs/INTEGRATION.md) | 필독 2 — 기록·업적·캐릭터·온라인/로컬 멀티플레이 API |
| [VALIDATION](sdk/docs/VALIDATION.md) | 필독 3 — 실제 검수·시뮬레이션·무수정 납품·배포 게이트 |
| [ENGINE-REFERENCE](sdk/docs/ENGINE-REFERENCE.md) | 필요할 때만 — 재사용 엔진/FX/레거시 소스와 원문 |
| [GAME-STATUS](docs/GAME-STATUS.md) | 운영 현황·S1 동결·게임별 기록 |
| README (이 문서) | 플랫폼 운영·문서 목차·Drive·인수인계 |

Gemini는 위 필독 3개만 먼저 읽고, 필요한 엔진/실제 호스트 코드를 선별 조회한다. 통합 담당은 VALIDATION의 납품/배포 항목만 사용한다. 6개 제한은 `tools/docs-policy.json`으로 검사한다. 승인 없는 MD 추가 금지.

## 운영 및 저장소

- [운영 사이트](https://darkru2004.github.io/Boardarchive/) / [GitHub main](https://github.com/darkru2004/Boardarchive). GitHub가 유일한 운영 원본이고 Drive는 개발 자료와 배포 대기함이다.
- 기존 S1 동결 및 S2급 대격변의 사용자 승인, 타 게임·영구 ID·저장·업적·자산 슬롯 보호. CI 우회/force push/저장 초기화 금지.
- `standalone/<id>/index.html`: 완성 독립 HTML. `games/index.json`: 등록부. `games/<id>/`: 기존 모듈/규칙/AI/자산. `platform/`: 호스트·DB·설정·런처. `sdk/`: 공용 엔진 소스와 레거시 런타임. `labs/`: 별도 엔진 실험. `tools/`, `tests/`, `.github/workflows/`: 검사/배포. 루트 index/sw/precache 유지.
- 로컬 실행: 저장소 루트 `python3 -m http.server 8000` → http://localhost:8000. 배포 입력 변경 시 `node tools/build.mjs`, 검증 `node tools/build.mjs --check`. SDK만 따로 추출하려면 `python3 tools/export-sdk.py BA-SDK.zip`(실제 호스트는 전체 킷 필요).

## Google Drive 개발 킷 및 Gemini MD

- 공식 최신 킷: [01. Board Archive / 06. Gemini 개발 킷](https://drive.google.com/drive/folders/1i6G78bhhWV0A0ft8QfwL0lnwV0TLteP4). GitHub main 기준 SHA와 일치하는 최신 MD·패키지만 사용.
- Gemini가 추가하는 자체 지침·작업 기록·인계·검수 MD는 [Gemini MD](https://drive.google.com/drive/folders/1zOZEJgJNUHMAb-zNrhdPvX8y5TxgeamD)의 `Gemini-MD.md` 한 파일에 누적한다. 공식 MD를 독단적으로 덮어쓰거나 다른 위치에 새 파일을 만들지 않는다.
- 배포용 패키지에는 기존 SDK 참고 소스, 새 데이터 브리지, 실제 HTML 예제 및 검수 테스트를 포함한다. 개인 자산·비밀·개인 저장 데이터 포함 금지. Drive 권한 문제나 최신 SHA 불일치는 명시한다.

## 운영 공통 규칙 및 인계

- 60% 문맥 도달/예상 시 **“이 방은 틀렸다. 새 방으로 옮겨야 한다.”** 먼저 알리고 같은 응답에 복사 가능한 인수인계서 작성. 정확한 사용률을 모르면서 수치를 지어내지 않는다. 신규 인계 MD 금지.
- 인계 필수: 역할/목표/확정 요구·금지, 저장소/사이트/기준 SHA/브랜치/PR, 완료/수정 경로/보존 계약, 실제 PASS/FAIL/NOT_RUN/배포 SHA, 미완료/의존성/자산, 외부 후보의 실제 검수 증빙/등록 항목/승인, 다음 순서와 첫 단계. 비밀·개인 자산 제외.
- 결과·근거·오류·위험·제약·남은 작업 위주로 간결히 답한다. 배포 승인 작업은 가능한 범위에서 실제 Pages 성공까지 확인하며, 블로커와 실제 실행 여부를 명시한다.

## 이전 문서 보존

28개 문서의 개정 전 원문은 [고정 커밋 7fa6914](https://github.com/darkru2004/Boardarchive/tree/7fa691457d1e40273a04d4e8130f470aaeddbe9c)에 그대로 있다. 과거 지침은 역사/레거시 참고이며 새 개발 기준과 충돌하면 필독 3개가 우선한다.
- [AI-GAME-RULES.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/AI-GAME-RULES.md)
- [AI-QUALITY.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/AI-QUALITY.md)
- [GAME-REFERENCES.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/GAME-REFERENCES.md)
- [HANDOFF.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/HANDOFF.md)
- [HISTORY.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/HISTORY.md)
- [INDEX.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/INDEX.md)
- [PLAYER-SYSTEMS.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/PLAYER-SYSTEMS.md)
- [SDK-RELEASE-GATE.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/SDK-RELEASE-GATE.md)
- [STRUCTURE-MAP.md](https://github.com/darkru2004/Boardarchive/blob/7fa691457d1e40273a04d4e8130f470aaeddbe9c/docs/STRUCTURE-MAP.md)
- 엔진별 원문은 [ENGINE-REFERENCE](sdk/docs/ENGINE-REFERENCE.md).
