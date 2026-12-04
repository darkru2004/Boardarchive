# NETWORK ENGINE | 연결망 마스터

Status: v0.2 / independent topology and physical routing, not integrated.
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

## Remaining stages
4. Flow: per-resource conservation, aggregate capacity, producer/consumer demand, split/merge policy, source provenance, game-specific cycle policy. Factory Funner rulebook and machine inventory must be verified before adapter.
5. Renderer: SVG path geometry, lanes, crossings vs junctions, themes, optional FX; no game rule ownership.
6. Editor: drag/drop preview and atomic edits, rollback, undo/redo; integrate map transforms via adapter.
7. Solver: deterministic bounded search, route cost and heuristics, cancellation; no AI hidden-info access.
8. Integration: Ticket to Ride and Sprawlopolis parity fixtures and benchmarks, then Factory Funner. No game changes or main merge without integration review.

## Tests
Run: node tests/network-engine.test.mjs (repository JS ESM runtime).
Ten core scenarios: direction, parallel edges, occupancy and isolated crossing, directed cycle, undirected tree, port rules, serialization/cascade, custom filter/weight, copy isolation, invalid preflight.
The same functions and cases passed 10/10 in a JS isolate before commit. Node runner, full archive CI and browser checks are not verified by that execution.
