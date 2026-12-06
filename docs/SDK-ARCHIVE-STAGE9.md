# SDK stage 9 — archive navigation
2026-12-05. Latest main b98010c. Archive only, no existing game rules, AI, layout, protocol, saved data or asset IDs changed.
- Existing home favorite shelf, BGG sorting, setup dialog, resume and settings retained.
- Composable search (whitespace, punctuation, Unicode normalization), supported player count, weight and mode filters; all favorites including those beyond shelf limit, unplayed, recent/play count/name sort, one-click reset. Existing storage keys preserved; one new local preference ba_homeplayers. Favorite badge counts refresh after edits.
- Activity count/last time computed in one pass, no record writes. Records search, played/unplayed filter and sorting; retired games remain visible when recorded.
- Asset search normalization, missing-cover-or-group filter and result count. Group inventory is not full art slot verification.
- Unit and Chromium tests, actual results in CI. Real S25 device, full installed asset set, large record library performance not certified.
- Stage 8 is separate: legacy browser failures and admin activation remain unresolved; this branch must not overwrite that work.

## 카테고리 마스터 (2026-12-06)
- 주 장르 7개, 복수 기믹 tags; family는 내부 추천. 활성 등록 목록에서 자동 분류하며 미분류 fallback은 누락 표시용.
- 기존 검색·인원·웨이트·정렬과 장르/빠른 선택 결합; 등록순 전체 보기만 장르별 그룹, 선택 정렬은 전체 순위 유지. 최근 등록 8종은 games 배열 끝 기준(과거 등록일 미확보, 실제 날짜로 표시하지 않음).
- BGG 원작 사용자 평균과 웨이트, 판본 기준·출처 URL 저장. SEALED는 자체 제작 추정 웨이트 유지. 기존 데이터/게임 ID·AI·에셋 계약 변경 금지.
