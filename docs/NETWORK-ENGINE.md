# NETWORK ENGINE | 연결망 마스터

Status: v0.4 / independent topology, physical routing, resource flow and SVG renderer, not integrated.
Branch: feature/network-engine-v1

## Stage 1: bounded source audit
- Ticket to Ride: games/ticket-to-ride.js contains connected(), longest(), path(), AI graph index and route ownership rules. Keep longest edge-trail and parallel route rules game-specific initially.
- Sprawlopolis: games/sprawlopolis.js has bitmask adjacency, roadComps(), loopCells() and optimized union-find scoring. Keep hot path until benchmark equivalence is proven.
- Mint Delivery: games/mint-delivery.js is an iframe package adapter; its internal route implementation needs a separate audit before migration.
- Map branch feature/board-map-engine-v1: core/board-map-camera.js is pure camera/geometry. No dependency on camera/DOM is needed in the network core.
- This is a targeted audit, not a full archive survey.

## Stage 2: API
ES module core/network-engine.js; no DOM, no dependencies.
- createNetwork(), restoreNetwork(snapshot)
- addNode({id,...metadata})
- addPort({id,node,direction:'in'|'out'|'both',resource:null|string,capacity:number})
- check(edge) is a non-mutating preflight; connect(edge) commits.
- edge: {id,from:portId,to:portId,directed:true|false,cost,capacity,resource,slots:[],...metadata}
- disconnect(edgeId), removePort(portId), removeNode(nodeId) cascade cleanup.
- neighbors(nodeId, options), shortestPath(a,b,{weak,filter,weight}), components({filter}), hasCycle({weak,filter}), snapshot().
- Node/port/edge IDs are stable strings; parallel edges allowed. Slots are caller-defined exclusive physical occupancy keys. Crossing lanes must use separate keys and separate nodes if electrically isolated. A node is a single connectivity domain; resource conversion or distinct internal channels must be modeled explicitly.
- Components are weak components. Cycle check is intended for homogeneous directed or undirected graphs; weak=true treats edges as undirected. Mixed-direction cycle semantics require further tests before use.
- Capacities are individual edge bounds, NOT aggregate port capacity or flow validation. No automatic resource conversion or conservation.
- Data and metadata must be JSON-compatible. Snapshots are versioned and detached. Reconstruct with restoreNetwork; game remains authoritative for legal moves and serialization.
- Dijkstra uses a simple pending-set scan (small boards); benchmark before AI hot-loop adoption. Recursive cycle check is intended for small board-game graphs.

## Stage 3: physical routing
ES module core/network-routing.js, no DOM and no dependency on the camera.
- createGridRouting({kind:'square4'|'square8'|'hex',width,height,cells,namespace,diagonalCrossing:'block'|'allow',cornerCut:false}); rectangular bounds start at zero, or pass explicit [x,y] cells (including negatives and holes). Hex uses axial q,r coordinates; square4 directions E,S,W,N; square8 E,SE,S,SW,W,NW,N,NE; hex directions (1,0),(1,-1),(0,-1),(-1,0),(-1,1),(0,1).
- createFreeRouting({nodes:[{id,x,y}],links:[{id,from,to,cost,directed,conflicts}],namespace}); only explicitly supplied links are traversable. Parallel links have separate IDs. Crossing conflict groups are explicit, not inferred from geometry.
- createRouter(adapter).find(start,goal,options) returns status found/unreachable/limit/invalid-endpoint; found includes canonical steps, cells, slots, cost, expanded and ok.
- validate(start,goal,steps,options) reconstructs canonical geometry/cost/slots from the adapter, not client-supplied cost or slot metadata.
- options: occupied slot keys, blocked cell keys, reserveInterior (exclusive interior cells only), startDirection, endDirection (direction looking outward from the goal toward its predecessor), maxCost, maxExpanded (default 20000), transition(prevStep,nextStep), weight(step,prevStep). Callbacks must be pure/deterministic. Free links use link IDs for directions. Occupancy and cost limits are applied to preview and validation.
- Canonical shared-side key is independent of traversal direction. Two routes may cross a cell without merging when their side keys differ. To forbid shared interior cells, use reserveInterior on both paths; endpoint sharing is intentionally outside this restriction. Square8 opposite diagonals reserve a shared conflict slot by default; cornerCut=false rejects missing/blocked orthogonal neighbors, not unrelated occupancy.
- Namespace must be consistent for routes sharing a physical board, unique for separate boards.
- Commit a validated route using graph.connect({id,from,to,slots:route.slots,cost:route.cost,...}); the graph independently rechecks slot conflicts. Revalidate at commit against current blocked cells, occupied slots and game rules. Crossing geometry never implies a graph junction. Explicit junctions require graph nodes and distinct edges; splitting an existing route atomically is a future editor operation.
- Deterministic heap-based Dijkstra for ordinary paths. Shared conflict slots use a relaxed shortest path followed by canonical validation; if internal conflicts occur, exact simple-path search retries within the remaining expansion budget. Custom transition/weight uses exact bounded search. The solver may return limit instead of claiming unreachable. No unrestricted AI search or timing claims.
- The routing module forbids revisiting a cell in a single path; a network loop is represented by multiple connected paths. Physical rendering, map integration, flow quantity, source provenance and per-game machine port restrictions remain separate.
- Tests: node tests/network-routing.test.mjs; 22 routing scenarios and 3 grouped integration scenarios, including 12x12 square8, hex crossings with separate graph components, conflict fallback, and expansion limit. Existing 10 core scenarios rerun; combined 35/35 in JS isolate using fetched/generated source. Native Node/CI/browser remain unverified.

