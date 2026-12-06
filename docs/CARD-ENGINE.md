# CARD ENGINE — 현행 진입점 및 호환 규격

2026-12-06 문서 통합. main 53ce6d6d74의 core/card-engine.js, card-layout.js, card-zones.js, card-interaction.js 및 src/card-kit.js, renderer/hand/inspector/adapters 존재와 createCardKit 공개 API를 확인했다. 아래 Stage 02 설계는 역사적 계약이며, 제안 경로·미구현·병합 보류 상태는 현행 증거가 아니다. 실제 구현과 최신 SDK/사용자 규칙을 우선한다.

## 현재 사용 계약
- createCardKit({root,definitions,backs,resolveArt,numbers,numberMotion,fx,fxOwner,allowDrop,factories,onIntent,onError}); mountZone, setView, inspect, connectInput, openPublicList, closeInspector, setSelection, setSort, getAnchor, getView, refreshLayout, cancel, stats, dispose. 게임의 실제 합법수/상태/AI/네트워크·숨은 정보는 게임 소유. FX 기본 소유자는 game; card opt-in과 중복 금지. allowDrop 기본 거부, 승인된 의도만 처리.
- 공개 스냅샷 전체 사전 검증; 중복 ID/비공개 정보/잘못된 geometry 거부. 오래된 revision 무시, 최초/fullSync/gap은 FX 재생 금지. count-only는 공개 뒷면과 공개 수량만, unknown은 ?; top/list는 제공된 공개 데이터만. 정렬 잠금/선택/확대 권한 및 가려진 카드 접근성 유지. 원본 비율, 영구 자산 ID, 사용자 설치 그림 보존. 카드 자체를 공용 버튼 프레임으로 덮지 않는다.
- renderer/hand/layout/zones/inspector/adapters와 해당 scoped CSS를 owning document/ShadowRoot에서 사용. 입력 adapter는 실제 권한과 revision 검사, pointer/click 충돌 방지, 해제 계약 준수. 공용 drag API를 확인해 연결하고 별도 제스처 엔진을 중복 제작하지 않는다. FX/숫자/자산 lease는 소유한 범위만 정리, 애니메이션이 게임 규칙 진행을 막지 않는다. 정적 HUD 숫자는 폰트, FX 숫자만 공용 이미지 후보(원본 카드 아트 보존). 실제 구현의 세부 파라미터/예산은 소스 우선.
- UNO pilot은 규칙/AI/네트워크 view 원본 보존, native FX 소유, transform/clip 외부 flight 및 실제 motion-enabled 검증이 핵심이다. 과거 검증의 미실행 브라우저·실기·온라인·FPS를 현행 합격으로 간주하지 않는다. 실게임 적용 상태는 GAME-STATUS.md와 현재 소스에서 확인. tests/card-*.test.mjs 및 card-*.browser.py의 실제 존재·결과를 확인한다.

