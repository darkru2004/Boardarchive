# DUEL PROJECT — 통합 게임 규격 및 근거

2026-12-06 기준 main b09d85e239 등록부: 7-wonders-duel v0.13.1, duel-middle-earth v0.12.0, 각각 2인·연결 1명 손님·dialoguePack 활성. 기본판 이외 모드 및 화면 검수의 현재 상태는 상위 GAME-STATUS.md와 실제 소스를 확인한다. 과거 설계의 ready:false·미등록·미병합은 해당 시점 자료이며 현행 등록/실기 합격 증명이 아니다. 원작 데이터 불확실성은 [CROSSCHECK.md](CROSSCHECK.md) 보존. 기존 ID·규칙/AI·저장/연결 계약 임의 변경 금지.

- 권위 엔진은 승인된 행동만 처리, 의사결정 preview는 순수하고 승인된 결정만 인간형 memory에 기록한다. 규칙과 성격 RNG 분리. 20 캐릭터의 게임별 선호와 120문장씩의 두 한국어 대사 팩, threshold 신규 초과 시 공개 pressure event, 과거 save의 프로필 유지. 공식 SOLO는 일반 캐릭터 대사 없음. 뒤집히지 않은 카드/미공개 목록은 AI와 상대에게 제공 금지.
- 과거 intake/캐릭터 준비 보고서: [DUEL-PROJECT-STAGE7.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DUEL-PROJECT-STAGE7.md) · [DUEL-PROJECT-STAGE8.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/DUEL-PROJECT-STAGE8.md).
- 다음 네 계약은 당시 실제 구현 기록을 보존한 것이며 현행 소스의 추가 확장/수정을 덮어쓰지 않는다.

## 7 Wonders Duel official solo intake
Base 69e8ba1dec650b967de697796c022df139e22ed1. Official English P&P rules: https://tesera.ru/images/items/1684114/7_wonders_duel_solo_rules_en.pdf (folded sheet, bottom half rotated). New option in the existing game's initial screen. Leader decision cards are never supplied to the public view before draw; the current revealed card is public. Two rounds of three Wonders, human chooses two, remaining is leader prebuilt. Leader builds for free, resolves ordinary card effects, takes science progress tokens by decision direction, and chooses to start the next age when entitled. Leader's prebuilt Wonder effects are restricted to immediate military/coin/random unused progress; score counts all printed VP. No character dialogue during official solo. Base 2p mode remains unchanged. Initial Agriculture coin effect applied at setup; same-column ties in directional selection follow existing data helper row order. Archive result uses existing two-seat record contract, leader is identified in summary; separate solo statistics not implemented. No art or expansions.


원본: [OFFICIAL-SOLO.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/OFFICIAL-SOLO.md)

## Duel presentation SDK v0.11
Layered on official SOLO PR #139. Card renderer and inspector, token host, BoardSpace map, BoardDrag and major number slots are used directly. Card layout retains each slot's x/row; 5:7 card faces, 45% vertical row step, fixed empty positions. Hidden views use only opaque slot id, age back, face. Base/solo rules and AI untouched by this presentation change. Middle-earth map is a schematic topology, not a final geographic artwork. Region choices and military moves always validate against current legal actions. Card drag targets build/sell/wonder; ambiguous Wonder prompts preserve choice, and Middle-earth landmarks retain dedicated actions. Tokens render quantity and owner; movement FX for accepted card actions use scene SDK with captured rect; token movement animations not enabled while anchor DOM is recreated. Game-specific art groups and SFX are not defined in this stage. Full-height physical mobile check remains needed.

원본: [PRESENTATION-SDK.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/PRESENTATION-SDK.md)

## Duel connection v0.12
Base UI PR #140 (25ea1d52080b9702631af3da08f9cbd84fba3719). Existing room-code transport and common reconnect/takeover host. Authoritative game state stays at host; guest only gets engine view for its seat. Actions use the game revision and index into current seat legal moves in addition to transport revision. Host validates actor, ownership and action index. Guest blocks interaction until authoritative view; no optimistic rules or local guest RNG. SOLO offline only. Existing host rematch and record contracts remain; physical cross-network and production Worker end-to-end tests are still required. No art, game rules, server protocol or existing game changes.

원본: [CONNECTION.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/CONNECTION.md)

## Basic edition release audit
Art explicitly deferred. Verify both seat assignments across 120 deterministic varied-action games per title, private projections, rejected forged/stale/duplicate actions, exact replay after JSON restore, terminal results. Online terminal result is published immediately, without waiting for host result-screen click. One shared action validator for mount and native connection tests. Official solo is rejected by the connection action validator. No rules/data/AI or server changes. Production Worker cross-device and real physical screen fit remain unverified.