## Stage 4: resource flow and production
ES module core/network-flow.js; depends only on the topology core. No DOM, game state mutation or animation.
- validateFlow(snapshot, {sources,sinks,recipes,flows}, options) returns {ok,issues,hasCycle,channels,edges,ports}. Graph snapshot is revalidated by restoreNetwork.
- sources: {node,resource,amount,kind,mustUse:false}. Supply is a maximum unless mustUse=true. sinks: {node,resource,amount}. Demand is exact. One source and one demand per node/resource; use distinct nodes for independent channels of the same resource.
- recipes: {node,inputs:[{resource,amount}],outputs:[{resource,amount}],runs:1,kind:'machine',mustUseOutputs:false}. Fixed nonnegative integer runs; all input requirements and output rates are validated together. Overlapping input/output resource, duplicate recipe node, or duplicate source/demand declaration is rejected. Same-resource conversion, inventory/time-step simulation and alternative recipes are outside this version.
- flows: [{edge,amount}]. Only explicitly assigned positive quantities participate in conservation. Missing edges are zero; positive flows on undirected or untyped edges are invalid. Amounts must be nonnegative safe integers, including aggregate totals and products; scale fractional game units to integers before calling.
- Conservation per node/resource: incoming + usedSupply = outgoing + demand + spill, except reported shortages. Supply use is the minimum needed, bounded by availability, unless mandatory. allowSpill=false by default. Use explicit sinks for required final products.
- Edge capacity and aggregate port capacity checked independently; both-direction ports count combined incident traffic. Split and merge allowed by default; set allowSplit/allowMerge=false to forbid active multi-edge junctions (merge includes a locally used supply).
- forbiddenMix: [['tank','machine']] etc. Provenance is a conservative set of origins in a homogeneous per-resource pool, propagated over positive arcs. Recipe outputs originate a new machine source, not a raw-input source. Same-kind pair forbids two distinct sources of that kind. This does not allocate exact quantities to each origin; physically isolated channels must have separate nodes. Zero-flow structural restrictions belong to game-specific topology validation.
- cyclePolicy:'reject' (default) checks positive-flow arcs plus recipe conversion dependencies. 'steady-state' permits externally grounded passive circulation, but rejects active recipe conversion cycles and ungrounded positive flow. No startup/temporal simulation.
- Results include deficits, spill, available/used/unused supply, provenance and capacity violations. Any issue makes the entire assignment invalid; a recipe's reported output in an invalid plan is provisional, not proof of operational production. Malformed plans throw, infeasible plans return issues.
- This is an explicit assignment validator, NOT an automatic allocator. Stage 7 may search feasible allocations and compare costs; game rules still decide mandatory output, tank behavior, actual machine data and topology restrictions. Factory Funner rulebook and machine inventory must be verified before its adapter.
- 25 flow cases + 2 grouped integration cases (hex production and isolated crossing, recipe-cycle policy), plus previous 35 cases, all passed in JS isolate: 62 total. Native Node/CI/browser still unverified.