## 통합한 단계별 원본 (역사 기록, 신규 지침 아님)
[CARD-ENGINE-STAGE03](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE03.md) · [CARD-ENGINE-STAGE04](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE04.md) · [CARD-ENGINE-STAGE05](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE05.md) · [CARD-ENGINE-STAGE06](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE06.md) · [CARD-ENGINE-STAGE07](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-STAGE07.md) · [CARD-ENGINE-UNO-FLIGHT](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-UNO-FLIGHT.md) · [CARD-ENGINE-UNO-INTAKE](https://github.com/darkru2004/Boardarchive/blob/53ce6d6d74817b22b368f2265ff1c91f45d7387e/docs/CARD-ENGINE-UNO-INTAKE.md)

---

## 역사적 설계 — CARD ENGINE — Stage 02 API contract v1.0
2026-12-04 · Board Archive · feature/card-engine-v1
Status: historical V1 contract. Renderer, hand, zones, interaction, adapters and opt-in kit now exist in main; runtime verification remains separate. See the V2 candidate checkpoint below.
Stage 01: 35 registered entries, 36 game JS paths (including legacy No Thanks); static source survey, not runtime certification. S17/A6/B6/C6 are migration candidates, not a quality rating. Current game behavior and art ratios are not defects merely because they differ.

## 0. Scope and invariants
Common implementation, not common appearance. Preserve original/design-intended aspect, orientation, art, card text and permanent art slots. No forced 5:7, cropping, stretching, reskin, rules/AI/save/net protocol changes. 5:7 is default only for a new definition without explicit ratio. Migration must declare existing ratios and document any deliberate redesign separately. Existing baked art is supported alongside composite and custom cards. Do not infer original physical dimensions from CSS.
Stages 03–07 use isolated modules and LAB; do not edit existing game, host, index, precache, shared theme/FX or production PWA files. Stage 08 is opt-in migration and host integration; no main merge without explicit approval. Do not import other work-room branches. No dependencies added merely for animation.
Game owns rules, deck order, RNG, authoritative state, legal moves, AI, network filtering and saves. Card engine owns visual projection, local presentation selection, layout, inspection, render lifetime and action intent. It cannot accept/reject game moves or secretly mutate game state.

## 1. Data contract
All IDs are non-empty strings normalized by the game adapter. Numeric legacy IDs convert at adapter boundary; avoid collisions across types. IDs are stable per visible physical card within a session; definition ID is not instance ID. Never use array index as persistent identity when cards reorder. A game using indistinguishable counts may use public group IDs and count projection, not invented private identities.
Definitions (authorized per viewer; public catalog allowed only if rules make it public):
```js
{
 id:'red-five', aspect:{width:5,height:7}, renderer:'layers',
 fit:'contain', label:'빨간색 5', back:{group:'back',slot:1},
 layers:[
  {id:'frame',kind:'art',art:{group:'frame-red',slot:1},rect:[0,0,1,1],fit:'contain'},
  {id:'value',kind:'number',value:5,rect:[.2,.2,.6,.6]}
 ],
 material:'glare', fallback:{label:'빨간색 5',color:'#ab3636'}
}
```
Aspect positive finite width/height; normalized rectangles [x,y,w,h] within card, z-order by layer array order. Arbitrary ratio, mixed ratios, 90/180/270 rotation; custom mask only for visual clip (placement collision belongs to map/drag). Preserve aspect under resize and inspector. Cover only explicit artist/game opt-in. Renderer image (single art), layers (art/text/number/icon), vector/custom (trusted local DOM factory), no raw user HTML or eval. Render factories take authorized definition/view only, return fresh DOM nodes (or update via explicit safe update hook); lifecycle disposal required. Text via textContent; art references group and one-based slot, stable forever. Resolve exact slots via ctx.artAt(group)[slot-1], ctx.art only for explicitly dense legacy groups. Missing image/number renderer → readable fallback. Back and mask geometry use public zone/definition metadata only; hidden card appearance must not leak its type.
CardInstance (game adapter input for visible cards): {id,definitionId,rotation?:0|90|180|270, data?: public presentation fields}. Never pass raw game state or owner secrets.
CardView discriminated union:
```js
{ id:'c-18', face:'front', definitionId:'red-five', selectable:true, rotation:0 }
{ id:'opaque-seat1-slot0', face:'back', backKey:'common', selectable:false }
```
Back accepts only opaque display ID, public backKey/geometry and permitted input flags. No definitionId, raw physical ID, private label, rank, art, sort key or hidden order. Unknown cards can instead be a count-only zone. Use fresh opaque IDs when hidden identity must not be trackable, e.g. shuffle/reconnect or secret exchange; preserve identity across ordinary public transitions only when rules permit. Inspector, aria, DOM data, events, tooltips, image preloading, cache keys and FX ghosts must obey identical visibility. Never trust CSS concealment. Authoritative host viewFor and transport must filter data before renderer; renderer alone is not a security boundary.
Zone:
```js
{ id:'hand-me', role:'hand', layout:'fan', cards:[/* CardView */],
 order:'display', selection:'single', minCardPx:48, gap:6, inspect:'front' }
{ id:'deck', role:'deck', layout:'stack', count:42, backKey:'common',
 selection:'none', inspect:'none' }
```
Roles: hand, deck, discard, market, tableau, combat, reserved, collection, custom. Modes fan,row,overlap,grid,stack,column. Modes may mix within game. Layout engine computes geometry within supplied container, not screen regions. Grouped counts, empty placeholders, locked zones, selectable face-down position (if rules permit), partial public face and ordered slots are supported. count only when public; omitted means unknown not zero. If both count and listed cards exist, count >= visible list length; no fake identity. Render top-card only as explicitly provided. Inspect policies none/front/public-list; draw-pile order never exposed by default.
Order policy locked (exact server order; no sort/reorder, Bohnanza), display (local stable sort of visible cards only, no state mutation), intent (user ordering emitted for game approval, Friday reorder ability). Selection none/single/multi with optional max; selection only on permitted ids; game supplies valid targets. Reset stale selection on view changes. No sorting hidden card definitions.
Snapshot: {revision: nonnegative safe integer,zones:[Zone],events?:CardEvent[]}. First/reconnect/fullSync or gap: paint final state only. Same/lower revision ignored, new session uses new instance. Event ids unique within revision. Duplicate visible card IDs across zones, invalid ratio/unknown front definition and invalid snapshot reject atomically (previous view retained); unknown back fallback safe. Adapter must synthesize monotonic revision for offline games. View and event data copied/validated, never mutate source.

## 2. SDK API (proposed implementation target)
```js
const cards = createCardKit({
 root, definitions, resolveArt, fx, numbers,
 onIntent: intent => gameHandle(intent),
 onError: error => report(error)
});
const hand = cards.mountZone(handEl,{id:'hand-me'});
cards.mountZone(deckEl,{id:'deck'});
cards.setView({revision:1,zones:[handView,deckView]});
cards.setSelection('hand-me',['c-18']);
cards.setSort('hand-me', compareVisibleDefinitions);
cards.inspect('hand-me','c-18');
cards.getAnchor('hand-me','c-18'); // DOM node or null
cards.refreshLayout(); // ResizeObserver with coalesced invalidation
cards.cancel(); // presentation-only, committed view preserved
hand.dispose(); // unmount one zone, idempotent
cards.dispose(); // all owned resources, idempotent
```
Factory initially explicit import from src/card-kit.js. Future ctx.cards is scoped factory/service managed by host/guest after stage 08, opt-in only; no global DOM scanning. No guaranteed API of unfinished drag/theme/layout systems. mountZone container belongs to game, zone handle manages only its own child subtree. Root accepts HTMLElement or ShadowRoot with scoped styles; sandbox iframe packages require separate integration inside boundary (never bypass sandbox).
setView returns acceptance status and does not await visual effects. Render before next action; one update per frame allowed for layout, not stale state. Unknown zone mount can be resolved after snapshot. Selection API cannot enable prohibited card. setSort locked zones return rejected, stable comparator on public metadata; tie uses original display order. inspect returns false if absent/unauthorized; closeInspector() on view invalidation/escape/dispose. Keyboard focus survives keyed updates; actual buttons with aria-label/pressed/disabled as appropriate. Touch click vs long press vs drag delegated; no gesture double-fire. Visible card hit target never permanently lost behind overlaps; scrolling/keyboard navigation and explicit inspection affordance available. No mandatory hover on touch.
Intent: {type:'select'|'activate'|'inspect'|'reorder'|'drop',zoneId,cardIds,revision,targetZoneId?,targetSlot?}. Read-only local select unless game handles it. Game validates against current authoritative revision; rejected actions leave state unchanged, cancel preview and restore display. Do not simulate rule effects or commit move in renderer. External drag owns capture, threshold, scrolling, snap, cancel and rotation; card provides id, geometry, public visual and hit targets. Only one pointer owner; map pan/pinch not intercepted. Fallback click and keyboard supported before shared drag exists.

## 3. FX / resource boundary
Events {id,type:'deal'|'draw'|'play'|'discard'|'shuffle'|'reveal'|'transfer'|'reorder'|'remove',fromZone?,toZone?,cardIds?,publicCount?,power?}. Presentation only, optional. FX adapter captures old rect and safe visual before update, updates keyed DOM, resolves new rect, then calls existing ctx.fx.scope(root).play('deal'/'draw'/'play'/'discard'/'shuffle'/'reveal'), fly/flyMany/flip/anim for missing composites. No new animation engine, sound duplicates, hard-coded speed preferences or direct fx.js import in games. Event owner game OR card adapter, not both. Existing game FX remain until migrated action ownership verified. Back-to-back updates/skip/exit cancel owned visuals, no hide leak, no game state waits; avoid skip/destroy of borrowed scope. Motion-off/fast/reduced-motion and existing user speed honored. fx.material on selected eligible visible elements only, detach on node disposal; separate transform wrappers for layout, material and motion. Static paper/rim/shadow from CSS/Theme, dynamic glare/holo/foil from FX. Number via ctx.numbers.render/update; count motion only on dedicated noninteractive node, no duplicate counter/popups. Tokens on card use public anchor; Token Engine owns independent tokens/resources, card owns printed icons. Map owns world geometry, collision, board rotation/camera; card owns intrinsic card visuals. Layout owns panel sizes. Art uses existing permanent group/slot; never modifies user assets.
Stable keyed nodes, asset decode/cache per resource with reference ownership, no image base64 duplication per card, object URL revoke on final release, stale asynchronous callbacks ignored. No preload of unauthorized assets. Default motion budget 8 ghosts and 12 active material nodes per instance (provisional LAB tuning; overflow reduces effects only). No per-card perpetual RAF/timer. Coalesce resize and pointer work; no all-card re-render for one change. 1–50 cards usable, stress 104-card market/list, minimum readability with scroll/overlap/paging; don't silently delete legal targets. Inspector open lazily, max image resolution based on display/device budget, no unauthorized thumbnails.

## 4. Migration fixtures and acceptance
UNO: unique instances for duplicates, display sort preserving original hand, 20–50 cards scroll, SVG + art fallback. Keep existing 5:7 and selected actions; distinguish native game from imported sandbox packages.
Splendor: 3 market rows, hidden reservations, visible reservations, purchased color stacks, nobles separate shapes/ratios. Retain current per-renderer ratios; no redesign unless approved. Coordinate Token Engine, no duplicate token/FX handling.
Friday: fight/aging/pirate/discard zones; split-face and custom detail preserve existing art; only authorized pile inspect; reorder intent approved by rules; no changes to deck contents or AI.
Bohnanza: shadow styles; never sort hand; public trade/gift/field movements, exact hand order and occurrence IDs; no reveal via ghost/cache. Use existing scoped FX.
Additional regression: Skyjo partial reveal, 13 Clues viewer-specific visibility, The Game stable keyed DOM, SEALED document reader and multi-input without spoilers, Sprawlopolis horizontal/rotated cards and map ownership, Flip7 duplicate instances, Orchard family map overlap. No Thanks active registry points to revival; legacy stays compatible.
Tests: pure schema invalid inputs, locked/order/sort, duplicate identity, ratio/fallback, mixed ratios, layout 1/7/20/50/104, masked snapshot/DOM/aria/FX/cache, reconnect/revision/event dedup, selection reconciliation, pointer/keyboard, resize, rapid clicks, skip/dispose, asset failure and no-art. Browser target mobile portrait/landscape, tablet, desktop FHD/UHD; measure frame time and DOM/image count on stress, do not claim 60 FPS before actual test. Existing rules/AI/save/network fixtures unchanged, regression tests before integration.

## 5. Stages and handoff
01 survey complete (static); 02 this contract; 03 renderer/inspector; 04 hand/layout; 05 zone/deck/discard; 06 intent + existing FX/number/drag adapters; 07 isolated card-lab and tests; 08 opt-in native UNO → Splendor → Friday → Bohnanza + SDK integration + regression and approval. Proposed files core/card-engine.js, src/card-kit.js/css, src/card-layout.js, src/card-inspector.js, src/card-fx-adapter.js, card-lab/index.html, tests/card-engine.test.mjs, tests/card-lab.browser.py. File split can change with justification; public data contract changes require doc and tests. Coordinate map and token owners (feature/board-map-engine-v1, feature/token-engine-v1); do not modify them here.
References: docs/FX-GUIDE.md, docs/NUMBER-KIT.md, src/host.js, src/art.js, src/ui-kit.js, src/fxscenes.js, games/the-game.js, games/skyjo.js, games/uno.js, games/splendor.js, games/friday.js, games/bohnanza.js. Design validated against static source only. Actual implementation, browser tests and CI remain future stages.

## 6. CARD ENGINE V2 candidate — 2026-12-06
- Base main e16eddecb0415e07a0688567f6678fc3f43eeed5; branch feature/card-v2-motion. Scope: shared presentation only. No game rules, AI, save, network or permanent asset IDs changed.
- Stage 02 motion candidate: render a fresh ghost from the committed visible card projection only; draw/deal/shuffle use a public back, transfers into a hidden or covered slot never reuse a prior front. Custom/vector factories are not invoked for ghost rendering. Art leases release on completion, cancellation and disposal. Preserve existing FX ownership, speed, reduced-motion and sound settings; no global skip/dispose.
- UNO explicitly uses fxOwner:game; existing UNO flight path remains unchanged. Ohanami uses renderer/hand directly. A new card-owned motion adapter is not proof that any current game uses the new behavior.
- Remaining: exact offline manifest generation, focused native/browser and lifecycle tests, physical mobile quality, true two-sided flip and multi-card shuffle, hand/deck/material improvement, opt-in per-game adapters. No claim of deployment or actual motion quality before verification.

## 7. CARD ENGINE V2 — hand, pile and material (stage 03 candidate)
- Stage 02 merged as 81adc7d1; Pages run 47634544572 succeeded. Its focused Chromium normal-motion tests passed; this is not physical handset certification.
- Stage 03: fix single-card stack spacing; selection lift obeys the configured reserved space (0–8px); physical deck paper edges use bounded 0–10px thickness from public count only, no synthetic card identities. Unknown count has zero thickness. Fallback paper rim is static and does not overlay installed art or custom card factories.
- Existing layouts, card ratios, game-owned effects, game rules, AI, save/network contracts and asset IDs are unchanged. Game-specific migration and performance tuning remain subsequent steps. Verify actual Chromium and production Pages separately.

## 8. CARD ENGINE V2 — stage 04 batch candidate (2026-12-06)
- User-specific card-master exception: stages 04 onward remain on feature/card-v2-batch, no intermediate main merge or Pages deployment. Integrate all remaining approved card work once at the end; general release policy remains unchanged for other masters.
- Exact binary fitting for monotone layouts, linear grid prefix sums, unchanged projection geometry memoization, skip identical per-card style writes and selection writes. Auto-column grid retains exhaustive search. Expose read-only aggregate layout counters for LAB regression.
- Touch/pen movement over 10 CSS px and cancellation suppress a subsequent pointer click without pointer capture or blocking native scrolling; keyboard clicks remain allowed. Add exact layout oracle and 100 unchanged revision / synthetic touch regression. Physical handset and actual FPS remain unverified. No game rules, storage, network, card art/IDs or layouts changed.

## 9. CARD ENGINE V2 — stage 05 game pilots
- Stage 04 branch 823375a9 / focused run 47635642667: exact layout oracle, 100 unchanged revisions, synthetic touch guard, six Chromium viewports and essential boot passed. No physical handset/FPS certification.
- Stage 05 on latest main e3238b17 plus batch candidate: UNO keeps the hand mounted on header and sort updates; embedded common CSS refreshed without altering UNO-specific overrides. Its existing game-owned FX, drag owner, card IDs, rules and online protocol stay intact. Suppressed pointer click stops bubbling so delegated UNO handlers cannot activate it.
- Ohanami retains keyed hand handles during panel refresh and restores scroll/focus; resets stale phase markers and selection, releases hand on settlement or destroy. Existing 58:90 card art, game-owned FX, draft order and garden layout remain unchanged. Browser tests cover help refresh, full 15-turn games and real Archive UNO sort/inspect/touch/exit. Stage 05 verification pending; no intermediate merge or deployment.

- Stage 05 first run 47643217455: shared card checks and boot passed. UNO rule suite returned 12/13; 200-game contract passed, but pre-existing AI-call expectation 35/40 versus >=36 failed. Candidate rule prefix before UI and test blob match the original main exactly; independent baseline/candidate rule runs and separate pilot browser jobs added. AI owner must evaluate the existing failure; no thresholds relaxed or rule changes made.

## 10. CARD ENGINE V2 — stage 06 selective adoption
- Stage 05 run 47643434007: shared focused checks passed, UNO 3 viewports passed, Ohanami 4 viewports/15-turn full games passed (4224 assertions). Identical UNO AI declaration failure 35/40 reproduced on original main and batch candidate, separate AI-owner defect; unchanged 200-game contract passed.
- Adopt a weak-key native-card reconciliation bridge for Flip7 public played cards (exact face signature), 6 nimmt own hand (unique number) and Exploding Kittens own hand (instance ID). Preserve native card factory, markup, selectors, per-game layout and FX/drag/rule ownership. Removed nodes are not cached. Only currently visible authorized lists are accepted by callers; never derive nodes from hidden deck or opponents' private hands. No new shared input owner.
- Skyjo and The Game already use native keyed reconciliation: preserve it. LAMA has duplicate numeric values without permanent instance IDs; Sushi Go has repeated types and rotating packets; Point Salad has two-sided market cards; defer invasive migration rather than invent IDs or change rules. Friday, Onirim, Agent Decker, Regicide Inferno, Bohnanza, 13 Clues, Embalming Girl, Duel, ticket-to-ride and special card/map/document games keep existing rendering and FX unless a specific non-regressive adapter is demonstrated. Stage 06 scope is selective adoption, not forced all-game UI conversion.
- Candidate sync base 5fc2e110; native archive pilot and visible bridge lifecycle assertions registered. No main merge or deployment until batch stage 07. Physical devices and FPS unverified.

## 11. CARD ENGINE V2 — stage 07 batch release
- Stage 06 run 47643959105: shared focused job passed; native Six Nimmt and Exploding Kittens identity/selection checks passed. Flip7 pilot stopped on an invalid CSS test selector (unquoted numeric attribute); corrected test selector, rerun is post-deploy. Existing UNO AI baseline mismatch remains recorded, not altered.
- Batch integration uses current main 853d86d2, preserving other masters' changes and the latest SDK post-deploy workflow_call contract. Manifest generation only on candidate push; focused card tests and three pilot suites run on main through SDK post_card after deployment or explicit dispatch. No additional pre-deploy quality gates. Final physical-device assessment remains outstanding.

## 12. Exploding Kittens flight layout hotfix (2026-12-06)
- User reported whole UI distortion during card motion. Static cause: game root's direct-child position:relative overrides fixed FX layer, adding it to flex layout; generic draw/deal clones deck button and generic move targets whole seat panels. Card V2 is only the native visible-node reuse bridge here; do not replace rule or hand renderer.
- Game-local body flight portal, fresh card-only ghosts with explicit 2:3 size, viewport rect snapshots/clipped hand anchors, no auto-hide, live-panel clone or landing transform. Draw/deal use public back; transfer preserves existing visibility decision. Non-card scene layer explicitly fixed out of layout; destroy removes portal. Existing hand DOM and game rules/AI/network untouched. Card flip during flight intentionally removed to prevent live-node cloning; the real front remains visible at landing. Physical-device visual verification outstanding.

- Follow-up: horizontal hand swipe incorrectly started BoardDrag after its 7px movement threshold (ghost + rejected-drop return). Remove only EK's optional drag-to-select adapter; tap/keyboard selection and explicit use remain. Native touch pan, horizontal mouse scroll and moved/cancelled-pointer click suppression; no shared BoardDrag/FX or gameplay changes. Add touch/mouse gesture and click-selection checks to the existing post-deploy browser test. Physical touch-device verification outstanding.
