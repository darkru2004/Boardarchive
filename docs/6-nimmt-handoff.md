# 젝스님트 v0.1.0 인계 — 2026-12-01
- 작업 브랜치: feature/6-nimmt. main 및 Ribbon 미수정.
- games/6-nimmt.js: 정식 게임 계약, 기본 2–10인 규칙, 비공개 동시 선택/공개/오름차순 처리, 줄 회수, 66점 라운드 정산 및 공동 순위.
- 봇은 자기 손패와 공개된 카드만 사용한 샘플링으로 위험을 추정. 원작 프로 변형, 자동 저장, 공통 Wi-Fi 실행부 연결은 아직 미포함.
- 게임 ID 6-nimmt. 카드 그룹 card-001~card-104 각 1장, back, bg. 현재 artList가 빈 슬롯을 압축하고 두 자리 번호 정렬이 100번 이상에서 어긋나는 문제 때문에 개별 그룹을 사용. 일부 자산만 가져와도 번호 유지. 원작 파일은 커밋하지 않음.
- 최신 ctx.fx.scope / fx.play / fx.material 사용. 공용 소리 칸을 통해 사용자 설치 SFX 자동 사용. 별도 효과음 또는 FX 복사본 없음.
- 검증: 실제 브랜치의 모듈 및 core/rng.js를 JS 런타임에서 불러 6개 규칙·비공개 테스트, 2~10인 200판씩 1,800판 (시드 재현, 합법 수, 줄 불변식, JSON 상태) 통과. 이후 UI 연출 수정은 파싱 확인. tests/6-nimmt.test.mjs에 재현 코드 포함.
- 남은 일: 최신 main과 rebase, node tests/6-nimmt.test.mjs 및 core/runner 계약 검사, 전체 코어/브라우저 테스트, 390x844·1080p·UHD 직접 검수, 공용 SFX 실제 재생 검수, node tools/build.mjs로 precache 갱신. 자산 JSON 통합/리본 공통 실행부는 최신 HANDOFF 담당 브랜치와 합류 후 확인. 사용자 실기 검수 전 main 배포 금지.
- 룰 출처: AMIGO 영문 기본 규칙 v2.10 https://blog.amigo-spiele.de/content/ap/rule/04910-GB-AmigoRule.pdf (원문 및 그림 미포함).