## Stage 5: network renderer
- core/network-renderer.js: projectNetworkRoute(adapter,route,{size,origin,hexOrientation,project}) converts square/axial/free coordinates into world points; custom transform owns the entire projection. Hex size is circumradius; free coordinates already use world units.
- networkPath(points,{radius,lane}) builds rounded SVG geometry with bounded corner radii and approximate parallel offsets; repeated adjacent points removed. Labels and arrows use polyline arc-length approximation, not exact Bezier arc length; labelAt/arrowAt are normalized 0..1.
- buildNetworkScene({routes,junctions,report,theme,motion,fxLevel,maxAnimated,showAmounts,showDirection}) pure scene builder. Route {id,points,kind:'pipe'|'road'|'rail'|'wire',color,width,radius,lane,z,state:'normal'|'preview'|'selected'|'invalid',amount,directed,label,fromNode,toNode,fromPort,toPort,labelAt,arrowAt}. Four built-in presets and optional theme.kinds overrides (width, color, outline, marking, highlight, railGap, flow); colors are hex literals only. Theme palette includes error, selected, preview, text, labelBg, junction.
- Routes ordered by z then input order; upper opaque outline visually separates isolated crossings. Junctions are explicit {id,point,edges,radius,color}; all referenced paths must end at the junction coordinate. No inferred geometry connectivity, no graph mutation. Caller must derive junctions from logical topology and assign lane offsets/z order.
- Flow report can supply quantities and issues. Edge/node/port-local issues mark affected routes; global invalid plans stop flow animation across the scene. Caller must pass route endpoint node/port metadata for localized issues. No allocation or game rule evaluation. Reduced motion CSS and animation cap (default 24; motion default off in pure scene) avoid an independent requestAnimationFrame loop.
- networkSceneSVG(scene,{interactive}) returns SVG group markup with escaped attributes/text, direction arrows, labels and optional transparent hit paths. Pass only trusted scene output from buildNetworkScene. Hit paths are keyboard selectable; overlapping hit regions use SVG paint order, not multi-hit chooser.
- src/network-renderer.js: mountNetworkRenderer(svg,{onSelect,fx,theme}) accepts caller-owned SVG; render(input), clear(), destroy(), scene and root. Optional fx object or getter (e.g. existing fxPrefs or ctx.fx with motion,level,speed) and theme object/getter. FX controls motion and speed; input.motion=false overrides. Unchanged markup does not rewrite DOM; changed scenes replace group contents and attempt to preserve route focus. src/network-renderer.css must be included explicitly. No global CSS import, no changes to existing game code or theme/FX engine.
- tools/network-renderer-lab.html is an isolated interactive browser fixture for styles, selection, crossing, merge, parallel lanes, error display, quantity labels and motion. Serve branch over HTTP; not registered in archive navigation. Browser visual/interaction QA and phone performance measurements are pending.
- 22 geometry/scene tests + 3 mock DOM adapter scenarios, previous 62 regression scenarios rerun: 87/87 in JS isolate using source functions. Real SVG DOM, Node runner, CI and browser still unverified.

## Remaining stages
6. Editor: drag/drop preview and atomic edits, rollback, undo/redo; integrate map transforms via adapter.
7. Solver: deterministic bounded search, route cost and heuristics, cancellation; no AI hidden-info access.
8. Integration: Ticket to Ride and Sprawlopolis parity fixtures and benchmarks, then Factory Funner. No game changes or main merge without integration review.

## Tests
Run: node tests/network-engine.test.mjs (repository JS ESM runtime).
Ten core scenarios: direction, parallel edges, occupancy and isolated crossing, directed cycle, undirected tree, port rules, serialization/cascade, custom filter/weight, copy isolation, invalid preflight.
The same functions and cases passed 10/10 in a JS isolate before commit. Node runner, full archive CI and browser checks are not verified by that execution.