원본: [RELEASE-AUDIT.md](https://github.com/darkru2004/Boardarchive/blob/b09d85e239e7eb0d6a94998f77afeb058a8bccc6/docs/duel/RELEASE-AUDIT.md)

---

## 역사적 데이터 연구 — DUEL PROJECT | Stage 1 data draft v0.2

Status: DATA POPULATED / not release-ready. Both titles are base games only. No GitHub changes. ES modules are executable data imports; no artwork JSON or copied artwork. Internal IDs are proposed, not frozen.

## Contents
- `layouts.mjs`: 3 shared 20-slot covering graphs, directly transcribed from both official diagrams (7 Wonders Duel p20; Middle-earth p3). Coordinates are logical half-card units, not pixels. `coveredBy` lists immediate lower-row blockers. Once all blockers are removed, reveal a hidden card; only unobstructed cards may be taken. The 3 layouts have 6, 2, 2 initial available cards respectively.
- `seven-wonders-data.mjs`: 73 building/guild records, 12 wonder records, 10 progress tokens, 17 chain edges. Building costs/effects/chains transcribed from official card charts and compared visually with a secondary physical-copy transcription. Wonder costs are secondary-source values pending original-component check; wonder effects from official p17. IDs and English display names are preliminary, Korean name mapping deferred. `ready:false` intentionally.
- `middle-earth-data.mjs`: all 69 chapter card records, 17 chain links, all 7 landmark costs and effects, 18 alliance token effects, 7 regions and 10 edges, 14-step ring tracks with bonuses at 3/6/9/12. Card and landmark costs cross-compared across public secondary transcriptions; actual card faces not fully inspected. Discrepancies and adopted values are documented in `CROSSCHECK.md`. `dataComplete:true`, `ready:false` intentionally.
- `validate.mjs`, `validation.txt`: structural checks including populated deck, skill costs, chain links, race and color distributions. Run `node validate.mjs`. This is not a rules engine, exhaustive semantic validation, or gameplay simulation.

## Data contract for Stage 2
Static fields `id`, `name`, `stage`, `color`, `cost`, `effects`, `chainFrom` where applicable. Effects are typed descriptors, not JavaScript closures; each rules adapter interprets its own opcodes and target choices. `cost.resources` (Seven Wonders) or `cost.skills` (Middle-earth) is a quantity map, `cost.coins` nonnegative; absent or null cost in incomplete records must fail closed. `stage` is 1..3; guilds are drawn from a separate pool. No image assets required. Persist versioned state, not source data copies. Use separate authoritative state and player observation; never hand actual facedown card identities or undisclosed setup/discard lists to AI or remote client. Preserve per-player knowledge; Middle-earth alliance tokens are revealed to BOTH players, while choosing a discarded card is private. No automatic release while readiness false.

## Engine requirements / edge cases
| System | 7 Wonders Duel | Duel for Middle-earth |
|---|---|---|
| Deck | 23/23/20 + 7 guilds; remove 3 per age and add 3 random guilds to age III | 23 each chapter; remove 3 into facedown discard each chapter |
| Sale | 2 + owned yellow cards | current chapter number; human alliance may double |
| Special construction | consume one available card; build max 7 wonders combined | select displayed landmark without consuming draft card; surcharge based on fortresses currently on map; refill only at new chapter |
| Cost | missing resource price 2 + opponent brown/grey production; discounts override; flexible sources allocated optimally; reusable production | missing skills cost 1 coin each; flexible symbols allocated once per turn; surcharge can be waived |
| Start next stage | militarily weaker player chooses; if center, last active player chooses per official current English p11 | alternate normally, honor replay |
| Hidden discard | setup removals outside recoverable discard | setup removals go into recoverable discard, private selection |
| Victory | military 9 steps toward enemy, science 6 distinct, final VP then blue VP tie-break then shared | ring completion/capture, 6 races (Eagle counts), presence in all 7 regions, final most regions or shared |
| Choice effects | progress pair, wonder draft, free discard build, Great Library private choice, destroy card, next-age chooser | region choice, alliance choice, movement/resolve combat each step, private discard build, landmark and token effects |

Stage 2 tests: DAG availability and face-up reveal; deterministic shuffle; perspective/observation masking; cost solver with choice resources and discounts; pending choices block turn completion; instant victories stop action queue; per-game stage transition; effect replay cannot accidentally run twice; serialization; no art dependency.

## Remaining release gates
1. Middle-earth has a populated 69-card deck and 7 landmark costs suitable for engine development. Cross-check the original faces to close the authenticity gate, focusing on flagged discrepancies in `CROSSCHECK.md`.
2. Verify printed wonder costs from original components for all 12 Seven Wonders wonders. Ring geometry and map links have been rechecked against official Middle-earth rules pages 6–7.
3. Verify localized labels, exact action timing and interaction edge cases before freezing IDs.
4. Both base-game engines may be built using provisional data; no public release while readiness remains false. No GitHub changes have been made.

## Sources
- Official 7 Wonders Duel rulebook: https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel/en/7du-rules-us-15990558193s5I6.pdf (pp 8–20)
- Official FAQ: https://www.rprod.com/en/7-wonders-duel/faq
- Secondary comparison: https://github.com/JrCrespi/AI-7-Wonders-Duel/tree/main/data (facts only, not third-party engine code)
- Official Middle-earth rulebook: https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/rules/7dume-en01-rules-1725540544zdnes.pdf (pp 2–8)
- Official Middle-earth aid: https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/7dume-en01-player-aid-1726668186R5ckw.pdf (pp 1–2)
- Missing card chart candidate (not accessed): https://boardgamegeek.com/filepage/288416/chaining-map-fanmade (2025-02-19 version)
- Alternate candidate (not accessed): https://boardgamegeek.com/filepage/315948/cards-list

Public distribution of the original IP, artwork and branding is not authorized by this research. Verify rights before public deployment. No expansion or official solo data in this stage.

- v0.2 additional source records and reconciliation: see `CROSSCHECK.md`.

